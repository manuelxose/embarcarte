#!/usr/bin/env node
/**
 * Isolated SSR server for the MC-18 landing + MC-20 catalogue previews.
 *
 * Isolation and security:
 *   - binds to 127.0.0.1 only (loopback); no publicly hosted preview exists;
 *   - rejects requests whose Host header is not loopback (DNS-rebinding defence);
 *   - never serves the production build, never contacts an external service and
 *     collects no personal data (no forms, no cookies, no analytics);
 *   - returns `X-Robots-Tag: noindex, nofollow, noarchive` on every response.
 *
 * Usage:
 *   npm run build:landing:preview
 *   npm run serve:landing:preview       # http://127.0.0.1:4302/marea
 *                                       # http://127.0.0.1:4302/internal/catalog/nav
 */
import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { CATALOG_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/catalog-identity';
import { CONFIGURATOR_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/configurator-identity';
import { GOVERNANCE_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/governance-identity';
import { PAYMENTS_PREVIEW_ROUTES } from '../../src/app/marea-catalog/models/payments-identity';
import { SEGMENT_PREVIEW_ROUTES } from '../../src/app/marea-segments/models/segment-identity';
import { Mc35Professional } from './mc35-professional';
import { Mc34Scenarios, MC34_SCENARIOS } from './mc34-scenarios';
import { Mc35NavigationHealth } from './mc35-navigation-health';

const browserDistFolder = join(import.meta.dirname, '../browser');
const host = '127.0.0.1';
const port = Number(process.env['MAREA_LANDING_PREVIEW_PORT'] ?? 4302);
const angularApp = new AngularNodeAppEngine();

const app = express();
const mc35Telemetry = new Map<string, any>();
const mc35Snapshots = new Map<string, any>();
const mc35PilotPermissions = new Map<string, { token: string; orgId: string }>();
const mc35ControlLeases = new Map<string, string>();
function controlKey(session: string, vessel: string): string {
  return JSON.stringify([mc35PilotPermissions.get(session)?.orgId ?? 'SIM-ORG-A', vessel]);
}
async function controlLease(session: string, vessel: string, claim: boolean): Promise<boolean> {
  const registry = await previewSessions();
  if (!registry.valid(session, vessel)) return false;
  const key = controlKey(session, vessel);
  const current = mc35ControlLeases.get(key);
  if (current && current !== session && registry.valid(current, vessel)) return false;
  if (claim) mc35ControlLeases.set(key, session);
  else if (current && !registry.valid(current, vessel)) mc35ControlLeases.delete(key);
  return true;
}
function releaseControl(session: string, vessel: string): void {
  const key = controlKey(session, vessel);
  if (mc35ControlLeases.get(key) === session) mc35ControlLeases.delete(key);
}
const mc35SessionQueues = new Map<string, Promise<void>>();
async function withMc35Session(session: unknown, work: () => Promise<void>): Promise<void> {
  if (typeof session !== 'string' || !(await previewSessions()).valid(session)) return work();
  const previous = mc35SessionQueues.get(session) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolveGate) => {
    release = resolveGate;
  });
  const tail = previous.then(() => gate);
  mc35SessionQueues.set(session, tail);
  await previous;
  try {
    await work();
  } finally {
    release();
    if (mc35SessionQueues.get(session) === tail) mc35SessionQueues.delete(session);
  }
}
let mc35Promise: Promise<any> | undefined;
let mc35PilotPromise: Promise<any> | undefined;
let mc35SafetyPromise: Promise<any> | undefined;
let mc35AlertsPromise: Promise<any> | undefined;
async function mc35Alerts() {
  const registry = await previewSessions();
  return (mc35AlertsPromise ??= import(
    pathToFileURL(resolve(process.cwd(), 'scripts/mc35-pilot-alerts.mjs')).href
  ).then(({ createMc35PilotAlerts }) =>
    createMc35PilotAlerts({
      authorize: (session: string, vessel: string) => registry.valid(session, vessel),
      scope: (session: string) => {
        const binding = mc35PilotPermissions.get(session);
        return `org:${binding?.orgId ?? 'SIM-ORG-A'}`;
      },
    }),
  ));
}
async function mc35Safety() {
  const pilot = await mc35Pilot();
  const registry = await previewSessions();
  return (mc35SafetyPromise ??= (async () => {
    const root = process.cwd();
    const marine = resolve(
      process.env['MC32_OPEN_MARINE_PATH'] ?? resolve(root, '../open-marine-mc32'),
    );
    const pin = JSON.parse(await readFile(resolve(root, 'scripts/mc32-contract-pin.json'), 'utf8'));
    const { createMc35Mc32Safety } = await import(
      pathToFileURL(resolve(root, 'scripts/mc35-mc32-safety.mjs')).href
    );
    return createMc35Mc32Safety({
      marine,
      contractHash: pin.sha256,
      state: (session: string, vessel: string) => pilot.read(session, vessel),
      valid: (session: string, vessel: string) => registry.valid(session, vessel),
    });
  })());
}
async function latchMc32(session: string, vessel: string, state: { mode: string; reason: string }) {
  let alertFailure: unknown;
  try {
    (await mc35Alerts()).update(session, vessel, state);
  } catch (error) {
    alertFailure = error;
  }
  if (state.mode === 'STOPPED' || state.mode === 'FAULT_LOCKED') {
    (await mc35Safety()).transition(session, vessel, 'stop');
  }
  if (alertFailure) throw alertFailure;
}
async function restorePilotAlert(session: string, vessel: string, orgId: string) {
  const active = (await mc35Alerts())
    .readForOrganization(orgId, vessel)
    .findLast((alert: { active: boolean }) => alert.active);
  if (!active) return;
  const restored = (await mc35Pilot()).restoreStop(session, vessel, active.mode, active.reason);
  await latchMc32(session, vessel, restored);
}
async function stopBeforeContextChange(context: { session: string; vessel: string } | null) {
  if (!context) return;
  await withMc35Session(context.session, async () => {
    const pilot = await mc35Pilot();
    const state = pilot.read(context.session, context.vessel);
    if (state.mode === 'READY' || state.mode === 'SUPERVISED_ACTIVE') {
      const stopped = pilot.command(context.session, context.vessel, {
        id: randomUUID(),
        type: 'stop',
        issuedAt: Date.now(),
      });
      if (!stopped.accepted) throw new Error('STOP_REJECTED');
      await latchMc32(context.session, context.vessel, stopped.state);
    } else if (state.mode === 'STOPPED' || state.mode === 'FAULT_LOCKED') {
      await latchMc32(context.session, context.vessel, state);
    }
    releaseControl(context.session, context.vessel);
  });
}
let mc35HealthPromise: Promise<any> | undefined;
let mc35NavigationPromise: Promise<Mc35NavigationHealth> | undefined;
async function mc35Navigation() {
  const registry = await previewSessions();
  return (mc35NavigationPromise ??= Promise.resolve(
    new Mc35NavigationHealth((session, vessel) => registry.valid(session, vessel)),
  ));
}
async function mc35Health() {
  const registry = await previewSessions();
  return (mc35HealthPromise ??= import(
    pathToFileURL(resolve(process.cwd(), 'scripts/mc35-shared-health.mjs')).href
  ).then(({ createMc35SharedHealth }) =>
    createMc35SharedHealth({
      authorize: (session: string, vessel: string) => registry.valid(session, vessel),
      Scenarios: Mc34Scenarios,
      scenarios: MC34_SCENARIOS,
    }),
  ));
}
async function mc35() {
  const registry = await previewSessions();
  const pilot = await mc35Pilot();
  const alerts = await mc35Alerts();
  return (mc35Promise ??= import(
    pathToFileURL(resolve(process.cwd(), 'scripts/mc35-fleet.mjs')).href
  ).then(({ createMc35Fleet }) => {
    const fleet = createMc35Fleet({
      validatePreviewSession: (session: string, vessel?: string) => registry.valid(session, vessel),
      readTelemetry: (vessel: string, context: { orgId: string; previewSession?: string }) => {
        const sample = mc35Telemetry.get(vessel);
        if (!sample) return null;
        try {
          const state = context.previewSession ? pilot.read(context.previewSession, vessel) : null;
          const history = alerts.readForOrganization(context.orgId, vessel);
          return {
            ...sample,
            pilot: state && { mode: state.mode, reason: state.reason },
            alerts: history,
            status:
              state?.mode === 'FAULT_LOCKED' ||
              state?.mode === 'STOPPED' ||
              history.some((alert: { active: boolean }) => alert.active)
                ? 'DEGRADED'
                : sample.status,
          };
        } catch {
          return sample;
        }
      },
    });
    return {
      fleet,
      professional: new Mc35Professional(
        fleet.authorize.bind(fleet),
        fleet.canAssignProfessional.bind(fleet),
      ),
    };
  }));
}
async function canOperate(session: string, vessel: string): Promise<boolean> {
  const binding = mc35PilotPermissions.get(session);
  return (
    !!binding &&
    Boolean(
      (await mc35()).fleet.authorize(binding.token, binding.orgId, {
        roles: ['admin', 'operator'],
        vesselId: vessel,
      }),
    )
  );
}
async function canView(session: string, vessel: string): Promise<boolean> {
  const binding = mc35PilotPermissions.get(session);
  return (
    !!binding &&
    Boolean((await mc35()).fleet.authorize(binding.token, binding.orgId, { vesselId: vessel }))
  );
}
async function mc35Pilot() {
  const registry = await previewSessions();
  const sharedHealth = await mc35Health();
  const navigation = await mc35Navigation();
  return (mc35PilotPromise ??= import(
    pathToFileURL(resolve(process.cwd(), 'scripts/mc35-pilot-service.mjs')).href
  ).then(({ createMc35PilotService }) =>
    createMc35PilotService({
      authorize: (session: string, vessel: string) =>
        registry.valid(session, vessel) ? { session, vessel, allowed: true } : null,
      watchdog: {
        timeoutMs: 6000,
        onTimeout: async (
          identity: { session: string; vessel: string },
          state: { mode: string; reason: string },
        ) => {
          if (!registry.valid(identity.session, identity.vessel) || state.mode !== 'FAULT_LOCKED')
            return;
          await withMc35Session(identity.session, async () => {
            if (!registry.valid(identity.session, identity.vessel)) return;
            await latchMc32(
              identity.session,
              identity.vessel,
              (await mc35Pilot()).read(identity.session, identity.vessel),
            );
            releaseControl(identity.session, identity.vessel);
          });
        },
      },
      telemetry: ({ session, vessel }: { session: string; vessel: string }) => {
        const snapshot = mc35Snapshots.get(session);
        if (!snapshot || snapshot.position.vessel !== vessel) return null;
        const health = sharedHealth.read(session, vessel).health;
        const nav = navigation.read(session, vessel);
        return {
          heading: snapshot.motion.data.heading.value,
          health: {
            gnss: nav.gnss,
            headingFresh: nav.headingFresh,
            sensor: health.sensor,
            hub: health.hub,
            communications: true,
            watchdog: true,
            supervisor: true,
          },
        };
      },
    }),
  ));
}
let previewSessionPromise:
  | Promise<{
      issue(id: string, vessel?: string): boolean;
      valid(id: string, vessel?: string): boolean;
      revoke(id: string): boolean;
      vesselFor(id: string): string | null;
      expiresAt(id: string): number | null;
    }>
  | undefined;
function previewSessions() {
  return (previewSessionPromise ??= import(
    pathToFileURL(resolve(process.cwd(), 'scripts/mc34-session-registry.mjs')).href
  ).then((registry) => registry.createMc34SessionRegistry()));
}
app.disable('x-powered-by');
app.set('trust proxy', false);

// Only loopback hosts may address this preview, even if the binding changes.
const ALLOWED_HOSTS = new Set([`127.0.0.1:${port}`, `localhost:${port}`, '127.0.0.1', 'localhost']);

app.use((req, res, next) => {
  const hostHeader = String(req.headers['host'] ?? '').toLowerCase();
  if (!ALLOWED_HOSTS.has(hostHeader)) {
    res.status(403).type('text/plain').send('Forbidden: internal loopback preview only');
    return;
  }
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "img-src 'self' data:",
      "font-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      "form-action 'none'",
    ].join('; '),
  );
  next();
});

