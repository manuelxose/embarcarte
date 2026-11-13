// In-process software communication watchdog; it is not an independent physical safety device.
export function createMc35Watchdog({
  now = Date.now,
  timeoutMs,
  onExpire,
  validate = () => true,
  onRevoke = () => {},
  autoStart = true,
}) {
  if (
    typeof now !== 'function' ||
    typeof onExpire !== 'function' ||
    typeof validate !== 'function' ||
    typeof onRevoke !== 'function' ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0
  )
    throw new TypeError('INVALID_WATCHDOG');
  const entries = new Map();
  function state(key) {
    let entry = entries.get(key);
    if (!entry)
      entries.set(key, (entry = { sequence: -1, deadline: null, expired: true, last: 0 }));
    return entry;
  }
  function healthy(key) {
    const entry = state(key);
    const time = now();
    if (
      !Number.isSafeInteger(time) ||
      time < entry.last ||
      entry.deadline === null ||
      time >= entry.deadline
    ) {
      if (!entry.expired) {
        entry.expired = true;
        onExpire(key);
      }
      return false;
    }
    entry.last = time;
    return !entry.expired;
  }
  function sweep() {
    for (const key of entries.keys()) {
      if (!validate(key)) {
        onExpire(key);
        entries.delete(key);
        onRevoke(key);
      } else healthy(key);
    }
  }
  const timer = autoStart
    ? setInterval(sweep, Math.max(1, Math.min(1000, Math.floor(timeoutMs / 4))))
    : null;
  timer?.unref();
  return {
    healthy,
    heartbeat(key, sequence, issuedAt) {
      const entry = state(key);
      const time = now();
      if (
        typeof key !== 'string' ||
        !key ||
        !Number.isSafeInteger(sequence) ||
        sequence < 0 ||
        sequence <= entry.sequence ||
        !Number.isSafeInteger(time) ||
        time < entry.last ||
        !Number.isSafeInteger(time + timeoutMs) ||
        !Number.isSafeInteger(issuedAt) ||
        issuedAt > time + 250 ||
        time - issuedAt >= timeoutMs
      )
        return false;
      healthy(key);
      entry.sequence = sequence;
      entry.last = time;
      entry.deadline = time + timeoutMs;
      entry.expired = false;
      return true;
    },
    sweep,
    close() {
      if (timer) clearInterval(timer);
    },
  };
}
