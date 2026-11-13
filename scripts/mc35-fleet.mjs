// Server-only synthetic fleet boundary. No production identities, payments or vessel control.
import { randomBytes } from 'node:crypto';
import { createMc35Billing } from './mc35-billing.mjs';

export function createMc35Fleet({
  now = Date.now,
  readTelemetry = () => null,
  validatePreviewSession = () => false,
} = {}) {
  const organizations = new Map([
    [
      'SIM-ORG-A',
      {
        vessels: ['DEMO-VESSEL-01', 'DEMO-VESSEL-02'],
        members: {
          'SIM-ADMIN': 'admin',
          'SIM-OPERATOR': 'operator',
          'SIM-VIEWER': 'viewer',
          'SIM-INSTALLER': 'operator',
          'SIM-INTEGRATOR': 'operator',
          'SIM-DISTRIBUTOR': 'operator',
          'SIM-COORDINATOR': 'admin',
          'SIM-OWNER': 'viewer',
        },
      },
    ],
    [
      'SIM-ORG-B',
      {
        vessels: ['DEMO-VESSEL-03', 'DEMO-VESSEL-04'],
        members: { 'SIM-ADMIN': 'admin', 'SIM-OTHER': 'admin' },
      },
    ],
  ]);
  const subscriptions = createMc35Billing(organizations.keys(), now);
  const sessions = new Map();
  const linkedPreviewSessions = new Set();
  const assignments = Object.fromEntries(
    [
      'SIM-OPERATOR',
      'SIM-VIEWER',
      'SIM-INSTALLER',
      'SIM-INTEGRATOR',
      'SIM-DISTRIBUTOR',
      'SIM-OWNER',
    ].map((user) => [user, ['DEMO-VESSEL-01']]),
  );
  const professionalRoles = {
    'SIM-INSTALLER': 'installer',
    'SIM-INTEGRATOR': 'integrator',
    'SIM-DISTRIBUTOR': 'distributor',
    'SIM-COORDINATOR': 'coordinator',
    'SIM-OWNER': 'owner',
  };
  const denied = () => ({ error: 'NOT_FOUND_OR_FORBIDDEN' });
  const clone = (value) => structuredClone(value);
  const context = (token, orgId, roles) => {
    const session = sessions.get(token);
    const org = organizations.get(orgId);
    const role =
      session && org && Object.hasOwn(org.members, session.user) && org.members[session.user];
    if (
      !session ||
      session.expires <= now() ||
      (session.previewSession &&
        !validatePreviewSession(session.previewSession, session.previewVessel)) ||
      session.orgId !== orgId ||
      !role ||
      (roles && !roles.includes(role))
    )
      return null;
    return { session, org, role };
  };
  const allowedVessel = (ctx, vesselId) =>
    ctx.org.vessels.includes(vesselId) &&
    (ctx.role === 'admin' || (assignments[ctx.session.user] || []).includes(vesselId));
  return {
    previewContext(token, orgId) {
      const ctx = context(token, orgId);
      return ctx?.session.previewSession
        ? { session: ctx.session.previewSession, vessel: ctx.session.previewVessel }
        : null;
    },
    canAssignProfessional(orgId, user, vesselId) {
      const org = organizations.get(orgId);
      if (!org || !['SIM-INSTALLER', 'SIM-INTEGRATOR', 'SIM-DISTRIBUTOR'].includes(user))
        return false;
      const role = Object.hasOwn(org.members, user) && org.members[user];
      return Boolean(role && allowedVessel({ org, role, session: { user } }, vesselId));
    },
    authorize(token, orgId, { roles, vesselId } = {}) {
      const ctx = context(token, orgId, roles);
      if (!ctx || (vesselId && !allowedVessel(ctx, vesselId))) return null;
      return {
        user: ctx.session.user,
        role: ctx.role,
        professionalRole: professionalRoles[ctx.session.user] ?? null,
      };
    },
    // Trusted preview bootstrap only; never expose this function directly as an unauthenticated endpoint.
    issueSession(user, orgId) {
      const members = organizations.get(orgId)?.members;
      if (typeof user !== 'string' || !members || !Object.hasOwn(members, user)) return denied();
      const token = randomBytes(32).toString('hex');
      sessions.set(token, { user, orgId, expires: now() + 1800000 });
      return { token };
    },
    endSession(token) {
      return sessions.delete(token);
    },
    linkPreviewSession(token, orgId, previewSession, vesselId = 'DEMO-VESSEL-01') {
      for (const linked of linkedPreviewSessions) {
        if (!validatePreviewSession(linked)) linkedPreviewSessions.delete(linked);
      }
      const ctx = context(token, orgId);
      if (
        !ctx ||
        !allowedVessel(ctx, vesselId) ||
        ctx.session.previewSession ||
        typeof previewSession !== 'string' ||
        !validatePreviewSession(previewSession, vesselId) ||
        linkedPreviewSessions.has(previewSession)
      )
        return denied();
      linkedPreviewSessions.add(previewSession);
      ctx.session.previewSession = previewSession;
      ctx.session.previewVessel = vesselId;
      return { linked: true };
    },
    replacePreviewSession(token, orgId, vesselId, previewSession) {
      const ctx = context(token, orgId);
      if (
        !ctx ||
        !allowedVessel(ctx, vesselId) ||
        typeof previewSession !== 'string' ||
        !validatePreviewSession(previewSession, vesselId) ||
        linkedPreviewSessions.has(previewSession)
      )
        return denied();
      linkedPreviewSessions.add(previewSession);
      const previousSession = ctx.session.previewSession ?? null;
      ctx.session.previewSession = previewSession;
      ctx.session.previewVessel = vesselId;
      return { linked: true, previousSession };
    },
    switchOrganization(token, orgId, nextOrgId) {
      const ctx = context(token, orgId);
      const members = organizations.get(nextOrgId)?.members;
      if (!ctx || !members || !Object.hasOwn(members, ctx.session.user)) return denied();
      const nextToken = randomBytes(32).toString('hex');
      sessions.set(nextToken, {
        user: ctx.session.user,
        orgId: nextOrgId,
        expires: now() + 1800000,
      });
      sessions.delete(token);
      return { token: nextToken, previousSession: ctx.session.previewSession };
    },
    // Trusted test/preview administration, not a user-facing endpoint.
    revokeMembership(user, orgId) {
      const org = organizations.get(orgId);
      if (!org || !Object.hasOwn(org.members, user)) return false;
      delete org.members[user];
      return true;
    },
    organizations(token, orgId) {
      const ctx = context(token, orgId);
      if (!ctx) return denied();
      return {
        organizations: [...organizations]
          .filter(([, org]) => Object.hasOwn(org.members, ctx.session.user))
          .map(([id]) => id),
      };
    },
    vessels(token, orgId, status) {
      const ctx = context(token, orgId);
      if (!ctx) return denied();
      if (subscriptions.read(orgId).entitlement !== 'ACTIVE')
        return { error: 'ENTITLEMENT_INACTIVE' };
      const vessels = ctx.org.vessels
        .filter((id) => allowedVessel(ctx, id))
        .map((id) => {
          const telemetry = readTelemetry(id, {
            token,
            orgId,
            user: ctx.session.user,
            role: ctx.role,
            previewSession:
              ctx.session.previewVessel === id ? ctx.session.previewSession : undefined,
          });
          return { id, status: telemetry?.status || 'UNAVAILABLE' };
        });
      return { vessels: status ? vessels.filter((v) => v.status === status) : vessels };
    },
    vessel(token, orgId, vesselId) {
      const ctx = context(token, orgId);
      if (!ctx || !allowedVessel(ctx, vesselId)) return denied();
      if (subscriptions.read(orgId).entitlement !== 'ACTIVE')
        return { error: 'ENTITLEMENT_INACTIVE' };
      const telemetry = readTelemetry(vesselId, {
        token,
        orgId,
        user: ctx.session.user,
        role: ctx.role,
        previewSession:
          ctx.session.previewVessel === vesselId ? ctx.session.previewSession : undefined,
      });
      return { vessel: { id: vesselId, telemetry: telemetry ? clone(telemetry) : null } };
    },
    billing(token, orgId) {
      if (!context(token, orgId, ['admin'])) return denied();
      return { subscription: subscriptions.read(orgId) };
    },
    changeBilling(token, orgId, input) {
      if (!context(token, orgId, ['admin'])) return denied();
      return subscriptions.change(orgId, input);
    },
  };
}