app.get('/__preview/health', (_req, res) => {
  res.json({
    status: 'ok',
    preview: 'MC-18 internal landing + MC-20/MC-21 internal catalogue',
    publication: 'NOT_AUTHORIZED',
    indexation: 'noindex, nofollow, noarchive',
    host,
    cataloguePaths: CATALOG_PREVIEW_ROUTES.map((route) => `/${route.path}`),
    configuratorPaths: CONFIGURATOR_PREVIEW_ROUTES.map((route) => `/${route.path}`),
    governancePaths: GOVERNANCE_PREVIEW_ROUTES.map((route) => `/${route.path}`),
    paymentsPaths: PAYMENTS_PREVIEW_ROUTES.map((route) => `/${route.path}`),
    segmentPaths: SEGMENT_PREVIEW_ROUTES.map((route) => `/${route.path}`),
  });
});

async function createSnapshot(vessel = 'DEMO-VESSEL-01') {
  const registry = await previewSessions();
  for (const oldSession of mc35Snapshots.keys()) {
    if (!registry.valid(oldSession)) {
      mc35Snapshots.delete(oldSession);
      mc35PilotPermissions.delete(oldSession);
    }
  }
  const root = process.cwd();
  const marine = resolve(
    process.env['MC32_OPEN_MARINE_PATH'] ?? resolve(root, '../open-marine-mc32'),
  );
  const pin = JSON.parse(await readFile(resolve(root, 'scripts/mc32-contract-pin.json'), 'utf8'));
  const pinModule = await import(
    pathToFileURL(resolve(root, 'scripts/mc32-contract-pin.mjs')).href
  );
  pinModule.assertContractFingerprint(marine, pin.sha256);
  const contract = await import(
    pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js')).href
  );
  const snapshot = await import(pathToFileURL(resolve(root, 'scripts/mc33-snapshot.mjs')).href);
  const data = snapshot.createMc33Snapshot(
    contract,
    () => Date.parse('2026-01-01T12:00:00.000Z'),
    vessel,
  );
  if (!registry.issue(data.position.session, vessel)) throw new Error('SESSION_LIMIT');
  (await mc35Navigation()).install(data.position.session, vessel, data);
  mc35Snapshots.set(data.position.session, data);
  if (!(await mc35Pilot()).heartbeat(data.position.session, vessel, 0, Date.now()).accepted)
    throw new Error('WATCHDOG_UNAVAILABLE');
  return data;
}

