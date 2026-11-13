// Synthetic history is scoped to an authorized organization and vessel or an unbound preview session.
export function createMc35PilotAlerts({
  authorize,
  scope = (session) => `session:${session}`,
  now = Date.now,
}) {
  const histories = new Map();
  let sequence = 0;
  const keyFor = (session, vessel) => {
    if (!authorize(session, vessel)) throw new Error('ACCESS_DENIED');
    return JSON.stringify([scope(session, vessel), vessel]);
  };
  const history = (session, vessel) => {
    const key = keyFor(session, vessel);
    for (const [stored, entry] of histories)
      if (entry.session && !authorize(entry.session, entry.vessel)) histories.delete(stored);
    if (!histories.has(key)) {
      if (histories.size >= 1024) throw new Error('SESSION_LIMIT');
      histories.set(key, {
        session: scope(session, vessel).startsWith('session:') ? session : null,
        vessel,
        alerts: [],
      });
    }
    return histories.get(key).alerts;
  };
  return {
    bind(session, vessel, orgId) {
      if (!authorize(session, vessel)) throw new Error('ACCESS_DENIED');
      const source = JSON.stringify([`session:${session}`, vessel]);
      const target = JSON.stringify([`org:${orgId}`, vessel]);
      const pending = histories.get(source);
      if (!pending) return;
      if (!histories.has(target)) histories.set(target, { session: null, vessel, alerts: [] });
      histories.get(target).alerts.push(...pending.alerts);
      histories.delete(source);
    },
    readForOrganization(orgId, vessel) {
      return structuredClone(histories.get(JSON.stringify([`org:${orgId}`, vessel]))?.alerts ?? []);
    },
    update(session, vessel, state) {
      const alerts = history(session, vessel);
      const fault = ['STOPPED', 'FAULT_LOCKED'].includes(state.mode);
      for (const alert of alerts) {
        if (alert.active && (!fault || alert.mode !== state.mode || alert.reason !== state.reason))
          alert.active = false;
      }
      if (fault && !alerts.some((alert) => alert.active)) {
        if (alerts.length >= 4096) throw new Error('ALERT_HISTORY_LIMIT');
        alerts.push({
          id: `PILOT-ALERT-${++sequence}`,
          vessel,
          mode: state.mode,
          reason: state.reason,
          observedAt: new Date(now()).toISOString(),
          active: true,
          acknowledged: false,
        });
      }
      return structuredClone(alerts);
    },
    read(session, vessel) {
      return structuredClone(history(session, vessel));
    },
    acknowledge(session, vessel, id) {
      const alert = history(session, vessel).find((entry) => entry.id === id);
      if (!alert || alert.acknowledged) return false;
      alert.acknowledged = true;
      return true;
    },
  };
}
