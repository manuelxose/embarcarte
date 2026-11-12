/** Register only the internal demo; never register during server-side rendering. */
export async function registerMc33Offline(): Promise<boolean> {
  if (!('serviceWorker' in navigator) || !navigator.onLine) return false;
  try {
    const registration = await navigator.serviceWorker.register('/internal/mc33-offline.js', {
      scope: '/internal/demo',
    });
    const worker = registration.active ?? registration.waiting ?? registration.installing;
    if (!worker) return false;
    if (worker.state !== 'activated') {
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error('WORKER_TIMEOUT')), 10000);
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') {
            window.clearTimeout(timeout);
            resolve();
          }
          if (worker.state === 'redundant') {
            window.clearTimeout(timeout);
            reject(new Error('WORKER_FAILED'));
          }
        });
      });
    }
    const resources = performance.getEntriesByType('resource').map((entry) => entry.name);
    return await new Promise<boolean>((resolve) => {
      const channel = new MessageChannel();
      const timeout = window.setTimeout(() => resolve(false), 15000);
      channel.port1.onmessage = (event) => {
        window.clearTimeout(timeout);
        channel.port1.close();
        resolve(event.data?.ready === true);
      };
      worker.postMessage({ type: 'MC33_CACHE_DEMO', resources }, [channel.port2]);
    });
  } catch {
    return false;
  }
}