function publishSnapshot(data: any): void {
  mc35Telemetry.set(data.position.vessel, {
    status: 'CURRENT',
    position: data.position.data,
    motion: data.motion.data,
    observedAt: data.position.timestamp,
    receivedAt: Date.now(),
    source: 'MC33_SYNTHETIC_SNAPSHOT',
  });
}

// The unauthenticated bootstrap exposes only the fixed synthetic vessel.
app.get('/__preview/mc33-snapshot', async (_req, res) => {
  try {
    res.json(await createSnapshot());
  } catch {
    res.status(503).json({ error: 'SIMULATED_SNAPSHOT_UNAVAILABLE' });
  }
});

// Persona credentials are supplied out of band to the demo operator, never shipped to the browser.
function validDemoCredential(actor: string, credential: unknown): boolean {
  let credentials: Record<string, unknown>;
  try {
    credentials = JSON.parse(process.env['MAREA_MC35_DEMO_CREDENTIALS'] ?? '{}');
  } catch {
    return false;
  }
  const expected = credentials?.[actor];
  if (typeof expected !== 'string' || expected.length < 16 || typeof credential !== 'string')
    return false;
  if (Object.values(credentials).filter((value) => value === expected).length !== 1) return false;
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(expected), hash(credential));
}

app.post('/__preview/mc35', express.json({ limit: '8kb', strict: true }), async (req, res) => {
  if (req.headers.origin !== `http://${req.headers.host}` || !req.is('application/json')) {
    res.status(403).json({ error: 'INVALID_ORIGIN' });
    return;
  }
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.action !== 'string') {
    res.status(400).json({ error: 'INVALID_INPUT' });
    return;
  }
  try {
    const { fleet, professional } = await mc35();
    let result: unknown;
    if (body.action === 'start') {
      if (!(await previewSessions()).valid(body.session, 'DEMO-VESSEL-01')) {
        res.status(401).json({ error: 'INVALID_SESSION' });
        return;
      }
      const actors: Record<string, string> = {
        admin: 'SIM-ADMIN',
        installer: 'SIM-INSTALLER',
        integrator: 'SIM-INTEGRATOR',
        distributor: 'SIM-DISTRIBUTOR',
        coordinator: 'SIM-COORDINATOR',
        owner: 'SIM-OWNER',
      };
      const actor = body.actor ?? 'admin';
      if (typeof actor !== 'string' || !Object.hasOwn(actors, actor)) {
        res.status(400).json({ error: 'INVALID_DEMO_ACTOR' });
        return;
      }
      if (!validDemoCredential(actor, body.credential)) {
        res.status(401).json({ error: 'INVALID_DEMO_CREDENTIAL' });
        return;
      }
      if (actor === 'owner')
        await stopBeforeContextChange({ session: body.session, vessel: 'DEMO-VESSEL-01' });
      const issued = fleet.issueSession(actors[actor], 'SIM-ORG-A');
      if (
        !issued.token ||
        !fleet.linkPreviewSession(issued.token, 'SIM-ORG-A', body.session).linked
      ) {
        if (issued.token) fleet.endSession(issued.token);
        res.status(403).json({ error: 'INVALID_SESSION' });
        return;
      }
      result = { ...issued, snapshot: mc35Snapshots.get(body.session) };
      mc35PilotPermissions.set(body.session, { token: issued.token, orgId: 'SIM-ORG-A' });
      publishSnapshot(mc35Snapshots.get(body.session));
      if (actor === 'owner') releaseControl(body.session, 'DEMO-VESSEL-01');
      (await mc35Alerts()).bind(body.session, 'DEMO-VESSEL-01', 'SIM-ORG-A');
      await restorePilotAlert(body.session, 'DEMO-VESSEL-01', 'SIM-ORG-A');
    } else if (body.action === 'logout') {
      const context = fleet.previewContext(body.token, body.orgId);
      if (!fleet.authorize(body.token, body.orgId)) {
        res.status(404).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
        return;
      }
      await stopBeforeContextChange(context);
      fleet.endSession(body.token);
      if (context) {
        (await previewSessions()).revoke(context.session);
        mc35Snapshots.delete(context.session);
        mc35PilotPermissions.delete(context.session);
      }
      result = { loggedOut: true, snapshot: await createSnapshot() };
    } else if (body.action === 'switch') {
      const organizations = fleet.organizations(body.token, body.orgId);
      if (!organizations.organizations?.includes(body.target)) {
        res.status(404).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
        return;
      }
      await stopBeforeContextChange(fleet.previewContext(body.token, body.orgId));
      const switched = fleet.switchOrganization(body.token, body.orgId, body.target);
      if (switched.previousSession) {
        (await previewSessions()).revoke(switched.previousSession);
        mc35Snapshots.delete(switched.previousSession);
        mc35PilotPermissions.delete(switched.previousSession);
      }
      result = switched.token ? { token: switched.token } : switched;
    } else if (body.action === 'select-vessel') {
      if (
        typeof body.vesselId !== 'string' ||
        !/^DEMO-VESSEL-0[1-4]$/.test(body.vesselId) ||
        !fleet.authorize(body.token, body.orgId, { vesselId: body.vesselId })
      ) {
        res.status(404).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
        return;
      }
      const registry = await previewSessions();
      await stopBeforeContextChange(fleet.previewContext(body.token, body.orgId));
      const snapshot = await createSnapshot(body.vesselId);
      const binding = fleet.replacePreviewSession(
        body.token,
        body.orgId,
        body.vesselId,
        snapshot.position.session,
      );
      if (!binding.linked) {
        registry.revoke(snapshot.position.session);
        res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
        return;
      }
      if (binding.previousSession) {
        registry.revoke(binding.previousSession);
        mc35Snapshots.delete(binding.previousSession);
        mc35PilotPermissions.delete(binding.previousSession);
      }
      mc35PilotPermissions.set(snapshot.position.session, { token: body.token, orgId: body.orgId });
      publishSnapshot(snapshot);
      (await mc35Alerts()).bind(snapshot.position.session, body.vesselId, body.orgId);
      await restorePilotAlert(snapshot.position.session, body.vesselId, body.orgId);
      result = { snapshot };
    } else {
      const { token, orgId } = body;
      switch (body.action) {
        case 'organizations':
          result = fleet.organizations(token, orgId);
          break;
        case 'vessels':
          result = fleet.vessels(token, orgId, body.status);
          break;
        case 'vessel':
          result = fleet.vessel(token, orgId, body.vesselId);
          break;
        case 'billing':
          result = fleet.billing(token, orgId);
          break;
        case 'billing-event':
          result = fleet.changeBilling(token, orgId, body.event);
          break;
        case 'lead-create':
          result = professional.create(
            token,
            orgId,
            body.vesselId,
            body.requirements,
            body.families,
            body.operation,
          );
          break;
        case 'lead-read':
          result = professional.read(token, orgId, body.id);
          break;
        case 'lead-list':
          result = { leads: professional.list(token, orgId) };
          break;
        case 'lead-assign':
          result = professional.assign(token, orgId, body.id, body.operation, body.assignee);
          break;
        case 'lead-assess':
          result = professional.assess(
            token,
            orgId,
            body.id,
            body.operation,
            body.bundleId,
            body.answers,
            body.capabilities,
          );
          break;
        case 'lead-advance':
          result = professional.advance(token, orgId, body.id, body.operation, body.stage);
          break;
        case 'lead-revise':
          result = professional.revise(token, orgId, body.id, body.operation, body.lines);
          break;
        case 'lead-activity':
          result = professional.activity(token, orgId, body.id, body.operation, body.note);
          break;
        default:
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
      }
    }
    res.json(result ?? { error: 'NOT_FOUND_OR_FORBIDDEN' });
  } catch {
    res.status(400).json({ error: 'INVALID_REQUEST' });
  }
});

