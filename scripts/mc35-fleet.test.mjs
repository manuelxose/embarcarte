import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMc35Fleet } from './mc35-fleet.mjs';

function setup() {
  let time = 1000000000;
  const fleet = createMc35Fleet({
    now: () => time,
    readTelemetry: (id) => ({
      vessel: id,
      status: 'CURRENT',
      alerts: ['SYNTHETIC'],
      observedAt: time,
    }),
  });
  const admin = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  const operator = fleet.issueSession('SIM-OPERATOR', 'SIM-ORG-A').token;
  const other = fleet.issueSession('SIM-OTHER', 'SIM-ORG-B').token;
  return {
    fleet,
    admin,
    operator,
    other,
    advance: (ms) => {
      time += ms;
    },
  };
}
const denied = { error: 'NOT_FOUND_OR_FORBIDDEN' };

test('organization, assignment, telemetry and billing are enforced at the boundary', () => {
  const { fleet, admin, operator, other } = setup();
  assert.deepEqual(fleet.organizations(admin, 'SIM-ORG-A').organizations, [
    'SIM-ORG-A',
    'SIM-ORG-B',
  ]);
  assert.equal(
    fleet.vessel(operator, 'SIM-ORG-A', 'DEMO-VESSEL-01').vessel.telemetry.status,
    'CURRENT',
  );
  assert.equal(fleet.vessels(operator, 'SIM-ORG-A').vessels.length, 1);
  for (const id of ['DEMO-VESSEL-02', 'DEMO-VESSEL-03', 'UNKNOWN'])
    assert.deepEqual(fleet.vessel(operator, 'SIM-ORG-A', id), denied);
  assert.deepEqual(fleet.vessel(other, 'SIM-ORG-A', 'DEMO-VESSEL-01'), denied);
  assert.deepEqual(fleet.billing(other, 'SIM-ORG-A'), denied);
  assert.deepEqual(fleet.billing(operator, 'SIM-ORG-A'), denied);
  assert.deepEqual(fleet.vessels(admin, 'FORGED'), denied);
  assert.deepEqual(fleet.issueSession('toString', 'SIM-ORG-A'), denied);
  assert.equal(fleet.authorize(operator, 'SIM-ORG-A', { roles: ['admin'] }), null);
  assert.equal(fleet.authorize(operator, 'SIM-ORG-A', { vesselId: 'DEMO-VESSEL-02' }), null);
  assert.equal(
    fleet.authorize(operator, 'SIM-ORG-A', { vesselId: 'DEMO-VESSEL-01' }).role,
    'operator',
  );
});

test('revoked and replayed sessions cannot read protected data', () => {
  const { fleet, admin, operator, advance } = setup();
  assert.equal(fleet.revokeMembership('SIM-OPERATOR', 'SIM-ORG-A'), true);
  assert.deepEqual(fleet.vessels(operator, 'SIM-ORG-A'), denied);
  assert.equal(fleet.endSession(admin), true);
  assert.deepEqual(fleet.vessels(admin, 'SIM-ORG-A'), denied);
  const another = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  advance(1800000);
  assert.deepEqual(fleet.vessels(another, 'SIM-ORG-A'), denied);
});

test('expired or unauthorized sessions cannot change billing and a new session recovers', () => {
  const { fleet, admin, operator, advance } = setup();
  const before = fleet.billing(admin, 'SIM-ORG-A').subscription;
  const event = { eventId: 'denied', type: 'CANCEL', version: before.version };
  assert.deepEqual(fleet.changeBilling(operator, 'SIM-ORG-A', event), denied);
  assert.deepEqual(fleet.changeBilling('forged', 'SIM-ORG-A', event), denied);
  assert.deepEqual(fleet.changeBilling(admin, 'SIM-ORG-B', event), denied);
  assert.deepEqual(fleet.billing(admin, 'SIM-ORG-A').subscription, before);
  advance(1800000);
  assert.deepEqual(fleet.changeBilling(admin, 'SIM-ORG-A', event), denied);
  const replacement = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  assert.deepEqual(fleet.billing(replacement, 'SIM-ORG-A').subscription, before);
  assert.equal(
    fleet.changeBilling(replacement, 'SIM-ORG-A', event).subscription.status,
    'CANCELLED',
  );
});

