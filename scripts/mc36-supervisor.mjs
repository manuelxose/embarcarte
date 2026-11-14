// Owns one local synthetic demo process and one disposable browser context.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { dirname, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createMc35Mc32Safety } from './mc35-mc32-safety.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const credentials = Object.fromEntries(
  ['admin', 'installer', 'integrator', 'distributor', 'coordinator', 'owner'].map((actor) => [
    actor,
    `test-only-${actor}-credential`,
  ]),
);

export async function createDemoSupervisor({ headless = false } = {}) {
  const marine = resolve(process.env.MC32_OPEN_MARINE_PATH ?? resolve(root, '../open-marine-mc32'));
  const pin = JSON.parse(await readFile(resolve(root, 'scripts/mc32-contract-pin.json'), 'utf8'));
  await createMc35Mc32Safety({ marine, contractHash: pin.sha256, state: () => null });
  const browser = await chromium.launch({ headless });
  let child;
  let context;
  let active = false;
  let closed = false;

  async function stopInstance() {
    if (context) {
      await context.close();
      context = undefined;
    }
    if (child && child.exitCode === null && child.signalCode === null) {
      const exited = once(child, 'exit');
      child.kill();
      await exited;
    }
    child = undefined;
  }

  async function reset() {
    if (active || closed) throw new Error('RESET_UNAVAILABLE');
    active = true;
    try {
      await stopInstance();
      await createMc35Mc32Safety({ marine, contractHash: pin.sha256, state: () => null });
      const probe = createServer();
      await new Promise((done, fail) => probe.once('error', fail).listen(0, '127.0.0.1', done));
      const port = probe.address().port;
      await new Promise((done, fail) => probe.close((error) => (error ? fail(error) : done())));
      const origin = `http://127.0.0.1:${port}`;
      child = spawn(process.execPath, ['dist/marea-landing-preview/server/server.mjs'], {
        cwd: root,
        env: {
          ...process.env,
          MC32_OPEN_MARINE_PATH: marine,
          MAREA_LANDING_PREVIEW_PORT: String(port),
          MAREA_MC35_DEMO_CREDENTIALS: JSON.stringify(credentials),
        },
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      await new Promise((done, fail) => {
        let output = '';
        const timer = setTimeout(() => finish(new Error('DEMO_START_TIMEOUT')), 30000);
        const finish = (error) => {
          clearTimeout(timer);
          child.stdout.removeListener('data', onData);
          child.removeListener('exit', onExit);
          child.removeListener('error', onError);
          error ? fail(error) : done();
        };
        const onData = (chunk) => {
          output += chunk.toString();
          if (output.includes(`http://127.0.0.1:${port}/marea`)) finish();
        };
        let errors = '';
        child.stderr.on('data', (chunk) => {
          errors = (errors + chunk.toString()).slice(-4000);
        });
        const onExit = () => finish(new Error(`DEMO_SERVER_EXITED: ${errors}`));
        const onError = (error) => finish(error);
        child.stdout.on('data', onData);
        child.once('exit', onExit);
        child.once('error', onError);
      });
      child.stdout.resume();
      context = await browser.newContext();
      const page = await context.newPage();
      const response = await page.goto(`${origin}/internal/demo`);
      if (!response?.ok()) throw new Error('DEMO_PAGE_UNAVAILABLE');
      await page
        .locator('main[data-session-ready="true"]')
        .waitFor({ state: 'visible', timeout: 30000 });
      return { origin, page };
    } catch (error) {
      await stopInstance();
      throw error;
    } finally {
      active = false;
    }
  }

  async function close() {
    if (active) throw new Error('RESET_IN_PROGRESS');
    if (closed) return;
    closed = true;
    try {
      await stopInstance();
    } finally {
      await browser.close();
    }
  }
  return { reset, close };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const supervisor = await createDemoSupervisor();
  try {
    await supervisor.reset();
    console.log('Demo sintética lista. Escribe r y pulsa Intro para reiniciar; q para salir.');
    console.log('Credencial de administrador: test-only-admin-credential');
    const input = createInterface({ input: process.stdin, terminal: false });
    process.once('SIGINT', () => input.close());
    for await (const line of input) {
      if (line.trim().toLowerCase() === 'q') break;
      if (line.trim().toLowerCase() === 'r') {
        await supervisor.reset();
        console.log('Demo reiniciada. Escribe r para repetir o q para salir.');
      }
    }
  } finally {
    await supervisor.close();
  }
}