app.post(
  '/__preview/mc35-pilot',
  express.json({ limit: '2kb', strict: true }),
  async (req, res) => {
    if (req.headers.origin !== `http://${req.headers.host}` || !req.is('application/json')) {
      res.status(403).json({ error: 'INVALID_ORIGIN' });
      return;
    }
    const { action, session, vessel, payload } = req.body ?? {};
    await withMc35Session(session, async () => {
      try {
        const pilot = await mc35Pilot();
        if (!(await (action === 'read' ? canView(session, vessel) : canOperate(session, vessel)))) {
          res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
          return;
        }
        if (
          action !== 'read' &&
          !(await controlLease(session, vessel, action === 'command' || action === 'scenario'))
        ) {
          res.status(409).json({ error: 'SIMULATED_CONTROL_IN_USE' });
          return;
        }
        const current = pilot.read(session, vessel);
        if (current.mode !== 'STOPPED' && current.mode !== 'FAULT_LOCKED') {
          await restorePilotAlert(
            session,
            vessel,
            mc35PilotPermissions.get(session)?.orgId ?? 'SIM-ORG-A',
          );
        }
        let result;
        switch (action) {
          case 'read':
            result = pilot.read(session, vessel);
            break;
          case 'heartbeat':
            if (((await previewSessions()).expiresAt(session) ?? 0) - Date.now() <= 8000) {
              result = { accepted: false, state: pilot.read(session, vessel) };
            } else result = pilot.heartbeat(session, vessel, payload?.sequence, payload?.issuedAt);
            break;
          case 'simulation':
            result = pilot.setSimulation(session, vessel, payload);
            await latchMc32(session, vessel, result);
            break;
          case 'command':
            const safety = payload?.type === 'recover' ? await mc35Safety() : null;
            if (payload?.type === 'recover' && pilot.canRecover(session, vessel, payload)) {
              try {
                safety.transition(session, vessel, 'reset');
              } catch {
                result = {
                  accepted: false,
                  state: pilot.read(session, vessel),
                  safetyContract: 'MC32_REJECTED',
                };
                break;
              }
              result = pilot.command(session, vessel, payload);
              if (!result.accepted) await latchMc32(session, vessel, result.state);
              else {
                (await mc35Alerts()).update(session, vessel, result.state);
                result.safetyContract = 'MC32_SIMULATED_RESET';
              }
            } else {
              result = pilot.command(session, vessel, payload);
              if (result.accepted) {
                await latchMc32(session, vessel, result.state);
                if (result.state.mode === 'STOPPED' || result.state.mode === 'FAULT_LOCKED')
                  result.safetyContract = 'MC32_SIMULATED_STOP';
              }
            }
            if (result.state.mode === 'DISARMED') releaseControl(session, vessel);
            break;
          case 'advance':
            result = pilot.advance(session, vessel);
            break;
          case 'scenario':
            if (payload?.scenario === 'PILOT_RECOVERY') {
              const safety = await mc35Safety();
              result = pilot.scenario(session, vessel, payload.scenario, payload.operation);
              if (result.result.accepted) {
                try {
                  safety.transition(session, vessel, 'reset');
                } catch {
                  result.state = pilot.command(session, vessel, {
                    id: randomUUID(),
                    issuedAt: Date.now(),
                    type: 'stop',
                  }).state;
                  result.result.accepted = false;
                }
              }
              (await mc35Alerts()).update(session, vessel, result.state);
              if (result.state.mode === 'DISARMED') releaseControl(session, vessel);
              break;
            }
            result = pilot.scenario(session, vessel, payload?.scenario, payload?.operation);
            await latchMc32(session, vessel, result.state);
            break;
          default:
            res.status(400).json({ error: 'INVALID_ACTION' });
            return;
        }
        res.json(result);
      } catch {
        try {
          if ((await mc35Pilot()).read(session, vessel).mode === 'DISARMED')
            releaseControl(session, vessel);
        } catch {
          /* An invalid or expired session cannot retain a control lease. */
        }
        res.status(403).json({ error: 'SIMULATION_UNAVAILABLE' });
      }
    });
  },
);

