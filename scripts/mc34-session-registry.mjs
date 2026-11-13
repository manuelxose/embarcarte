// Preview authorization is separate from the 60-second MC-33 envelope signature lifetime.
export function createMc34SessionRegistry(now = Date.now) {
  const sessions = new Map();
  function prune(time) {
    for (const [id, entry] of sessions) if (entry.expiry <= time) sessions.delete(id);
  }
  return {
    issue(id, vessel = 'DEMO-VESSEL-01') {
      const time = now();
      if (
        !Number.isSafeInteger(time + 1_800_000) ||
        typeof id !== 'string' ||
        !/^[a-f0-9]{64}$/.test(id) ||
        typeof vessel !== 'string' ||
        !/^DEMO-VESSEL-0[1-4]$/.test(vessel)
      )
        return false;
      prune(time);
      if (sessions.has(id) || sessions.size >= 1024) return false;
      sessions.set(id, { expiry: time + 1_800_000, vessel });
      return true;
    },
    valid(id, vessel) {
      const time = now();
      if (!Number.isSafeInteger(time) || typeof id !== 'string') return false;
      prune(time);
      const entry = sessions.get(id);
      return Boolean(entry && (vessel === undefined || entry.vessel === vessel));
    },
    vesselFor(id) {
      const time = now();
      if (!Number.isSafeInteger(time) || typeof id !== 'string') return null;
      prune(time);
      return sessions.get(id)?.vessel ?? null;
    },
    expiresAt(id) {
      const time = now();
      if (!Number.isSafeInteger(time) || typeof id !== 'string') return null;
      prune(time);
      return sessions.get(id)?.expiry ?? null;
    },
    revoke(id) {
      return sessions.delete(id);
    },
  };
}
