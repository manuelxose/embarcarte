import test from 'node:test';
import assert from 'node:assert/strict';
import { Mc35Professional } from '../preview/landing/mc35-professional.ts';
import { createMc35Fleet } from './mc35-fleet.mjs';

test('fictional professional profiles retain role and ownership boundaries', () => {
  const fleet = createMc35Fleet();
  const workspace = new Mc35Professional(
    fleet.authorize.bind(fleet),
    fleet.canAssignProfessional.bind(fleet),
  );
  const org = 'SIM-ORG-A',
    vessel = 'DEMO-VESSEL-01';
  const tokens = Object.fromEntries(
    ['INSTALLER', 'INTEGRATOR', 'DISTRIBUTOR', 'COORDINATOR', 'OWNER'].map((role) => [
      role,
      fleet.issueSession(`SIM-${role}`, org).token,
    ]),
  );
  for (const role of Object.keys(tokens))
    assert.equal(
      fleet.authorize(tokens[role], org, { vesselId: vessel }).professionalRole,
      role.toLowerCase(),
    );
  const id = workspace.create(
    tokens.OWNER,
    org,
    vessel,
    'Synthetic installation request',
    ['NAV'],
    'owner-create',
  ).id;
  assert.ok(id);
  assert.equal(workspace.assess(tokens.OWNER, org, id, 'owner-assess', 'START', {}, []), 'OK');
  assert.equal(
    workspace.advance(tokens.OWNER, org, id, 'owner-request', 'ASSESSMENT_REQUESTED'),
    'OK',
  );
  assert.equal(workspace.advance(tokens.OWNER, org, id, 'owner-draft', 'DRAFT'), 'UNAUTHORIZED');
  assert.equal(workspace.read(tokens.INSTALLER, org, id), null);
  assert.equal(workspace.read(tokens.COORDINATOR, org, id).id, id);
  assert.equal(
    workspace.assign(tokens.OWNER, org, id, 'bad-assign', 'SIM-INSTALLER'),
    'UNAUTHORIZED',
  );
  assert.equal(workspace.assign(tokens.COORDINATOR, org, id, 'assign', 'SIM-INSTALLER'), 'OK');
  assert.equal(workspace.read(tokens.INSTALLER, org, id).id, id);
  assert.equal(workspace.read(tokens.INTEGRATOR, org, id), null);
  assert.equal(workspace.advance(tokens.INSTALLER, org, id, 'installer-draft', 'DRAFT'), 'OK');
  fleet.revokeMembership('SIM-INSTALLER', org);
  assert.equal(workspace.read(tokens.INSTALLER, org, id), null);
  assert.equal(fleet.authorize(tokens.OWNER, org, { roles: ['admin'] }), null);
});

function fixture() {
  const sessions = new Map([
    ['owner', { user: 'alice', role: 'operator', org: 'A', vessels: ['v1'] }],
    ['other', { user: 'bob', role: 'operator', org: 'A', vessels: ['v1'] }],
    ['foreign', { user: 'eve', role: 'admin', org: 'B', vessels: ['v2'] }],
    ['admin', { user: 'admin', role: 'admin', org: 'A', vessels: ['v1'] }],
    ['viewer', { user: 'viewer', role: 'viewer', org: 'A', vessels: ['v1'] }],
  ]);
  const authorize = (token, org, scope) => {
    const actor = sessions.get(token);
    return actor &&
      actor.org === org &&
      (!scope.vesselId || actor.vessels.includes(scope.vesselId)) &&
      (!scope.roles || scope.roles.includes(actor.role))
      ? actor
      : null;
  };
  return { workspace: new Mc35Professional(authorize), sessions };
}

test('synthetic intake, MC-24 assessment, conditional quote revision and history', () => {
  const { workspace: w } = fixture();
  const { status, id } = w.create(
    'owner',
    'A',
    'v1',
    'Demo vessel requirements',
    ['NAV', 'HUB'],
    'create',
  );
  assert.equal(status, 'OK');
  assert.equal(w.read('owner', 'A', id).readiness.length, 2);
  assert.ok(
    w
      .read('owner', 'A', id)
      .readiness.every((item) => item.orderability === 'NOT_ORDERABLE' && item.missing.length > 0),
  );
  assert.equal(w.advance('owner', 'A', id, 'bad', 'DRAFT'), 'INVALID');
  assert.equal(w.assess('owner', 'A', id, 'assess', 'START', {}, []), 'OK');
  assert.equal(w.read('owner', 'A', id).configuration.outcome, 'INSUFFICIENT_INFORMATION');
  assert.equal(w.advance('owner', 'A', id, 'request', 'ASSESSMENT_REQUESTED'), 'OK');
  assert.equal(w.advance('owner', 'A', id, 'draft', 'DRAFT'), 'OK');
  assert.equal(
    w.revise('owner', 'A', id, 'sku', [{ family: 'NAV', syntheticUnits: 10, sku: 'UNAPPROVED' }]),
    'INVALID',
  );
  assert.equal(w.revise('owner', 'A', id, 'lines', [{ family: 'NAV', syntheticUnits: 10 }]), 'OK');
  assert.equal(
    w.revise('owner', 'A', id, 'lines', [{ family: 'NAV', syntheticUnits: 11 }]),
    'REPLAY',
  );
  assert.equal(w.advance('owner', 'A', id, 'review', 'REVIEW'), 'OK');
  assert.equal(w.advance('owner', 'A', id, 'approve', 'CONDITIONAL_APPROVAL'), 'UNAUTHORIZED');
  assert.equal(w.read('owner', 'A', id).stage, 'REVIEW');
  assert.equal(w.advance('admin', 'A', id, 'approve', 'CONDITIONAL_APPROVAL'), 'OK');
  assert.equal(w.activity('owner', 'A', id, 'follow', 'Schedule simulated survey'), 'OK');
  const snapshot = w.read('owner', 'A', id);
  assert.equal(snapshot.lines[0].syntheticUnits, 10);
  assert.equal(snapshot.stage, 'CONDITIONAL_APPROVAL');
  assert.ok(snapshot.history.some((entry) => entry.includes('admin (admin); operation approve')));
  assert.ok(snapshot.history.at(-1).includes('simulated survey'));
  snapshot.history.length = 0;
  assert.notEqual(w.read('owner', 'A', id).history.length, 0);
});

