// Isolated in-process consumer. The validator comes from the versioned Open Marine contract package.
export function createSimulationClient({
  deviceId,
  epoch,
  allowedCapabilities,
  responseVersion,
  execute,
  validateResponse,
  openSession,
  validateSession,
  now = Date.now,
  executeSafety,
  validateSafetyEvent,
}) {
  if (
    !deviceId ||
    !epoch ||
    !Array.isArray(allowedCapabilities) ||
    !Number.isSafeInteger(responseVersion) ||
    responseVersion <= 0 ||
    typeof execute !== 'function' ||
    typeof validateResponse !== 'function' ||
    typeof openSession !== 'function' ||
    typeof validateSession !== 'function' ||
    typeof now !== 'function' ||
    ((executeSafety !== undefined || validateSafetyEvent !== undefined) &&
      (typeof executeSafety !== 'function' || typeof validateSafetyEvent !== 'function'))
  )
    throw new TypeError('Invalid simulator binding');
  const allowed = [...allowedCapabilities];
  let negotiatedPrincipal = null;
  let effectiveCapabilities = null;
  let session = null;
  let simulatedStop = null;
  function invalidate() {
    negotiatedPrincipal = null;
    effectiveCapabilities = null;
    session = null;
    simulatedStop = null;
  }
  function requireCapability(principal, action) {
    if (negotiatedPrincipal !== principal || !effectiveCapabilities)
      throw new Error('CONTRACT_NOT_NEGOTIATED');
    if (!effectiveCapabilities.has(action)) throw new Error('CAPABILITY_NOT_GRANTED');
  }
  function valid(validator, ...args) {
    try {
      return validator(...args) === true;
    } catch {
      return false;
    }
  }
  function invoke(fn, principal, payload, signature, action) {
    try {
      return fn(principal, payload, signature, action, responseVersion, session);
    } catch (error) {
      invalidate();
      throw error;
    }
  }
  return {
    request(principal, payload, signature) {
      let request;
      try {
        request = JSON.parse(payload);
      } catch {
        throw new Error('INVALID_REQUEST');
      }
      if (!request || request.deviceId !== deviceId || request.epoch !== epoch)
        throw new Error('INVALID_REQUEST');
      if (executeSafety && ['safety-stop', 'reset'].includes(request.action))
        throw new Error('USE_SAFETY_CONTRACT');
      if (request.action !== 'observe') requireCapability(principal, request.action);
      let opened;
      if (request.action === 'observe') {
        invalidate();
        try {
          opened = openSession(principal, payload, signature, 1, responseVersion);
        } catch (error) {
          invalidate();
          throw error;
        }
      }
      const response =
        request.action === 'observe'
          ? opened?.response
          : invoke(execute, principal, payload, signature, request.action);
      if (
        !valid(validateResponse, response, {
          action: request.action,
          deviceId,
          epoch,
          allowedCapabilities: allowed,
        })
      ) {
        invalidate();
        throw new Error('INVALID_RESPONSE');
      }
      if (
        !response.ok &&
        (request.action === 'observe' ||
          ['UNAUTHENTICATED', 'FORBIDDEN', 'INVALID_SESSION'].includes(response.error))
      )
        invalidate();
      if (!response.ok && response.error === 'SAFETY_STOP_ACTIVE') simulatedStop = true;
      if (response.ok && request.action === 'observe') {
        if (
          !valid(validateSession, opened.session, {
            principal,
            deviceId,
            epoch,
            allowedCapabilities: allowed,
            now: now(),
          }) ||
          JSON.stringify(opened.session.capabilities) !==
            JSON.stringify(response.result.capabilities)
        ) {
          invalidate();
          throw new Error('INVALID_SESSION');
        }
        session = opened.session.id;
        negotiatedPrincipal = principal;
        effectiveCapabilities = new Set(response.result.capabilities);
        simulatedStop = response.result.emergencyStop;
      }
      if (response.ok && ['safety-stop', 'reset'].includes(request.action)) simulatedStop = null;
      return response;
    },
    safetyState() {
      return simulatedStop;
    },
    sessionId() {
      return session;
    },
    requestSafety(principal, payload, signature) {
      let request;
      try {
        request = JSON.parse(payload);
      } catch {
        throw new Error('INVALID_REQUEST');
      }
      if (
        !request ||
        request.deviceId !== deviceId ||
        request.epoch !== epoch ||
        !['safety-stop', 'reset'].includes(request.action)
      )
        throw new Error('INVALID_REQUEST');
      requireCapability(principal, request.action);
      if (!executeSafety) throw new Error('SAFETY_CONTRACT_UNAVAILABLE');
      const result = invoke(executeSafety, principal, payload, signature, request.action);
      const expected = { action: request.action, deviceId, epoch, allowedCapabilities: allowed };
      if (
        !result ||
        typeof result !== 'object' ||
        Array.isArray(result) ||
        Object.keys(result).sort().join(',') !== 'event,response' ||
        !valid(validateResponse, result.response, expected) ||
        (result.response.ok
          ? !valid(validateSafetyEvent, result.event, {
              action: request.action,
              deviceId,
              epoch,
              requestNonce: request.nonce,
            })
          : result.event !== null)
      ) {
        invalidate();
        throw new Error('INVALID_RESPONSE');
      }
      if (
        !result.response.ok &&
        ['UNAUTHENTICATED', 'FORBIDDEN', 'INVALID_SESSION'].includes(result.response.error)
      )
        invalidate();
      if (!result.response.ok && result.response.error === 'SAFETY_RECOVERY_DENIED')
        simulatedStop = true;
      if (result.event) simulatedStop = result.event.simulatedStop;
      return result;
    },
  };
}
