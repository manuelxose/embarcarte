import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

test('contradictory stored billing contract is rejected without mutation', async () => {
  const source = resolve('scripts/mc35-billing.mjs');
  const mutant = resolve(`scripts/.mc35-billing-corrupt-${process.pid}.mjs`);
  const original = await readFile(source, 'utf8');
  const target = "contract: grant(orgId, 'SIM-DEMO'),";
  assert.ok(original.includes(target));
  try {
    await writeFile(
      mutant,
      original.replace(
        target,
        "contract: { ...grant(orgId, 'SIM-DEMO'), realSubscription: true },",
      ),
      { flag: 'wx' },
    );
    const { createMc35Billing } = await import(pathToFileURL(mutant).href);
    const billing = createMc35Billing(['A'], () => 1_000_000);
    const before = billing.read('A');
    assert.equal(before.contract.realSubscription, true);
    assert.deepEqual(
      billing.change('A', { eventId: 'corrupt', type: 'PAYMENT_SUCCESS', version: 0 }),
      { error: 'CONTRADICTORY_BILLING_STATE' },
    );
    assert.deepEqual(billing.read('A'), before);
    const valid = (await import(pathToFileURL(source).href)).createMc35Billing(
      ['A'],
      () => 1_000_000,
    );
    assert.equal(
      valid.change('A', { eventId: 'valid', type: 'PAYMENT_SUCCESS', version: 0 }).subscription
        .entitlement,
      'ACTIVE',
    );
  } finally {
    await unlink(mutant).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
});