test('unknown compatibility inputs and claimed prices fail closed without mutating the lead', () => {
  const { workspace: w } = fixture();
  const id = w.create('owner', 'A', 'v1', 'Demo', ['NAV'], 'create').id;
  const before = w.read('owner', 'A', id);
  assert.equal(w.assess('owner', 'A', id, 'bad-bundle', 'UNKNOWN', {}, []), 'INVALID');
  assert.equal(w.assess('owner', 'A', id, 'bad-capability', 'START', {}, ['unknown']), 'INVALID');
  assert.equal(w.assess('owner', 'A', id, 'bad-answers', 'START', { 'GQ-01': 42 }, []), 'INVALID');
  assert.deepEqual(w.read('owner', 'A', id), before);
  assert.equal(w.assess('owner', 'A', id, 'valid', 'START', {}, []), 'OK');
  assert.equal(w.advance('owner', 'A', id, 'request', 'ASSESSMENT_REQUESTED'), 'OK');
  assert.equal(w.advance('owner', 'A', id, 'draft', 'DRAFT'), 'OK');
  assert.equal(
    w.revise('owner', 'A', id, 'price', [
      { family: 'NAV', syntheticUnits: 5, priceApproved: true },
    ]),
    'INVALID',
  );
  assert.deepEqual(w.read('owner', 'A', id).lines, []);
  assert.equal(
    w.revise('owner', 'A', id, 'valid-lines', [{ family: 'NAV', syntheticUnits: 5 }]),
    'OK',
  );
});

test('authorization, access revocation and unsupported compatibility fail closed', () => {
  const { workspace: w, sessions } = fixture();
  const id = w.create('owner', 'A', 'v1', 'Demo', ['PILOT'], 'create').id;
  assert.equal(w.read('foreign', 'B', id), null);
  assert.equal(w.read('other', 'A', id), null);
  assert.equal(w.read('admin', 'A', id).id, id);
  assert.equal(w.read('owner', 'A', 'missing'), null);
  assert.equal(w.create('owner', 'A', 'v2', 'Demo', ['NAV'], 'x').status, 'UNAUTHORIZED');
  assert.equal(w.activity('viewer', 'A', id, 'x', 'secret'), 'UNAUTHORIZED');
  assert.equal(w.activity('foreign', 'A', id, 'x', 'secret'), 'UNAUTHORIZED');
  assert.equal(w.assess('owner', 'A', id, 'assess', 'SAIL', {}, ['autopilot-control']), 'OK');
  assert.equal(w.read('owner', 'A', id).configuration.outcome, 'NOT_SUPPORTED');
  assert.equal(w.advance('owner', 'A', id, 'attempt', 'ASSESSMENT_REQUESTED'), 'INVALID');
  assert.equal(w.assess('owner', 'A', id, 'recover', 'START', {}, []), 'OK');
  assert.equal(w.advance('owner', 'A', id, 'request', 'ASSESSMENT_REQUESTED'), 'OK');
  sessions.delete('owner');
  assert.equal(w.read('owner', 'A', id), null);
  assert.equal(w.activity('owner', 'A', id, 'revoked', 'x'), 'UNAUTHORIZED');
});

test('real fleet boundary rejects foreign and unassigned vessels and revoked sessions', () => {
  const fleet = createMc35Fleet();
  const w = new Mc35Professional(fleet.authorize);
  const { token } = fleet.issueSession('SIM-OPERATOR', 'SIM-ORG-A');
  const foreign = fleet.issueSession('SIM-OTHER', 'SIM-ORG-B').token;
  assert.equal(w.create(token, 'SIM-ORG-A', '', 'Demo', ['NAV'], 'empty').status, 'UNAUTHORIZED');
  assert.equal(
    w.create(token, 'SIM-ORG-A', 'DEMO-VESSEL-02', 'Demo', ['NAV'], 'unassigned').status,
    'UNAUTHORIZED',
  );
  const id = w.create(token, 'SIM-ORG-A', 'DEMO-VESSEL-01', 'Demo', ['NAV'], 'valid').id;
  assert.equal(w.read(foreign, 'SIM-ORG-B', id), null);
  assert.equal(w.activity(foreign, 'SIM-ORG-A', id, 'attack', 'x'), 'UNAUTHORIZED');
  assert.equal(w.read(token, 'SIM-ORG-A', id).id, id);
  fleet.revokeMembership('SIM-OPERATOR', 'SIM-ORG-A');
  assert.equal(w.read(token, 'SIM-ORG-A', id), null);
  assert.equal(w.activity(token, 'SIM-ORG-A', id, 'revoked', 'x'), 'UNAUTHORIZED');
});
