// Isolated in-process consumer. The validator comes from the versioned Open Marine contract package.
export function createSimulationClient({
  deviceId,
  epoch,
  allowedCapabilities,
  responseVersion,
  execute,
  validateResponse,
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
    ((executeSafety !== undefined || validateSafetyEvent !== undefined) &&
      (typeof executeSafety !== 'function' || typeof validateSafetyEvent !== 'function'))
  )
    throw new TypeError('Invalid simulator binding');
  const allowed = [...allowedCapabilities];
  let negotiatedPrincipal = null;
  let simulatedStop = null;
  function invoke(fn, principal, payload, signature, action) {
    try {
      return fn(principal, payload, signature, action, responseVersion);
    } catch (error) {
      negotiatedPrincipal = null;
      simulatedStop = null;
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
      if (request.action !== 'observe' && negotiatedPrincipal !== principal)
        throw new Error('CONTRACT_NOT_NEGOTIATED');
      const response = invoke(execute, principal, payload, signature, request.action);
      if (
        !validateResponse(response, {
          action: request.action,
          deviceId,
          epoch,
          allowedCapabilities: allowed,
        })
      ) {
        negotiatedPrincipal = null;
        simulatedStop = null;
        throw new Error('INVALID_RESPONSE');
      }
      if (!response.ok && response.error === 'UNAUTHENTICATED') {
        negotiatedPrincipal = null;
        simulatedStop = null;
      }
      if (response.ok && request.action === 'observe') negotiatedPrincipal = principal;
      if (response.ok && request.action === 'observe')
        simulatedStop = response.result.emergencyStop;
      if (response.ok && ['safety-stop', 'reset'].includes(request.action)) simulatedStop = null;
      return response;
    },
    safetyState() {
      return simulatedStop;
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
      if (negotiatedPrincipal !== principal) throw new Error('CONTRACT_NOT_NEGOTIATED');
      if (!executeSafety) throw new Error('SAFETY_CONTRACT_UNAVAILABLE');
      const result = invoke(executeSafety, principal, payload, signature, request.action);
      const expected = { action: request.action, deviceId, epoch, allowedCapabilities: allowed };
      if (
        !result ||
        typeof result !== 'object' ||
        Array.isArray(result) ||
        Object.keys(result).sort().join(',') !== 'event,response' ||
        !validateResponse(result.response, expected) ||
        (result.response.ok
          ? !validateSafetyEvent(result.event, {
              action: request.action,
              deviceId,
              epoch,
              requestNonce: request.nonce,
            })
          : result.event !== null)
      ) {
        negotiatedPrincipal = null;
        simulatedStop = null;
        throw new Error('INVALID_RESPONSE');
      }
      if (!result.response.ok && result.response.error === 'UNAUTHENTICATED') {
        negotiatedPrincipal = null;
        simulatedStop = null;
      }
      if (result.event) simulatedStop = result.event.simulatedStop;
      return result;
    },
  };
}
