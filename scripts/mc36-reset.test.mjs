// Dedicated process and ephemeral browser contexts; this does not test physical safety.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { test } from 'node:test';
import { chromium } from 'playwright';

const credential = 'test-only-admin-credential';
const orgId = 'SIM-ORG-A';

test(
  'restarting a dedicated demo and using a new browser context resets the baseline',
  { timeout: 120000 },
  async () => {
    const probe = createServer();
    await new Promise((resolve, reject) =>
      probe.once('error', reject).listen(0, '127.0.0.1', resolve),
    );
    const port = probe.address().port;
    await new Promise((resolve, reject) =>
      probe.close((error) => (error ? reject(error) : resolve())),
    );
    const origin = `http://127.0.0.1:${port}`;
    let server;
    const browser = await chromium.launch();
    const contexts = [];
    const start = async () => {
      server = spawn(process.execPath, ['dist/marea-landing-preview/server/server.mjs'], {
        cwd: process.cwd(),
        env: {
          ...process.env,
          MAREA_LANDING_PREVIEW_PORT: String(port),
          MAREA_MC35_DEMO_CREDENTIALS: JSON.stringify({ admin: credential }),
        },
        stdio: 'ignore',
      });
      const deadline = Date.now() + 30000;
      while (Date.now() < deadline) {
        if (server.exitCode !== null) throw new Error(`Demo server exited: ${server.exitCode}`);
        try {
          if ((await fetch(`${origin}/__preview/health`)).ok) return;
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      throw new Error('Demo server did not start');
    };
    const stop = async () => {
      if (server && server.exitCode === null && server.signalCode === null) {
        const exited = once(server, 'exit');
        server.kill();
        await exited;
      }
    };
    const newPage = async () => {
      const context = await browser.newContext();
      contexts.push(context);
      const page = await context.newPage();
      const response = await page.goto(`${origin}/internal/demo`);
      assert.equal(response.status(), 200);
      return page;
    };
    const post = async (page, path, data) => {
      const response = await page.request.post(`${origin}${path}`, {
        headers: { Origin: origin },
        data,
      });
      return { status: response.status(), body: await response.json() };
    };
    const snapshot = async (page) =>
      (await page.request.get(`${origin}/__preview/mc33-snapshot`)).json();
    const login = async (page, session) => {
      const result = await post(page, '/__preview/mc35', { action: 'start', session, credential });
      assert.equal(result.status, 200);
      assert.ok(result.body.token);
      return result.body.token;
    };
    const billing = (page, token) =>
      post(page, '/__preview/mc35', { action: 'billing', token, orgId });

    try {
      await start();
      const other = await newPage();
      await other.evaluate(() => localStorage.setItem('unrelated-example', 'preserved'));
      for (let cycle = 0; cycle < 2; cycle++) {
        const page = await newPage();
        const before = await snapshot(page);
        assert.equal(before.position.vessel, 'DEMO-VESSEL-01');
        const session = before.position.session;
        const token = await login(page, session);
        const vessel = before.position.vessel;
        const pilot = (action, payload = {}) =>
          post(page, '/__preview/mc35-pilot', { action, session, vessel, payload });
        const measurement = await post(page, '/__preview/mc34-motion', { session, value: 6 });
        assert.equal(measurement.status, 200);
        assert.equal(measurement.body.value, 6);
        assert.equal(measurement.body.shared.accepted, true);
        assert.ok(measurement.body.shared.watch.alerts.length > 0);
        assert.equal((await pilot('simulation', { supervisor: true, fault: '' })).status, 200);
        for (const type of ['prepare', 'arm']) {
          const result = await pilot('command', {
            id: `${cycle}-${type}`,
            type,
            issuedAt: Date.now(),
          });
          assert.equal(result.body.accepted, true, JSON.stringify(result.body));
        }
        const fault = await pilot('scenario', {
          scenario: 'PILOT_GNSS_LOSS',
          operation: `fault-${cycle}`,
        });
        assert.equal(fault.body.state.mode, 'FAULT_LOCKED');
        const alerts = await post(page, '/__preview/mc35-alerts', {
          action: 'read',
          session,
          vessel,
        });
        assert.ok(alerts.body.alerts.length > 0);
        const initial = await billing(page, token);
        assert.deepEqual(initial.body.subscription.invoices, []);
        const changed = await post(page, '/__preview/mc35', {
          action: 'billing-event',
          token,
          orgId,
          event: {
            eventId: `reset-test-${cycle}`,
            type: 'PAYMENT_SUCCESS',
            version: initial.body.subscription.version,
          },
        });
        assert.ok(!changed.body.error, JSON.stringify(changed.body));
        assert.equal((await billing(page, token)).body.subscription.invoices.length, 1);
        await page.evaluate(() => localStorage.setItem('mc33-route:DEMO-VESSEL-01', 'saved-route'));
        assert.equal(
          await page.evaluate(() => localStorage.getItem('mc33-route:DEMO-VESSEL-01')),
          'saved-route',
        );
        await page.context().close();
        await stop();
        await start();
        const fresh = await newPage();
        assert.equal(
          await fresh.evaluate(() => localStorage.getItem('mc33-route:DEMO-VESSEL-01')),
          null,
        );
        assert.equal(
          await other.evaluate(() => localStorage.getItem('unrelated-example')),
          'preserved',
        );
        assert.equal((await billing(fresh, token)).body.error, 'NOT_FOUND_OR_FORBIDDEN');
        assert.equal(
          (await post(fresh, '/__preview/mc35-pilot', { action: 'read', session, vessel })).status,
          403,
        );
        assert.equal(
          (await post(fresh, '/__preview/mc35', { action: 'start', session, credential })).status,
          401,
        );
        const after = await snapshot(fresh);
        assert.equal(after.position.vessel, 'DEMO-VESSEL-01');
        assert.notEqual(after.position.session, session);
        const freshToken = await login(fresh, after.position.session);
        assert.deepEqual((await billing(fresh, freshToken)).body.subscription.invoices, []);
        const identity = { session: after.position.session, vessel: after.position.vessel };
        const freshPilot = await post(fresh, '/__preview/mc35-pilot', {
          action: 'read',
          ...identity,
        });
        assert.equal(freshPilot.body.mode, 'DISARMED');
        const freshAlerts = await post(fresh, '/__preview/mc35-alerts', {
          action: 'read',
          ...identity,
        });
        assert.deepEqual(freshAlerts.body.alerts, []);
        const freshHealth = await post(fresh, '/__preview/mc35-health', {
          action: 'toggleSource',
          ...identity,
        });
        assert.deepEqual(freshHealth.body.watch.alerts, []);
        await fresh.context().close();
      }
    } finally {
      await Promise.all(contexts.map((context) => context.close().catch(() => {})));
      await browser.close();
      await stop();
    }
  },
);
