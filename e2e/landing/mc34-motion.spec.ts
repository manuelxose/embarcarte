import { expect, test } from '@playwright/test';

test('synthetic server admission accepts only same-origin speed input', async ({
  request,
  baseURL,
}) => {
  const endpoint = '/__preview/mc34-motion';
  const headers = { Origin: baseURL! };
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const session: string = snapshot.position.session;
  expect((await request.post(endpoint, { data: { value: 3, session } })).status()).toBe(403);
  expect(
    (
      await request.post(endpoint, { headers, data: { value: 3, session, vessel: 'other' } })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post(endpoint, { headers, data: { value: 3, session: 'a'.repeat(64) } })
    ).status(),
  ).toBe(401);
  expect((await request.post(endpoint, { headers, data: { value: 3, session } })).status()).toBe(
    403,
  );
  expect(
    (
      await request.post('/__preview/mc35', {
        headers,
        data: { action: 'start', session, credential: 'test-only-admin-credential' },
      })
    ).ok(),
  ).toBe(true);
  expect((await request.post(endpoint, { headers, data: { value: -1, session } })).status()).toBe(
    422,
  );
  const response = await request.post(endpoint, { headers, data: { value: 3, session } });
  expect(response.status()).toBe(200);
  const reading = await response.json();
  expect(reading.value).toBeCloseTo(3);
  expect(reading.provenance.boundary).toBe('MC32_SYNTHETIC_SERVER');
  expect(reading.provenance.session).toBe('ephemeral');
});