test('organization switch requires membership and invalidates the previous session', () => {
  const { fleet, admin, operator } = setup();
  assert.deepEqual(fleet.switchOrganization(operator, 'SIM-ORG-A', 'SIM-ORG-B'), denied);
  assert.equal(fleet.vessels(operator, 'SIM-ORG-A').vessels.length, 1);
  const next = fleet.switchOrganization(admin, 'SIM-ORG-A', 'SIM-ORG-B').token;
  assert.deepEqual(fleet.vessels(admin, 'SIM-ORG-A'), denied);
  assert.equal(fleet.vessels(next, 'SIM-ORG-B').vessels.length, 2);
});

test('preview binding requires both credentials, prevents replay, and follows authorization', () => {
  const valid = new Set(['preview-secret']);
  const calls = [];
  const fleet = createMc35Fleet({
    validatePreviewSession: (id) => valid.has(id),
    readTelemetry: (id, identity) => {
      calls.push({ id, identity });
      return { status: 'CURRENT', pilot: identity.previewSession ? 'LINKED' : null };
    },
  });
  const a = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  const b = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  assert.deepEqual(fleet.linkPreviewSession(a, 'SIM-ORG-B', 'preview-secret'), denied);
  assert.deepEqual(fleet.linkPreviewSession(a, 'SIM-ORG-A', 'invalid'), denied);
  assert.deepEqual(fleet.linkPreviewSession(a, 'SIM-ORG-A', 'preview-secret'), { linked: true });
  assert.deepEqual(fleet.linkPreviewSession(b, 'SIM-ORG-A', 'preview-secret'), denied);
  assert.deepEqual(fleet.vessel(a, 'SIM-ORG-A', 'DEMO-VESSEL-03'), denied);
  assert.equal(calls.length, 0);
  assert.equal(fleet.vessel(a, 'SIM-ORG-A', 'DEMO-VESSEL-01').vessel.telemetry.pilot, 'LINKED');
  assert.equal(calls[0].identity.previewSession, 'preview-secret');
  const transfer = fleet.switchOrganization(a, 'SIM-ORG-A', 'SIM-ORG-B');
  assert.equal(transfer.previousSession, 'preview-secret');
  const switched = transfer.token;
  assert.deepEqual(fleet.vessels(a, 'SIM-ORG-A'), denied);
  assert.deepEqual(fleet.vessel(switched, 'SIM-ORG-B', 'DEMO-VESSEL-01'), denied);
  valid.delete('preview-secret');
  assert.equal(fleet.vessels(switched, 'SIM-ORG-B').vessels.length, 2);
  assert.equal(calls.at(-1).identity.previewSession, undefined);
  valid.add('new-preview');
  assert.deepEqual(
    fleet.replacePreviewSession(switched, 'SIM-ORG-B', 'DEMO-VESSEL-03', 'new-preview'),
    { linked: true, previousSession: null },
  );
  assert.equal(
    fleet.vessel(switched, 'SIM-ORG-B', 'DEMO-VESSEL-03').vessel.telemetry.pilot,
    'LINKED',
  );
});

