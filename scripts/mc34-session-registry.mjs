// Preview authorization is separate from the 60-second MC-33 envelope signature lifetime.
export function createMc34SessionRegistry(now = Date.now) {
  const sessions = new Map();
  function prune(time) {
    for (const [id, expiry] of sessions) if (expiry <= time) sessions.delete(id);
  }
  return {
    issue(id) {
      const time = now();
      if (
        !Number.isSafeInteger(time + 1_800_000) ||
        typeof id !== 'string' ||
        !/^[a-f0-9]{64}$/.test(id)
      )
        return false;
      prune(time);
      if (sessions.has(id) || sessions.size >= 1024) return false;
      sessions.set(id, time + 1_800_000);
      return true;
    },
    valid(id) {
      const time = now();
      if (!Number.isSafeInteger(time) || typeof id !== 'string') return false;
      prune(time);
      return sessions.has(id);
    },
  };
}
