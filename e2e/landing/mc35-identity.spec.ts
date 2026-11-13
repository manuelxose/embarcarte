import { expect, test } from '@playwright/test';

test('demo identity gates tenant and vessel access and logout revokes it', async ({ request }) => {
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const session = snapshot.position.session;
  const vessel = snapshot.position.vessel;
  const post = (body: object) => request.post('/__preview/mc35', { headers, data: body });
  const pilot = () =>
    request.post('/__preview/mc35-pilot', { headers, data: { action: 'read', session, vessel } });

  expect((await pilot()).status()).toBe(403);
  expect(
    (await post({ action: 'start', session, actor: 'admin', credential: 'forged' })).status(),
  ).toBe(401);
  expect(
    (
      await post({
        action: 'start',
        session,
        actor: 'owner',
        credential: 'test-only-admin-credential',
      })
    ).status(),
  ).toBe(401);
  expect(
    (
      await post({
        action: 'start',
        session,
        actor: 'unknown',
        credential: 'test-only-admin-credential',
      })
    ).status(),
  ).toBe(400);
  expect((await pilot()).status()).toBe(403);
  const login = await post({
    action: 'start',
    session,
    actor: 'admin',
    credential: 'test-only-admin-credential',
  });
  expect(login.ok()).toBeTruthy();
  const { token } = await login.json();
  const orgId = 'SIM-ORG-A';
  expect(
    (await (await post({ action: 'vessel', token, orgId, vesselId: vessel })).json()).vessel.id,
  ).toBe(vessel);
  const before = await (await post({ action: 'vessel', token, orgId, vesselId: vessel })).json();
  expect(before.vessel.telemetry.receivedAt).toEqual(expect.any(Number));
  await new Promise((resolve) => setTimeout(resolve, 20));
  await request.get('/__preview/mc33-snapshot');
  const after = await (await post({ action: 'vessel', token, orgId, vesselId: vessel })).json();
  expect(after.vessel.telemetry).toEqual(before.vessel.telemetry);
  expect((await pilot()).ok()).toBeTruthy();
  for (const body of [
    { action: 'billing', token: 'forged', orgId },
    { action: 'billing', token, orgId: 'SIM-ORG-B' },
    { action: 'vessel', token, orgId, vesselId: 'DEMO-VESSEL-03' },
    { action: 'lead-list', token: 'forged', orgId },
  ]) {
    const result = await (await post(body)).json();
    expect(result.error || result.leads?.length === 0).toBeTruthy();
  }
  expect((await (await post({ action: 'logout', token, orgId })).json()).loggedOut).toBe(true);
  expect((await (await post({ action: 'billing', token, orgId })).json()).error).toBeTruthy();
  expect((await pilot()).status()).toBe(403);
});

test('concurrent billing requests have one financial effect', async ({ request }) => {
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const post = async (data: object) =>
    (await request.post('/__preview/mc35', { headers, data })).json();
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const { token } = await post({
    action: 'start',
    session: snapshot.position.session,
    credential: 'test-only-admin-credential',
  });
  const orgId = 'SIM-ORG-A';
  const before = (await post({ action: 'billing', token, orgId })).subscription;
  const results = await Promise.all(
    ['concurrent-a', 'concurrent-b'].map((eventId) =>
      post({
        action: 'billing-event',
        token,
        orgId,
        event: { eventId, type: 'PAYMENT_SUCCESS', version: before.version },
      }),
    ),
  );
  expect(results.filter((result) => result.subscription)).toHaveLength(1);
  expect(results.filter((result) => result.error === 'VERSION_CONFLICT')).toHaveLength(1);
  const after = (await post({ action: 'billing', token, orgId })).subscription;
  expect(after.version).toBe(before.version + 1);
  expect(after.invoices).toHaveLength(before.invoices.length + 1);
});
