import test from 'node:test';
import assert from 'node:assert/strict';
import { createMc35Fleet } from './mc35-fleet.mjs';
import { Mc35Professional } from '../preview/landing/mc35-professional.ts';

test('identity, governed quotation and billing reject cross-boundary attacks and recover', () => {
  const fleet = createMc35Fleet({ readTelemetry: () => ({ status: 'CURRENT' }) });
  const professional = new Mc35Professional(
    fleet.authorize.bind(fleet),
    fleet.canAssignProfessional.bind(fleet),
  );
  const org = 'SIM-ORG-A';
  const admin = fleet.issueSession('SIM-ADMIN', org).token;
  const owner = fleet.issueSession('SIM-OWNER', org).token;
  const foreign = fleet.issueSession('SIM-OTHER', 'SIM-ORG-B').token;
  const denied = { error: 'NOT_FOUND_OR_FORBIDDEN' };
  assert.equal(fleet.vessel(admin, org, 'DEMO-VESSEL-01').vessel.id, 'DEMO-VESSEL-01');
  assert.deepEqual(fleet.vessel('forged', org, 'DEMO-VESSEL-01'), denied);
  assert.deepEqual(fleet.vessel(admin, 'SIM-ORG-B', 'DEMO-VESSEL-03'), denied);
  assert.deepEqual(fleet.vessel(owner, org, 'DEMO-VESSEL-02'), denied);
  assert.deepEqual(fleet.billing(owner, org), denied);
  assert.deepEqual(fleet.billing(foreign, org), denied);
  assert.equal(fleet.vessel(admin, org, 'DEMO-VESSEL-01').vessel.id, 'DEMO-VESSEL-01');

  const lead = professional.create(owner, org, 'DEMO-VESSEL-01', 'Synthetic', ['NAV'], 'create');
  assert.equal(lead.status, 'OK');
  assert.equal(professional.assess(owner, org, lead.id, 'assess', 'START', {}, []), 'OK');
  assert.equal(professional.advance(owner, org, lead.id, 'request', 'ASSESSMENT_REQUESTED'), 'OK');
  assert.equal(professional.advance(admin, org, lead.id, 'draft', 'DRAFT'), 'OK');
  const before = professional.read(admin, org, lead.id);
  assert.equal(professional.read(foreign, 'SIM-ORG-B', lead.id), null);
  assert.equal(
    professional.revise(admin, org, lead.id, 'bad-sku', [
      { family: 'NAV', syntheticUnits: 1, candidateId: 'INVALID' },
    ]),
    'INVALID',
  );
  assert.equal(
    professional.revise(owner, org, lead.id, 'bad-role', [
      { family: 'NAV', syntheticUnits: 1, candidateId: 'SKU-CAND-NAV-PRO' },
    ]),
    'UNAUTHORIZED',
  );
  assert.deepEqual(professional.read(admin, org, lead.id), before);
  assert.equal(
    professional.revise(admin, org, lead.id, 'valid-sku', [
      { family: 'NAV', syntheticUnits: 1, candidateId: 'SKU-CAND-NAV-PRO' },
    ]),
    'OK',
  );
  const quote = professional.read(admin, org, lead.id);
  assert.equal(quote.lineGovernance[0].orderability, 'NOT_ORDERABLE');
  assert.equal(quote.lineGovernance[0].quoteState, 'CONDITIONAL');
  assert.equal(quote.lineGovernance[0].compatibility, 'INSUFFICIENT_INFORMATION');
  assert.equal(
    professional.advance(admin, org, lead.id, 'invalid-approval', 'CONDITIONAL_APPROVAL'),
    'INVALID',
  );
  assert.deepEqual(professional.read(admin, org, lead.id), quote);

  const initial = fleet.billing(admin, org).subscription;
  const renewal = { eventId: 'renew-cross', type: 'PAYMENT_SUCCESS', version: initial.version };
  assert.deepEqual(fleet.changeBilling(foreign, org, renewal), denied);
  const renewed = fleet.changeBilling(admin, org, renewal).subscription;
  assert.equal(renewed.contract.subscriptionId, initial.contract.subscriptionId);
  assert.equal(
    fleet.changeBilling(admin, org, { ...renewal, type: 'CANCEL', version: renewed.version }).error,
    'DUPLICATE_EVENT',
  );
  assert.deepEqual(fleet.billing(admin, org).subscription, renewed);
  const failed = fleet.changeBilling(admin, org, {
    eventId: 'failed-cross',
    type: 'PAYMENT_FAILURE',
    version: renewed.version,
  }).subscription;
  assert.equal(failed.entitlement, 'INACTIVE');
  assert.deepEqual(fleet.vessel(admin, org, 'DEMO-VESSEL-01'), { error: 'ENTITLEMENT_INACTIVE' });
  assert.equal(
    fleet.changeBilling(admin, org, {
      eventId: 'recover-cross',
      type: 'PAYMENT_SUCCESS',
      version: failed.version,
    }).subscription.entitlement,
    'ACTIVE',
  );
  assert.equal(fleet.vessel(admin, org, 'DEMO-VESSEL-01').vessel.id, 'DEMO-VESSEL-01');
  assert.equal(fleet.endSession(admin), true);
  assert.equal(professional.read(admin, org, lead.id), null);
  const restored = fleet.issueSession('SIM-ADMIN', org).token;
  assert.deepEqual(professional.read(restored, org, lead.id), quote);
});
