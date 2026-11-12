import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createSimulationClient } from './mc32-simulation-client.mjs';

const body = (action) =>
  JSON.stringify({ deviceId: 'sim', epoch: 'epoch', action, nonce: 'a'.repeat(32) });

test('validator exceptions and non-boolean results invalidate negotiation and state', () => {
  for (const invalid of [
    () => {
      throw new Error('failure');
    },
    () => 'true',
    () => ({}),
    () => Promise.resolve(true),
  ]) {
    let responseValidator = () => true;
    let eventValidator = () => true;
    let dispatches = 0;
    const client = createSimulationClient({
      deviceId: 'sim',
      epoch: 'epoch',
      responseVersion: 2,
      allowedCapabilities: ['observe', 'stop', 'safety-stop'],
      openSession() {
        dispatches++;
        const capabilities = ['observe', 'stop', 'safety-stop'];
        return {
          response: { ok: true, result: { capabilities, emergencyStop: false } },
          session: { id: 'session', capabilities },
        };
      },
      validateSession: () => true,
      execute(_principal, _payload, _signature, action) {
        dispatches++;
        return action === 'observe'
          ? {
              ok: true,
              result: { capabilities: ['observe', 'stop', 'safety-stop'], emergencyStop: false },
            }
          : { ok: true, result: null };
      },
      validateResponse: (...args) => responseValidator(...args),
      executeSafety() {
        dispatches++;
        return { response: { ok: true }, event: { simulatedStop: true } };
      },
      validateSafetyEvent: (...args) => eventValidator(...args),
    });
    assert.equal(client.request('p', body('observe'), Buffer.alloc(0)).ok, true);
    assert.equal(client.safetyState(), false);
    responseValidator = invalid;
    assert.throws(() => client.request('p', body('stop'), Buffer.alloc(0)), /INVALID_RESPONSE/);
    assert.equal(client.safetyState(), null);
    const before = dispatches;
    assert.throws(
      () => client.request('p', body('stop'), Buffer.alloc(0)),
      /CONTRACT_NOT_NEGOTIATED/,
    );
    assert.equal(dispatches, before);
    responseValidator = () => true;
    assert.equal(client.request('p', body('observe'), Buffer.alloc(0)).ok, true);
    eventValidator = invalid;
    assert.throws(
      () => client.requestSafety('p', body('safety-stop'), Buffer.alloc(0)),
      /INVALID_RESPONSE/,
    );
    assert.equal(client.safetyState(), null);
    assert.throws(
      () => client.requestSafety('p', body('safety-stop'), Buffer.alloc(0)),
      /CONTRACT_NOT_NEGOTIATED/,
    );
    eventValidator = () => true;
    assert.equal(client.request('p', body('observe'), Buffer.alloc(0)).ok, true);
    assert.equal(
      client.requestSafety('p', body('safety-stop'), Buffer.alloc(0)).event.simulatedStop,
      true,
    );
  }
});

test('mutating requests require the authenticated simulator capability before dispatch', () => {
  let dispatches = 0;
  let capabilities = ['observe'];
  const client = createSimulationClient({
    deviceId: 'sim',
    epoch: 'epoch',
    responseVersion: 2,
    allowedCapabilities: ['observe', 'configure', 'safety-stop'],
    openSession() {
      dispatches++;
      return {
        response: { ok: true, result: { capabilities, emergencyStop: false } },
        session: { id: 'session', capabilities: [...capabilities] },
      };
    },
    validateSession: () => true,
    execute(_principal, _payload, _signature, action) {
      dispatches++;
      return action === 'observe'
        ? { ok: true, result: { capabilities, emergencyStop: false } }
        : { ok: true };
    },
    validateResponse: () => true,
    executeSafety() {
      dispatches++;
      return { response: { ok: true }, event: { simulatedStop: true } };
    },
    validateSafetyEvent: () => true,
  });
  client.request('p', body('observe'), Buffer.alloc(0));
  capabilities.push('configure', 'safety-stop');
  assert.throws(
    () => client.request('p', body('configure'), Buffer.alloc(0)),
    /CAPABILITY_NOT_GRANTED/,
  );
  assert.throws(
    () => client.requestSafety('p', body('safety-stop'), Buffer.alloc(0)),
    /CAPABILITY_NOT_GRANTED/,
  );
  assert.equal(dispatches, 1);
  client.request('p', body('observe'), Buffer.alloc(0));
  assert.equal(client.request('p', body('configure'), Buffer.alloc(0)).ok, true);
  assert.equal(
    client.requestSafety('p', body('safety-stop'), Buffer.alloc(0)).event.simulatedStop,
    true,
  );
});

test('invalid session response clears the previous session before any command', () => {
  let validSession = true;
  let dispatches = 0;
  const capabilities = ['observe', 'stop'];
  const client = createSimulationClient({
    deviceId: 'sim',
    epoch: 'epoch',
    responseVersion: 3,
    allowedCapabilities: capabilities,
    openSession: () => ({
      response: { ok: true, result: { capabilities, emergencyStop: false } },
      session: { id: 'id', capabilities },
    }),
    validateSession: () => validSession,
    validateResponse: () => true,
    execute: () => {
      dispatches++;
      return { ok: true };
    },
  });
  client.request('p', body('observe'), Buffer.alloc(0));
  assert.equal(client.sessionId(), 'id');
  validSession = false;
  assert.throws(() => client.request('p', body('observe'), Buffer.alloc(0)), /INVALID_SESSION/);
  assert.equal(client.sessionId(), null);
  assert.throws(
    () => client.request('p', body('stop'), Buffer.alloc(0)),
    /CONTRACT_NOT_NEGOTIATED/,
  );
  assert.equal(dispatches, 0);
});