test('replacing a preview session requires matching authorized vessel and rejects replay', () => {
  const entries = new Map([
    ['old', 'DEMO-VESSEL-01'],
    ['new', 'DEMO-VESSEL-02'],
    ['foreign', 'DEMO-VESSEL-03'],
  ]);
  const calls = [];
  const fleet = createMc35Fleet({
    validatePreviewSession: (id, vessel) =>
      entries.has(id) && (vessel === undefined || entries.get(id) === vessel),
    readTelemetry: (id, ctx) => {
      calls.push([id, ctx.previewSession]);
      return { status: 'CURRENT' };
    },
  });
  const admin = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  assert.deepEqual(fleet.linkPreviewSession(admin, 'SIM-ORG-A', 'old'), { linked: true });
  assert.deepEqual(
    fleet.replacePreviewSession(admin, 'SIM-ORG-A', 'DEMO-VESSEL-02', 'foreign'),
    denied,
  );
  assert.deepEqual(
    fleet.replacePreviewSession(admin, 'SIM-ORG-A', 'DEMO-VESSEL-03', 'foreign'),
    denied,
  );
  assert.deepEqual(fleet.replacePreviewSession(admin, 'SIM-ORG-A', 'DEMO-VESSEL-02', 'new'), {
    linked: true,
    previousSession: 'old',
  });
  assert.deepEqual(
    fleet.replacePreviewSession(admin, 'SIM-ORG-A', 'DEMO-VESSEL-01', 'old'),
    denied,
  );
  fleet.vessel(admin, 'SIM-ORG-A', 'DEMO-VESSEL-01');
  fleet.vessel(admin, 'SIM-ORG-A', 'DEMO-VESSEL-02');
  assert.deepEqual(calls, [
    ['DEMO-VESSEL-01', undefined],
    ['DEMO-VESSEL-02', 'new'],
  ]);
  entries.delete('new');
  assert.deepEqual(fleet.vessels(admin, 'SIM-ORG-A'), denied);
});

test('billing failure, idempotency, recovery, cancellation and optimistic concurrency', () => {
  const { fleet, admin, operator, other, advance } = setup();
  const before = fleet.billing(admin, 'SIM-ORG-A').subscription;
  assert.equal(before.entitlement, 'ACTIVE');
  const event = { eventId: 'failure-1', type: 'PAYMENT_FAILURE', version: 0 };
  assert.deepEqual(fleet.changeBilling(operator, 'SIM-ORG-A', event), denied);
  assert.deepEqual(fleet.changeBilling(other, 'SIM-ORG-A', event), denied);
  const failed = fleet.changeBilling(admin, 'SIM-ORG-A', event).subscription;
  assert.equal(failed.entitlement, 'INACTIVE');
  assert.equal(failed.invoices[0].status, 'SIMULATED_FAILED');
  assert.equal(failed.invoices[0].accountingState, 'POSTED');
  assert.equal(fleet.changeBilling(admin, 'SIM-ORG-A', event).error, 'DUPLICATE_EVENT');
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', {
      eventId: 'concurrent',
      type: 'PAYMENT_SUCCESS',
      version: 0,
    }).error,
    'VERSION_CONFLICT',
  );
  const recovered = fleet.changeBilling(admin, 'SIM-ORG-A', {
    eventId: 'recovery',
    type: 'PAYMENT_SUCCESS',
    version: 1,
  }).subscription;
  assert.equal(recovered.entitlement, 'ACTIVE');
  assert.equal(recovered.invoices.length, 1);
  assert.equal(recovered.invoices[0].invoiceId, failed.invoices[0].invoiceId);
  assert.equal(recovered.invoices[0].status, 'SIMULATED_PAID');
  assert.equal(recovered.invoices[0].accountingState, 'RECONCILED');
  assert.equal(fleet.billing(other, 'SIM-ORG-B').subscription.invoices.length, 0);
  const cancelled = fleet.changeBilling(admin, 'SIM-ORG-A', {
    eventId: 'cancel',
    type: 'CANCEL',
    version: 2,
  }).subscription;
  assert.equal(cancelled.entitlement, 'INACTIVE');
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', {
      eventId: 'again',
      type: 'PAYMENT_SUCCESS',
      version: 3,
    }).error,
    'INVALID_STATE',
  );
  const fresh = setup();
  fresh.advance(31 * 86400000);
  const session = fresh.fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  assert.equal(fresh.fleet.billing(session, 'SIM-ORG-A').subscription.entitlement, 'INACTIVE');
  advance(1);
});