// Accept only a synthetic numeric input from this loopback preview, never device credentials.
app.post(
  '/__preview/mc35-navigation',
  express.json({ limit: '2kb', strict: true }),
  async (req, res) => {
    if (req.headers.origin !== `http://${req.headers.host}` || !req.is('application/json')) {
      res.status(403).json({ error: 'INVALID_ORIGIN' });
      return;
    }
    const { session, vessel, scenario } = req.body ?? {};
    await withMc35Session(session, async () => {
      try {
        if (!(await canOperate(session, vessel))) {
          res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
          return;
        }
        const navigation = await mc35Navigation();
        const result = navigation.apply(session, vessel, scenario);
        await latchMc32(session, vessel, (await mc35Pilot()).read(session, vessel));
        res.json({
          ...result,
          snapshot: ['NORMAL_OPERATION', 'GNSS_RECOVERY', 'NETWORK_RECOVERY'].includes(scenario)
            ? mc35Snapshots.get(session)
            : undefined,
        });
      } catch {
        res.status(403).json({ error: 'SIMULATION_UNAVAILABLE' });
      }
    });
  },
);

app.post(
  '/__preview/mc34-motion',
  express.json({ limit: '256b', strict: true }),
  async (req, res) => {
    const origin = req.headers.origin;
    if (origin !== `http://${req.headers.host}` || !req.is('application/json')) {
      res.status(403).json({ error: 'INVALID_ORIGIN' });
      return;
    }
    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).sort().join(',') !== 'session,value' ||
      typeof req.body.value !== 'number' ||
      typeof req.body.session !== 'string'
    ) {
      res.status(400).json({ error: 'INVALID_INPUT' });
      return;
    }
    await withMc35Session(req.body.session, async () => {
      try {
        const vessel = (await previewSessions()).vesselFor(req.body.session);
        if (!vessel) {
          res.status(401).json({ error: 'INVALID_OR_EXPIRED_SESSION' });
          return;
        }
        if (!(await canOperate(req.body.session, vessel))) {
          res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
          return;
        }
        const root = process.cwd();
        const marine = resolve(
          process.env['MC32_OPEN_MARINE_PATH'] ?? resolve(root, '../open-marine-mc32'),
        );
        const pin = JSON.parse(
          await readFile(resolve(root, 'scripts/mc32-contract-pin.json'), 'utf8'),
        );
        const pinModule = await import(
          pathToFileURL(resolve(root, 'scripts/mc32-contract-pin.mjs')).href
        );
        pinModule.assertContractFingerprint(marine, pin.sha256);
        const contract = await import(
          pathToFileURL(resolve(marine, 'marine-data-contract/dist/index.js')).href
        );
        const motion = await import(pathToFileURL(resolve(root, 'scripts/mc34-motion.mjs')).href);
        const result = motion.admitMc34Speed(
          contract,
          req.body.value,
          () => Date.parse('2026-01-01T12:00:00.000Z'),
          vessel,
        );
        if (!result.error && result.provenance?.deviceId !== vessel)
          throw new Error('IDENTITY_MISMATCH');
        if (!result.error) {
          result.shared = (await mc35Health()).submit(req.body.session, vessel, result.value);
          await latchMc32(
            req.body.session,
            vessel,
            (await mc35Pilot()).read(req.body.session, vessel),
          );
        }
        res.status(result.error ? 422 : 200).json(result);
      } catch {
        res.status(503).json({ error: 'SIMULATED_INGESTION_UNAVAILABLE' });
      }
    });
  },
);

