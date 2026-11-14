import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoSupervisor } from './mc36-supervisor.mjs';

test(
  'one supervisor reset replaces its process and browser state',
  { timeout: 120000 },
  async () => {
    const supervisor = await createDemoSupervisor({ headless: true });
    let demo;
    try {
      demo = await supervisor.reset();
      for (let cycle = 0; cycle < 2; cycle++) {
        assert.equal(await demo.page.locator('main[data-session-ready="true"]').isVisible(), true);
        const post = async (instance, data) => {
          const response = await instance.page.request.post(`${instance.origin}/__preview/mc35`, {
            headers: { Origin: instance.origin },
            data,
          });
          return { status: response.status(), body: await response.json() };
        };
        const snapshot = await (
          await demo.page.request.get(`${demo.origin}/__preview/mc33-snapshot`)
        ).json();
        const session = snapshot.position.session;
        const login = await post(demo, {
          action: 'start',
          session,
          credential: 'test-only-admin-credential',
        });
        assert.ok(login.body.token);
        const token = login.body.token;
        const orgId = 'SIM-ORG-A';
        const initial = await post(demo, { action: 'billing', token, orgId });
        assert.deepEqual(initial.body.subscription.invoices, []);
        const changed = await post(demo, {
          action: 'billing-event',
          token,
          orgId,
          event: {
            eventId: `supervisor-${cycle}`,
            type: 'PAYMENT_SUCCESS',
            version: initial.body.subscription.version,
          },
        });
        assert.equal(changed.body.subscription.invoices.length, 1);
        await demo.page.evaluate(() => localStorage.setItem('mc33-route:DEMO-VESSEL-01', 'route'));
        const previousPage = demo.page;
        const resetting = supervisor.reset();
        await assert.rejects(supervisor.reset(), /RESET_UNAVAILABLE/);
        demo = await resetting;
        assert.equal(previousPage.isClosed(), true);
        assert.equal(await demo.page.locator('main[data-session-ready="true"]').isVisible(), true);
        assert.equal(
          await demo.page.evaluate(() => localStorage.getItem('mc33-route:DEMO-VESSEL-01')),
          null,
        );
        assert.equal(
          (await post(demo, { action: 'billing', token, orgId })).body.error,
          'NOT_FOUND_OR_FORBIDDEN',
        );
        assert.equal(
          (await post(demo, { action: 'start', session, credential: 'test-only-admin-credential' }))
            .status,
          401,
        );
        const fresh = await (
          await demo.page.request.get(`${demo.origin}/__preview/mc33-snapshot`)
        ).json();
        assert.equal(fresh.position.vessel, 'DEMO-VESSEL-01');
        const next = await post(demo, {
          action: 'start',
          session: fresh.position.session,
          credential: 'test-only-admin-credential',
        });
        assert.ok(next.body.token);
        assert.deepEqual(
          (await post(demo, { action: 'billing', token: next.body.token, orgId })).body.subscription
            .invoices,
          [],
        );
      }
    } finally {
      await supervisor.close();
    }
    await assert.rejects(supervisor.reset(), /RESET_UNAVAILABLE/);
    await assert.rejects(
      fetch(`${demo.origin}/__preview/health`, { signal: AbortSignal.timeout(3000) }),
    );
  },
);

test('unavailable MC-32 dependency prevents startup', async () => {
  const previous = process.env.MC32_OPEN_MARINE_PATH;
  process.env.MC32_OPEN_MARINE_PATH = './missing-mc32-test-directory';
  try {
    await assert.rejects(createDemoSupervisor({ headless: true }));
  } finally {
    if (previous === undefined) delete process.env.MC32_OPEN_MARINE_PATH;
    else process.env.MC32_OPEN_MARINE_PATH = previous;
  }
});
