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