test('FLEET uses MC-26 synthetic organization grants and draft invoice contracts', () => {
  const { fleet, admin, other, advance } = setup();
  const initial = fleet.billing(admin, 'SIM-ORG-A').subscription;
  assert.equal(initial.contract.state, 'TEST_ENTITLEMENT_GRANTED');
  assert.equal(initial.contract.grant.scopeId, 'SIM-ORG-A');
  assert.equal(initial.contract.synthetic, true);
  assert.equal(initial.contract.realSubscription, false);
  const input = { eventId: 'contract-1', type: 'PAYMENT_SUCCESS', version: 0 };
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', { ...input, status: 'CANCELLED' }).error,
    'INVALID_EVENT',
  );
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', { ...input, entitlement: 'ACTIVE' }).error,
    'INVALID_EVENT',
  );
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', { ...input, contractVersion: 'unknown' }).error,
    'INVALID_CONTRACT_VERSION',
  );
  assert.deepEqual(fleet.changeBilling(other, 'SIM-ORG-A', input), denied);
  assert.deepEqual(fleet.billing(admin, 'SIM-ORG-A').subscription, initial);
  const renewed = fleet.changeBilling(admin, 'SIM-ORG-A', input).subscription;
  assert.equal(renewed.contract.subscriptionId, initial.contract.subscriptionId);
  assert.equal(renewed.invoices[0].state, 'DRAFT');
  assert.equal(renewed.invoices[0].accountingState, 'RECONCILED');
  assert.equal(renewed.invoices[0].synthetic, true);
  assert.deepEqual(renewed.invoices[0].amount, { amountMinor: 0, currency: 'EUR' });
  assert.equal(renewed.invoices[0].legalIdentity, null);
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', { ...input, type: 'PAYMENT_FAILURE', version: 1 })
      .error,
    'DUPLICATE_EVENT',
  );
  assert.deepEqual(fleet.billing(admin, 'SIM-ORG-A').subscription, renewed);
  assert.equal(fleet.billing(other, 'SIM-ORG-B').subscription.invoices.length, 0);
  advance(61 * 86400000);
  const renewedSession = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  const expired = fleet.billing(renewedSession, 'SIM-ORG-A').subscription;
  assert.equal(expired.entitlement, 'INACTIVE');
  assert.equal(expired.contract.state, 'TEST_ENTITLEMENT_EXPIRED');
  assert.equal(expired.contract.grant.state, 'EXPIRED');
  const recovered = fleet.changeBilling(renewedSession, 'SIM-ORG-A', {
    eventId: 'renew',
    type: 'PAYMENT_SUCCESS',
    version: 1,
  }).subscription;
  assert.equal(recovered.entitlement, 'ACTIVE');
  assert.equal(recovered.contract.state, 'TEST_ENTITLEMENT_GRANTED');
  assert.equal(recovered.contract.subscriptionId, initial.contract.subscriptionId);
});

test('inactive entitlement blocks fleet telemetry until a permitted synthetic recovery', () => {
  let reads = 0;
  const fleet = createMc35Fleet({
    readTelemetry: () => {
      reads++;
      return { status: 'CURRENT' };
    },
  });
  const admin = fleet.issueSession('SIM-ADMIN', 'SIM-ORG-A').token;
  const other = fleet.issueSession('SIM-OTHER', 'SIM-ORG-B').token;
  assert.equal(
    fleet.vessel(admin, 'SIM-ORG-A', 'DEMO-VESSEL-01').vessel.telemetry.status,
    'CURRENT',
  );
  assert.equal(reads, 1);
  fleet.changeBilling(admin, 'SIM-ORG-A', {
    eventId: 'failed',
    type: 'PAYMENT_FAILURE',
    version: 0,
  });
  assert.deepEqual(fleet.vessels(admin, 'SIM-ORG-A'), { error: 'ENTITLEMENT_INACTIVE' });
  assert.deepEqual(fleet.vessel(admin, 'SIM-ORG-A', 'DEMO-VESSEL-01'), {
    error: 'ENTITLEMENT_INACTIVE',
  });
  assert.deepEqual(fleet.vessel(other, 'SIM-ORG-A', 'DEMO-VESSEL-01'), denied);
  assert.equal(reads, 1);
  assert.equal(
    fleet.changeBilling(admin, 'SIM-ORG-A', {
      eventId: 'recover',
      type: 'PAYMENT_SUCCESS',
      version: 1,
    }).subscription.entitlement,
    'ACTIVE',
  );
  assert.equal(
    fleet.vessel(admin, 'SIM-ORG-A', 'DEMO-VESSEL-01').vessel.telemetry.status,
    'CURRENT',
  );
  assert.equal(reads, 2);
});
