// This validates a synthetic fixture identifier, not fleet authorization.
export function requireDemoVessel(vessel) {
  if (typeof vessel !== 'string' || !/^DEMO-VESSEL-0[1-4]$/.test(vessel))
    throw new TypeError('INVALID_DEMO_VESSEL');
  return vessel;
}
