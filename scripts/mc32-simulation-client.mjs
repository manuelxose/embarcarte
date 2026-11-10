// Isolated in-process consumer. The validator comes from the versioned Open Marine contract package.
export function createSimulationClient({
  deviceId,
  epoch,
  allowedCapabilities,
  execute,
  validateResponse,
}) {
  if (
    !deviceId ||
    !epoch ||
    !Array.isArray(allowedCapabilities) ||
    typeof execute !== 'function' ||
    typeof validateResponse !== 'function'
  )
    throw new TypeError('Invalid simulator binding');
  const allowed = [...allowedCapabilities];
  let negotiatedPrincipal = null;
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
      if (request.action !== 'observe' && negotiatedPrincipal !== principal)
        throw new Error('CONTRACT_NOT_NEGOTIATED');
      const response = execute(principal, payload, signature, request.action);
      if (
        !validateResponse(response, {
          action: request.action,
          deviceId,
          epoch,
          allowedCapabilities: allowed,
        })
      ) {
        negotiatedPrincipal = null;
        throw new Error('INVALID_RESPONSE');
      }
      if (!response.ok && response.error === 'UNAUTHENTICATED') negotiatedPrincipal = null;
      if (response.ok && request.action === 'observe') negotiatedPrincipal = principal;
      return response;
    },
  };
}