app.post(
  '/__preview/mc35-health',
  express.json({ limit: '2kb', strict: true }),
  async (req, res) => {
    if (req.headers.origin !== `http://${req.headers.host}` || !req.is('application/json')) {
      res.status(403).json({ error: 'INVALID_ORIGIN' });
      return;
    }
    const { session, vessel, scenario, action } = req.body ?? {};
    await withMc35Session(session, async () => {
      try {
        if (!(await canOperate(session, vessel))) {
          res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
          return;
        }
        const health = await mc35Health();
        const result =
          action === 'toggleGateway'
            ? health.toggleGateway(session, vessel)
            : action === 'toggleSource'
              ? health.toggleSource(session, vessel)
              : action === 'apply'
                ? health.apply(session, vessel, scenario)
                : null;
        if (!result) {
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
        }
        await latchMc32(session, vessel, (await mc35Pilot()).read(session, vessel));
        res.json(result);
      } catch {
        res.status(403).json({ error: 'SIMULATION_UNAVAILABLE' });
      }
    });
  },
);

app.post(
  '/__preview/mc35-alerts',
  express.json({ limit: '2kb', strict: true }),
  async (req, res) => {
    if (req.headers.origin !== `http://${req.headers.host}` || !req.is('application/json')) {
      res.status(403).json({ error: 'INVALID_ORIGIN' });
      return;
    }
    const { session, vessel, action, id } = req.body ?? {};
    await withMc35Session(session, async () => {
      try {
        const alerts = await mc35Alerts();
        if (!(await canView(session, vessel))) {
          res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
          return;
        }
        if (action === 'ack') {
          if (!(await canOperate(session, vessel)) || !alerts.acknowledge(session, vessel, id)) {
            res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
            return;
          }
        } else if (action !== 'read') {
          res.status(400).json({ error: 'INVALID_ACTION' });
          return;
        }
        res.json({ alerts: alerts.read(session, vessel) });
      } catch {
        res.status(403).json({ error: 'NOT_FOUND_OR_FORBIDDEN' });
      }
    });
  },
);

app.use(
  express.static(browserDistFolder, {
    index: false,
    maxAge: 0,
    etag: false,
  }),
);

app.use((req, res, next) => {
  angularApp
    .handle(req)
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

app.use((_req, res) => {
  res.status(404).type('text/plain').send('Not found: internal preview');
});

/**
 * The listener only starts when this file is the process entry point. Angular
 * build tooling imports the SSR entry during analysis; starting a listener at
 * import time would print the preview banner and could collide on the port in
 * CI or on another platform.
 */
const server = isMainModule(import.meta.url)
  ? app.listen(port, host, () => {
      console.log(`MC-18/MC-36 internal preview (NOT PUBLISHED): http://${host}:${port}/marea`);
      console.log('Publication NOT_AUTHORIZED · indexation disabled · loopback only');
      for (const route of CATALOG_PREVIEW_ROUTES) {
        console.log(`  catalogue: http://${host}:${port}/${route.path} (${route.familyId})`);
      }
      for (const route of CONFIGURATOR_PREVIEW_ROUTES) {
        console.log(`  configurator: http://${host}:${port}/${route.path} (${route.locale})`);
      }
      for (const route of GOVERNANCE_PREVIEW_ROUTES) {
        console.log(`  governance: http://${host}:${port}/${route.path} (${route.locale})`);
      }
      for (const route of PAYMENTS_PREVIEW_ROUTES) {
        console.log(`  payments: http://${host}:${port}/${route.path} (${route.locale})`);
      }
      for (const route of SEGMENT_PREVIEW_ROUTES) {
        console.log(`  segment: http://${host}:${port}/${route.path} (${route.segmentId})`);
      }
    })
  : null;

export const reqHandler = createNodeRequestHandler(app);
export { server };
