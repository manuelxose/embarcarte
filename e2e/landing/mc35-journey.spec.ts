import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(async ({ page }, testInfo) => {
  await page.goto('/internal/demo');
  await expect(page.locator('[data-session-ready="true"]')).toBeVisible();
  if (
    /offline interval|named PILOT scenarios|GNSS loss locks|PILOT supervises|PILOT fault changes|nine-family journey|MC34 .*PILOT|manual .*connection permits recovery|controls are accessible|navigation and key controls/.test(
      testInfo.title,
    )
  ) {
    await page.locator('[data-module="fleet"]').click();
    await page.locator('#mc35-credential').fill('test-only-admin-credential');
    await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
    await expect(page.locator('#mc35-org')).toBeVisible();
  }
});

test('switching an active preview to an owner profile stops it before removing authority', async ({
  request,
}) => {
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  let session = snapshot.position.session;
  const vessel = snapshot.position.vessel;
  const login = await (
    await request.post('/__preview/mc35', {
      headers,
      data: { action: 'start', session, credential: 'test-only-admin-credential' },
    })
  ).json();
  expect(login.token).toBeTruthy();
  const pilot = (action: string, payload: unknown) =>
    request.post('/__preview/mc35-pilot', { headers, data: { action, session, vessel, payload } });
  expect((await pilot('simulation', { supervisor: true, fault: '' })).ok()).toBe(true);
  for (const type of ['prepare', 'arm'])
    expect(
      (await (await pilot('command', { id: type, type, issuedAt: Date.now() })).json()).accepted,
    ).toBe(true);
  const logout = await (
    await request.post('/__preview/mc35', {
      headers,
      data: { action: 'logout', token: login.token, orgId: 'SIM-ORG-A' },
    })
  ).json();
  expect(logout.loggedOut).toBe(true);
  session = logout.snapshot.position.session;
  expect(
    (
      await request.post('/__preview/mc35', {
        headers,
        data: {
          action: 'start',
          session,
          actor: 'owner',
          credential: 'test-only-owner-credential',
        },
      })
    ).ok(),
  ).toBe(true);
  expect((await (await pilot('read', {})).json()).mode).toBe('STOPPED');
  expect(
    (
      await pilot('command', { id: 'forbidden', type: 'target', target: 90, issuedAt: Date.now() })
    ).status(),
  ).toBe(403);
  const fresh = await (await request.get('/__preview/mc33-snapshot')).json();
  const adminSession = fresh.position.session;
  expect(
    (
      await request.post('/__preview/mc35', {
        headers,
        data: { action: 'start', session: adminSession, credential: 'test-only-admin-credential' },
      })
    ).ok(),
  ).toBe(true);
  const admin = (action: string, payload: unknown) =>
    request.post('/__preview/mc35-pilot', {
      headers,
      data: { action, session: adminSession, vessel, payload },
    });
  await admin('simulation', { supervisor: true, fault: '' });
  expect(
    (
      await (
        await admin('command', { id: 'recover', type: 'recover', issuedAt: Date.now() })
      ).json()
    ).accepted,
  ).toBe(true);
});

test('a real offline interval trips the PILOT watchdog and requires explicit recovery', async ({
  page,
  context,
}) => {
  await page.locator('[data-module="pilot"]').click();
  const pilot = page.locator('mc35-pilot');
  await expect(pilot).toContainText('DISARMED');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await pilot.getByRole('button', { name: 'Preparar' }).click();
  await expect(pilot).toContainText('READY');
  await pilot.getByRole('button', { name: 'Activar simulación' }).click();
  await expect(pilot).toContainText('SUPERVISED_ACTIVE');
  try {
    await context.setOffline(true);
    await page.waitForTimeout(8000);
  } finally {
    await context.setOffline(false);
  }
  await expect(pilot).toContainText('FAULT_LOCKED', { timeout: 12000 });
  await expect(pilot).not.toContainText('SUPERVISED_ACTIVE');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await pilot.getByRole('button', { name: 'Recuperar' }).click();
  await expect(pilot).toContainText('DISARMED');
});

test('all named PILOT scenarios run through the interface and recover', async ({ page }) => {
  await page.locator('[data-module="pilot"]').click();
  const pilot = page.locator('mc35-pilot');
  await expect(pilot).toContainText('DISARMED');
  await pilot.getByLabel('Supervisión simulada presente').check();
  const scenarios: [string, string][] = [
    ['PILOT_NORMAL', 'SUPERVISED_ACTIVE'],
    ['PILOT_GNSS_LOSS', 'FAULT_LOCKED'],
    ['PILOT_STALE_HEADING', 'FAULT_LOCKED'],
    ['PILOT_SENSOR_DISCONNECTED', 'FAULT_LOCKED'],
    ['PILOT_HUB_DISCONNECTED', 'FAULT_LOCKED'],
    ['PILOT_COMMUNICATION_LOSS', 'FAULT_LOCKED'],
    ['PILOT_COMMAND_EXPIRED', 'SUPERVISED_ACTIVE'],
    ['PILOT_COMMAND_REPLAY', 'SUPERVISED_ACTIVE'],
    ['PILOT_UNAUTHORIZED_COMMAND', 'SUPERVISED_ACTIVE'],
    ['PILOT_WATCHDOG_TIMEOUT', 'FAULT_LOCKED'],
    ['PILOT_MANUAL_OVERRIDE', 'STOPPED'],
    ['PILOT_SOFTWARE_STOP', 'STOPPED'],
    ['PILOT_INVALID_RECOVERY', 'FAULT_LOCKED'],
    ['PILOT_RECOVERY', 'DISARMED'],
    ['PILOT_UNSUPPORTED_ACTUATION', 'SUPERVISED_ACTIVE'],
  ];
  for (const [scenario, expected] of scenarios) {
    await pilot.getByRole('button', { name: 'Preparar' }).click();
    await expect(pilot.locator('p').nth(1)).toContainText('READY');
    await pilot.getByRole('button', { name: 'Activar simulación' }).click();
    await expect(pilot.locator('p').nth(1)).toContainText('SUPERVISED_ACTIVE');
    await pilot.getByLabel('Escenario determinista').selectOption(scenario);
    const response = page.waitForResponse(
      (r) =>
        r.url().endsWith('/__preview/mc35-pilot') &&
        r.request().postDataJSON()?.action === 'scenario',
    );
    await pilot.getByRole('button', { name: 'Ejecutar escenario' }).click();
    const result = await (await response).json();
    expect(result.state.mode, scenario).toBe(expected);
    if (
      [
        'PILOT_COMMAND_EXPIRED',
        'PILOT_COMMAND_REPLAY',
        'PILOT_UNAUTHORIZED_COMMAND',
        'PILOT_INVALID_RECOVERY',
        'PILOT_UNSUPPORTED_ACTUATION',
      ].includes(scenario)
    )
      expect(result.result.accepted, scenario).toBe(false);
    await expect(pilot.locator('p').nth(1)).toContainText(expected);
    if (expected === 'SUPERVISED_ACTIVE')
      await pilot.getByRole('button', { name: 'Desactivar' }).click();
    else if (expected !== 'DISARMED')
      await pilot.getByRole('button', { name: 'Recuperar' }).click();
    await expect(pilot.locator('p').nth(1)).toContainText('DISARMED');
  }
});

test('only one session controls a simulated vessel at a time', async ({ request }) => {
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const first = (await (await request.get('/__preview/mc33-snapshot')).json()).position.session;
  const second = (await (await request.get('/__preview/mc33-snapshot')).json()).position.session;
  const vessel = 'DEMO-VESSEL-01';
  for (const session of [first, second])
    expect(
      (
        await request.post('/__preview/mc35', {
          headers,
          data: { action: 'start', session, credential: 'test-only-admin-credential' },
        })
      ).ok(),
    ).toBe(true);
  const post = (session: string, action: string, payload: unknown) =>
    request.post('/__preview/mc35-pilot', { headers, data: { session, vessel, action, payload } });
  await post(first, 'simulation', { supervisor: true, fault: '' });
  for (const type of ['prepare', 'arm'])
    expect(
      (await (await post(first, 'command', { id: type, type, issuedAt: Date.now() })).json())
        .accepted,
    ).toBe(true);
  expect((await post(second, 'simulation', { supervisor: true, fault: '' })).status()).toBe(409);
  expect((await (await post(second, 'read', {})).json()).mode).toBe('DISARMED');
  expect(
    (
      await (
        await post(first, 'command', { id: 'stop', type: 'stop', issuedAt: Date.now() })
      ).json()
    ).accepted,
  ).toBe(true);
  expect(
    (
      await (
        await post(first, 'command', { id: 'recover', type: 'recover', issuedAt: Date.now() })
      ).json()
    ).accepted,
  ).toBe(true);
  expect((await post(second, 'simulation', { supervisor: true, fault: '' })).ok()).toBe(true);
  expect(
    (
      await (
        await post(second, 'command', { id: 'prepare', type: 'prepare', issuedAt: Date.now() })
      ).json()
    ).accepted,
  ).toBe(true);
  expect(
    (
      await (
        await post(second, 'command', { id: 'disarm', type: 'disarm', issuedAt: Date.now() })
      ).json()
    ).accepted,
  ).toBe(true);
});

test('alert history and acknowledgement cannot cross organizations', async ({ request }) => {
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const session = snapshot.position.session,
    vessel = snapshot.position.vessel;
  const post = (url: string, data: unknown) => request.post(url, { headers, data });
  const started = await (
    await post('/__preview/mc35', {
      action: 'start',
      session,
      credential: 'test-only-admin-credential',
    })
  ).json();
  await post('/__preview/mc35-pilot', {
    action: 'simulation',
    session,
    vessel,
    payload: { supervisor: true, fault: '' },
  });
  for (const type of ['prepare', 'arm', 'stop'])
    expect(
      (
        await (
          await post('/__preview/mc35-pilot', {
            action: 'command',
            session,
            vessel,
            payload: { id: type, type, issuedAt: Date.now() },
          })
        ).json()
      ).accepted,
    ).toBe(true);
  const a = await (
    await post('/__preview/mc35-alerts', { action: 'read', session, vessel })
  ).json();
  const alertId = a.alerts.at(-1).id;
  const switched = await (
    await post('/__preview/mc35', {
      action: 'switch',
      token: started.token,
      orgId: 'SIM-ORG-A',
      target: 'SIM-ORG-B',
    })
  ).json();
  const selected = await (
    await post('/__preview/mc35', {
      action: 'select-vessel',
      token: switched.token,
      orgId: 'SIM-ORG-B',
      vesselId: 'DEMO-VESSEL-03',
    })
  ).json();
  const other = selected.snapshot.position.session;
  expect(
    (await post('/__preview/mc35-alerts', { action: 'read', session: other, vessel })).status(),
  ).toBe(403);
  expect(
    (
      await post('/__preview/mc35-alerts', {
        action: 'ack',
        session: other,
        vessel: 'DEMO-VESSEL-03',
        id: alertId,
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await (
        await post('/__preview/mc35-alerts', {
          action: 'read',
          session: other,
          vessel: 'DEMO-VESSEL-03',
        })
      ).json()
    ).alerts,
  ).toHaveLength(0);
  const back = await (
    await post('/__preview/mc35', {
      action: 'switch',
      token: switched.token,
      orgId: 'SIM-ORG-B',
      target: 'SIM-ORG-A',
    })
  ).json();
  const returned = await (
    await post('/__preview/mc35', {
      action: 'select-vessel',
      token: back.token,
      orgId: 'SIM-ORG-A',
      vesselId: vessel,
    })
  ).json();
  const resumed = returned.snapshot.position.session;
  expect(
    (
      await (
        await post('/__preview/mc35-alerts', { action: 'read', session: resumed, vessel })
      ).json()
    ).alerts.some((alert: { id: string }) => alert.id === alertId),
  ).toBe(true);
  await post('/__preview/mc35-pilot', {
    action: 'simulation',
    session: resumed,
    vessel,
    payload: { supervisor: true, fault: '' },
  });
  expect(
    (
      await (
        await post('/__preview/mc35-pilot', {
          action: 'command',
          session: resumed,
          vessel,
          payload: { id: 'recover', type: 'recover', issuedAt: Date.now() },
        })
      ).json()
    ).accepted,
  ).toBe(true);
});

test('changing vessel stops an active simulation and restores its lock on return', async ({
  request,
}) => {
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const session = snapshot.position.session,
    vessel = snapshot.position.vessel;
  const post = async (url: string, data: unknown) => {
    const response = await request.post(url, { headers, data });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  const { token } = await post('/__preview/mc35', {
    action: 'start',
    session,
    credential: 'test-only-admin-credential',
  });
  await post('/__preview/mc35-pilot', {
    action: 'simulation',
    session,
    vessel,
    payload: { supervisor: true, fault: '' },
  });
  for (const type of ['prepare', 'arm'])
    expect(
      (
        await post('/__preview/mc35-pilot', {
          action: 'command',
          session,
          vessel,
          payload: { id: type, type, issuedAt: Date.now() },
        })
      ).accepted,
    ).toBe(true);
  await post('/__preview/mc35', {
    action: 'select-vessel',
    token,
    orgId: 'SIM-ORG-A',
    vesselId: 'DEMO-VESSEL-02',
  });
  const returned = await post('/__preview/mc35', {
    action: 'select-vessel',
    token,
    orgId: 'SIM-ORG-A',
    vesselId: vessel,
  });
  const resumed = returned.snapshot.position.session;
  expect(
    (await post('/__preview/mc35-pilot', { action: 'read', session: resumed, vessel })).mode,
  ).toBe('STOPPED');
  expect(
    (
      await post('/__preview/mc35-pilot', {
        action: 'command',
        session: resumed,
        vessel,
        payload: { id: 'blocked', type: 'target', target: 90, issuedAt: Date.now() },
      })
    ).accepted,
  ).toBe(false);
  await post('/__preview/mc35-pilot', {
    action: 'simulation',
    session: resumed,
    vessel,
    payload: { supervisor: true, fault: '' },
  });
  expect(
    (
      await post('/__preview/mc35-pilot', {
        action: 'command',
        session: resumed,
        vessel,
        payload: { id: 'recover', type: 'recover', issuedAt: Date.now() },
      })
    ).accepted,
  ).toBe(true);
});

test('viewer cannot acknowledge a protected PILOT alert', async ({ request }) => {
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  let session = snapshot.position.session;
  const vessel = snapshot.position.vessel;
  const headers = { Origin: 'http://127.0.0.1:4319' };
  const login = await (
    await request.post('/__preview/mc35', {
      headers,
      data: { action: 'start', session, credential: 'test-only-admin-credential' },
    })
  ).json();
  expect(login.token).toBeTruthy();
  const pilot = (action: string, payload: unknown) =>
    request.post('/__preview/mc35-pilot', { headers, data: { action, session, vessel, payload } });
  await pilot('simulation', { supervisor: true, fault: '' });
  for (const type of ['prepare', 'arm', 'stop']) {
    const response = await pilot('command', { id: type, type, issuedAt: Date.now() });
    expect((await response.json()).accepted).toBe(true);
  }
  const read = () =>
    request.post('/__preview/mc35-alerts', { headers, data: { action: 'read', session, vessel } });
  const alert = (await (await read()).json()).alerts[0];
  expect(alert.acknowledged).toBe(false);
  const logout = await (
    await request.post('/__preview/mc35', {
      headers,
      data: { action: 'logout', token: login.token, orgId: 'SIM-ORG-A' },
    })
  ).json();
  session = logout.snapshot.position.session;
  const start = await request.post('/__preview/mc35', {
    headers,
    data: { action: 'start', session, actor: 'owner', credential: 'test-only-owner-credential' },
  });
  expect(start.ok()).toBe(true);
  const denied = await request.post('/__preview/mc35-alerts', {
    headers,
    data: { action: 'ack', session, vessel, id: alert.id },
  });
  expect(denied.status()).toBe(403);
  expect((await (await read()).json()).alerts[0].acknowledged).toBe(false);
  const fresh = await (await request.get('/__preview/mc33-snapshot')).json();
  const adminSession = fresh.position.session;
  expect(
    (
      await request.post('/__preview/mc35', {
        headers,
        data: { action: 'start', session: adminSession, credential: 'test-only-admin-credential' },
      })
    ).ok(),
  ).toBe(true);
  const adminPilot = (action: string, payload: unknown) =>
    request.post('/__preview/mc35-pilot', {
      headers,
      data: { action, session: adminSession, vessel, payload },
    });
  await adminPilot('simulation', { supervisor: true, fault: '' });
  expect(
    (
      await (
        await adminPilot('command', { id: 'cleanup', type: 'recover', issuedAt: Date.now() })
      ).json()
    ).accepted,
  ).toBe(true);
});

test('concurrent recovery is accepted only once through the MC32 safety boundary', async ({
  request,
}) => {
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const session = snapshot.position.session;
  const vessel = snapshot.position.vessel;
  expect(
    (
      await request.post('/__preview/mc35', {
        headers: { Origin: 'http://127.0.0.1:4319' },
        data: { action: 'start', session, credential: 'test-only-admin-credential' },
      })
    ).ok(),
  ).toBe(true);
  const post = async (action: string, payload: unknown) => {
    const response = await request.post('/__preview/mc35-pilot', {
      headers: { Origin: 'http://127.0.0.1:4319' },
      data: { action, session, vessel, payload },
    });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  await post('simulation', { supervisor: true, fault: '' });
  const command = (id: string, type: string) => ({ id, type, issuedAt: Date.now() });
  expect((await post('command', command('prepare', 'prepare'))).accepted).toBe(true);
  expect((await post('command', command('arm', 'arm'))).accepted).toBe(true);
  expect((await post('command', command('stop', 'stop'))).safetyContract).toBe(
    'MC32_SIMULATED_STOP',
  );
  const recover = command('same-recovery', 'recover');
  const results = await Promise.all([post('command', recover), post('command', recover)]);
  expect(results.filter((result) => result.accepted)).toHaveLength(1);
  expect(results.filter((result) => result.safetyContract === 'MC32_SIMULATED_RESET')).toHaveLength(
    1,
  );
  expect((await post('read', {})).mode).toBe('DISARMED');
});

test('fictional owner can request assessment but cannot steer or access billing', async ({
  page,
}) => {
  await page.locator('[data-module="professional"]').click();
  const workspace = page.locator('mc35-workspace');
  await workspace.getByLabel('Perfil ficticio').selectOption('owner');
  await workspace
    .locator('#mc35-credential')
    .fill(`test-only-${await workspace.locator('#mc35-actor').inputValue()}-credential`);
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(workspace).toContainText('Canal profesional');
  await workspace.getByLabel('Necesidades de la embarcación').fill('Solicitud sintética');
  await workspace.getByRole('button', { name: 'Crear solicitud simulada' }).click();
  await expect(workspace).toContainText('INTAKE');
  await page.locator('[data-module="fleet"]').click();
  await expect(workspace).not.toContainText('Suscripción y facturación simuladas');
  await page.locator('[data-module="pilot"]').click();
  await expect(page.locator('mc35-pilot')).toContainText('PILOT_UNAVAILABLE');
});

test('coordinator assigns an owner request only to the selected fictional professional', async ({
  page,
  context,
}) => {
  await page.locator('[data-module="professional"]').click();
  const owner = page.locator('mc35-workspace');
  await owner.getByLabel('Perfil ficticio').selectOption('owner');
  await owner.locator('#mc35-credential').fill('test-only-owner-credential');
  await owner.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await owner.getByLabel('Necesidades de la embarcación').fill('Instalación sintética');
  await owner.getByRole('button', { name: 'Crear solicitud simulada' }).click();
  await expect(owner.locator('h3').filter({ hasText: 'INTAKE' })).toBeVisible();
  const id = (await owner.locator('h3').filter({ hasText: 'INTAKE' }).innerText()).match(
    /LEAD-\d+/,
  )![0];
  await owner.getByRole('button', { name: 'Evaluar compatibilidad' }).click();
  await expect(owner).toContainText('INSUFFICIENT_INFORMATION');
  await owner.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(owner.locator('h3').filter({ hasText: 'ASSESSMENT_REQUESTED' })).toBeVisible();
  const coordinatorPage = await context.newPage();
  await coordinatorPage.goto('/internal/demo');
  await expect(coordinatorPage.locator('[data-session-ready="true"]')).toBeVisible();
  await coordinatorPage.locator('[data-module="professional"]').click();
  const coordinator = coordinatorPage.locator('mc35-workspace');
  await coordinator.getByLabel('Perfil ficticio').selectOption('coordinator');
  await coordinator.locator('#mc35-credential').fill('test-only-coordinator-credential');
  await coordinator.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await coordinator.getByRole('button', { name: new RegExp(id) }).click();
  await coordinator.getByRole('button', { name: 'Asignar profesional' }).click();
  await expect(coordinator).toContainText('Asignado: SIM-INSTALLER');
  const installerPage = await context.newPage();
  await installerPage.goto('/internal/demo');
  await expect(installerPage.locator('[data-session-ready="true"]')).toBeVisible();
  await installerPage.locator('[data-module="professional"]').click();
  const installer = installerPage.locator('mc35-workspace');
  await installer.getByLabel('Perfil ficticio').selectOption('installer');
  await installer.locator('#mc35-credential').fill('test-only-installer-credential');
  await installer.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await installer.getByRole('button', { name: new RegExp(id) }).click();
  await installer.getByLabel('Estado solicitado').selectOption('DRAFT');
  await installer.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(installer.locator('h3').filter({ hasText: 'DRAFT' })).toBeVisible();
});

test('MC33 GNSS loss locks PILOT until synchronized recovery', async ({ page }) => {
  await page.locator('[data-module="pilot"]').click();
  const pilot = page.locator('mc35-pilot');
  await expect(pilot).toContainText('DISARMED');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await pilot.getByRole('button', { name: 'Preparar' }).click();
  await expect(pilot).toContainText('READY');
  await pilot.getByRole('button', { name: 'Activar simulación' }).click();
  await expect(pilot).toContainText('SUPERVISED_ACTIVE');
  const loss = page.waitForResponse(
    (response) =>
      response.url().includes('/__preview/mc35-navigation') &&
      response.request().method() === 'POST',
  );
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  expect((await loss).ok()).toBe(true);
  await expect(page.locator('main')).toContainText(
    'Navegación sincronizada con servidor simulado.',
  );
  await expect(pilot).toContainText('FAULT_LOCKED');
  await pilot.getByRole('button', { name: 'Recuperar' }).click();
  await expect(pilot).toContainText('Comando rechazado');
  const restored = page.waitForResponse(
    (response) =>
      response.url().includes('/__preview/mc35-navigation') &&
      response.request().method() === 'POST',
  );
  await page.locator('[data-scenario]').selectOption('GNSS_RECOVERY');
  expect((await restored).ok()).toBe(true);
  await expect(page.locator('main')).toContainText(
    'Navegación sincronizada con servidor simulado.',
  );
  await pilot.getByRole('button', { name: 'Recuperar' }).click();
  await expect(pilot).toContainText('DISARMED');
});

for (const [fault, recovery] of [
  ['SENSOR_DISCONNECTED', 'SENSOR_RECOVERY'],
  ['HUB_DISCONNECTED', 'HUB_RECOVERY'],
] as const) {
  test(`MC34 ${fault} inhibits PILOT until ${recovery}`, async ({ page }) => {
    await page.locator('[data-module="pilot"]').click();
    const pilot = page.locator('mc35-pilot');
    await expect(pilot).toContainText('DISARMED');
    await pilot.getByLabel('Supervisión simulada presente').check();
    await pilot.getByRole('button', { name: 'Preparar' }).click();
    await expect(pilot).toContainText('READY');
    await pilot.getByRole('button', { name: 'Activar simulación' }).click();
    await expect(pilot).toContainText('SUPERVISED_ACTIVE');
    await page.locator('[data-module="hub"]').click();
    const hub = page.locator('mc34-demo');
    await hub.getByLabel('Escenario de instrumentos').selectOption(fault);
    await expect(hub).toContainText('Escenario sincronizado con servidor simulado.');
    await page.locator('[data-module="pilot"]').click();
    await expect(pilot).toContainText('FAULT_LOCKED');
    await pilot.getByRole('button', { name: 'Recuperar' }).click();
    await expect(pilot).toContainText('Comando rechazado');
    await expect(pilot).toContainText('FAULT_LOCKED');
    await page.locator('[data-module="hub"]').click();
    await hub.getByLabel('Escenario de instrumentos').selectOption(recovery);
    await expect(hub).toContainText('Escenario sincronizado con servidor simulado.');
    await page.locator('[data-module="pilot"]').click();
    await expect(pilot).toContainText('FAULT_LOCKED');
    await pilot.getByLabel('Supervisión simulada presente').check();
    await pilot.getByRole('button', { name: 'Recuperar' }).click();
    await expect(pilot).toContainText('DISARMED');
  });
}

for (const [module, disconnect, reconnect] of [
  ['hub', 'Desconectar HUB', 'Conectar HUB'],
  ['sense', 'Cambiar conexión del sensor', 'Cambiar conexión del sensor'],
] as const) {
  test(`manual ${module} disconnection inhibits PILOT and reconnection permits recovery`, async ({
    page,
  }) => {
    await page.locator('[data-module="pilot"]').click();
    const pilot = page.locator('mc35-pilot');
    await expect(pilot).toContainText('DISARMED');
    await pilot.getByLabel('Supervisión simulada presente').check();
    await pilot.getByRole('button', { name: 'Preparar' }).click();
    await expect(pilot).toContainText('READY');
    await pilot.getByRole('button', { name: 'Activar simulación' }).click();
    await expect(pilot).toContainText('SUPERVISED_ACTIVE');
    await page.locator(`[data-module="${module}"]`).click();
    const instrument = page.locator('mc34-demo');
    await instrument.getByRole('button', { name: disconnect }).click();
    await expect(instrument).toContainText('Control sincronizado con servidor simulado.');
    await expect(instrument.locator('[data-state]').first()).toHaveAttribute(
      'data-state',
      'disconnected',
    );
    await page.locator('[data-module="pilot"]').click();
    await expect(pilot).toContainText('FAULT_LOCKED');
    await pilot.getByRole('button', { name: 'Recuperar' }).click();
    await expect(pilot).toContainText('Comando rechazado');
    await page.locator(`[data-module="${module}"]`).click();
    await instrument.getByRole('button', { name: reconnect }).click();
    await expect(instrument.locator('[data-state]').first()).not.toHaveAttribute(
      'data-state',
      'disconnected',
    );
    await page.locator('[data-module="sense"]').click();
    await instrument.getByLabel('Velocidad simulada (m/s)').fill('3');
    await instrument.getByRole('button', { name: 'Enviar medición' }).click();
    await expect(instrument.locator('[data-state]').first()).toHaveAttribute(
      'data-state',
      'normal',
    );
    await page.locator('[data-module="pilot"]').click();
    await expect(pilot).toContainText('FAULT_LOCKED');
    await pilot.getByLabel('Supervisión simulada presente').check();
    await pilot.getByRole('button', { name: 'Recuperar' }).click();
    await expect(pilot).toContainText('DISARMED');
  });
}

test('PILOT supervises a simulated heading, inhibits commands on stop and recovers', async ({
  page,
}) => {
  await page.locator('[data-module="pilot"]').click();
  const pilot = page.locator('mc35-pilot');
  await expect(pilot).toContainText('DISARMED');
  await pilot.getByRole('button', { name: 'Preparar' }).click();
  await expect(pilot).toContainText('Comando rechazado');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await expect(pilot.getByRole('button', { name: 'Preparar' })).toBeEnabled();
  await pilot.getByRole('button', { name: 'Preparar' }).click();
  await expect(pilot).toContainText('READY');
  await pilot.getByRole('button', { name: 'Activar simulación' }).click();
  await expect(pilot).toContainText('SUPERVISED_ACTIVE');
  await pilot.getByLabel('Rumbo objetivo').fill('180');
  await pilot.getByRole('button', { name: 'Fijar objetivo' }).click();
  await expect(pilot).toContainText('Objetivo: 180');
  await pilot.getByRole('button', { name: 'Avanzar simulación' }).click();
  const stopResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith('/__preview/mc35-pilot') &&
      response.request().postDataJSON()?.payload?.type === 'stop',
  );
  await pilot.getByRole('button', { name: 'Parada de software' }).click();
  expect((await (await stopResponse).json()).safetyContract).toBe('MC32_SIMULATED_STOP');
  await expect(pilot).toContainText('STOPPED');
  await pilot.getByRole('button', { name: 'Fijar objetivo' }).click();
  await expect(pilot).toContainText('Comando rechazado');
  const resetResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith('/__preview/mc35-pilot') &&
      response.request().postDataJSON()?.payload?.type === 'recover',
  );
  await pilot.getByRole('button', { name: 'Recuperar' }).click();
  expect((await (await resetResponse).json()).safetyContract).toBe('MC32_SIMULATED_RESET');
  await expect(pilot).toContainText('DISARMED');
});

test('FLEET switches organizations and applies simulated billing events', async ({ page }) => {
  await page.locator('[data-module="fleet"]').click();
  const workspace = page.locator('mc35-workspace');
  await workspace.locator('#mc35-credential').fill('test-only-admin-credential');
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(workspace).toContainText('DEMO-VESSEL-01');
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-02' }).click();
  await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-02');
  await workspace.getByRole('button', { name: 'Simular fallo de pago' }).click();
  await expect(workspace).toContainText('Estado de suscripción: Pago fallido');
  await expect(workspace).toContainText('Derecho: Inactivo');
  await workspace.getByRole('button', { name: 'Simular pago correcto' }).click();
  await expect(workspace).toContainText('Pago simulado confirmado');
  await workspace.getByLabel('Organización simulada').selectOption('SIM-ORG-B');
  await expect(workspace).toContainText('DEMO-VESSEL-03');
  await expect(workspace).not.toContainText('DEMO-VESSEL-01');
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-03' }).click();
  await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-03');
});

test('a PILOT fault changes the shared vessel status in FLEET', async ({ page }) => {
  await page.locator('[data-module="pilot"]').click();
  const pilot = page.locator('mc35-pilot');
  await expect(pilot).toContainText('DISARMED');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await pilot.getByRole('button', { name: 'Preparar' }).click();
  await expect(pilot).toContainText('READY');
  await pilot.getByRole('button', { name: 'Activar simulación' }).click();
  await expect(pilot).toContainText('SUPERVISED_ACTIVE');
  await pilot.getByLabel('Escenario determinista').selectOption('PILOT_GNSS_LOSS');
  await pilot.getByRole('button', { name: 'Ejecutar escenario' }).click();
  await expect(pilot).toContainText('FAULT_LOCKED');
  await page.locator('[data-module="watch"]').click();
  await expect(page.getByTestId('watch-pilot-status')).toContainText('FAULT_LOCKED');
  await expect(page.getByTestId('watch-pilot-alert').last()).toContainText('pendiente');
  await page
    .getByRole('button', { name: /Reconocer alerta PILOT/ })
    .last()
    .click();
  await expect(page.getByTestId('watch-pilot-alert').last()).toContainText('reconocida');
  await page.locator('[data-module="fleet"]').click();
  const workspace = page.locator('mc35-workspace');
  await expect(workspace.getByRole('row').filter({ hasText: 'DEMO-VESSEL-01' })).toContainText(
    'Degradado',
  );
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-01' }).click();
  await expect(workspace).toContainText('PILOT-ALERT-');
  await expect(workspace).toContainText('reconocida');
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-02' }).click();
  await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-02');
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-01' }).click();
  await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-01');
  await expect(workspace).toContainText('PILOT-ALERT-');
  await page.locator('[data-module="pilot"]').click();
  await expect(page.locator('mc35-pilot')).toContainText('FAULT_LOCKED');
  await page.locator('mc35-pilot').getByLabel('Supervisión simulada presente').check();
  await page.locator('mc35-pilot').getByRole('button', { name: 'Recuperar' }).click();
  await expect(page.locator('mc35-pilot')).toContainText('DISARMED');
  await page.locator('[data-module="watch"]').click();
  await expect(page.getByTestId('watch-pilot-alert').last()).toContainText('recuperada');
});

async function integratedJourney(page: Page) {
  await page.locator('[data-module="fleet"]').click();
  const workspace = page.locator('mc35-workspace');
  await expect(workspace).toContainText('SIM-DEMO');
  await workspace.getByLabel('Organización simulada').selectOption('SIM-ORG-B');
  await expect(workspace).toContainText('DEMO-VESSEL-03');
  await workspace.getByLabel('Organización simulada').selectOption('SIM-ORG-A');
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-01' }).click();
  await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-01');
  const billingRequest = page.waitForRequest(
    (request) =>
      request.url().endsWith('/__preview/mc35') &&
      request.method() === 'POST' &&
      request.postDataJSON()?.action === 'billing-event',
  );
  await workspace.getByRole('button', { name: 'Simular pago correcto' }).click();
  const billing = (await billingRequest).postDataJSON();
  await expect(workspace).toContainText('Pago simulado confirmado');
  const headers = { Origin: new URL(page.url()).origin };
  const readBilling = async () =>
    (
      await page.request.post(`${headers.Origin}/__preview/mc35`, {
        headers,
        data: { action: 'billing', token: billing.token, orgId: billing.orgId },
      })
    ).json();
  const beforeReplay = await readBilling();
  expect(beforeReplay.subscription.contractVersion).toBe('mc26-test/1');
  expect(beforeReplay.subscription.contract.grant.scopeId).toBe(billing.orgId);
  expect(beforeReplay.subscription.invoices.length).toBeGreaterThan(0);
  const replay = await page.request.post(`${headers.Origin}/__preview/mc35`, {
    headers,
    data: billing,
  });
  expect((await replay.json()).error).toBe('DUPLICATE_EVENT');
  const conflicting = await page.request.post(`${headers.Origin}/__preview/mc35`, {
    headers,
    data: { ...billing, event: { ...billing.event, type: 'CANCEL' } },
  });
  expect((await conflicting.json()).error).toBe('DUPLICATE_EVENT');
  expect(await readBilling()).toEqual(beforeReplay);
  const foreign = await page.request.post(`${headers.Origin}/__preview/mc35`, {
    headers,
    data: {
      action: 'vessel',
      token: billing.token,
      orgId: billing.orgId,
      vesselId: 'DEMO-VESSEL-03',
    },
  });
  expect(await foreign.json()).toEqual({ error: 'NOT_FOUND_OR_FORBIDDEN' });
  await page.locator('[data-module="nav"]').click();
  const nav = page.locator('mc33-nav');
  await expect(nav).toContainText('Actual · simulación');
  await nav.locator('[name="waypoint-name"]').fill('Ruta demo');
  await nav.locator('[name="waypoint-lat"]').fill('42.25');
  await nav.locator('[name="waypoint-lon"]').fill('-8.71');
  await nav.getByRole('button', { name: 'Añadir a la ruta' }).click();
  await nav.getByRole('button', { name: 'Guardar ruta' }).click();
  await page.locator('[data-module="ais"]').click();
  await page.locator('[data-target-id="SIM-101"]').click();
  await page.locator('[data-module="nav"]').click();
  await expect(nav).toContainText('SIM-101');
  await expect(nav).toContainText('Ruta demo');
  await page.locator('[data-module="weather"]').click();
  await page
    .getByTestId('weather-panel')
    .getByRole('button', { name: 'Periodo siguiente' })
    .click();
  await expect(page.getByTestId('weather-panel')).toContainText('2 / 4');
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  await page.locator('[data-module="nav"]').click();
  await expect(nav).toContainText('Posición no disponible');
  await page.locator('[data-scenario]').selectOption('AIS_STALE');
  await page.locator('[data-module="ais"]').click();
  await expect(page.locator('[data-target-id="SIM-101"]')).toContainText('Dato antiguo');
  await page.locator('[data-scenario]').selectOption('WEATHER_EXPIRED');
  await page.locator('[data-module="weather"]').click();
  await expect(page.getByTestId('weather-panel')).toContainText('Caducada');
  await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
  await expect(page.getByTestId('weather-panel')).toContainText('Simulación actual');
  await page.locator('[data-module="nav"]').click();
  await expect(nav).toContainText('Actual · simulación');
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('6');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="hub"]').click();
  await expect(page.locator('mc34-demo')).toContainText('Aceptadas / rechazadas: 2 / 0');
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('6 m/s');
  await page.locator('[data-module="watch"]').click();
  await expect(page.locator('mc34-demo')).toContainText('Última medición monitorizada: 6 m/s');
  const watchAlert = page.locator('mc34-demo p[data-acknowledged="false"]').first();
  await expect(watchAlert).toBeVisible();
  await page.getByRole('button', { name: 'Reconocer', exact: true }).click();
  await expect(page.locator('mc34-demo p[data-acknowledged="true"]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Simular fallo de entrega' }).click();
  await expect(page.locator('mc34-demo [data-delivery="failed"]')).toBeVisible();
  await page.getByRole('button', { name: 'Desconectar monitor' }).click();
  await expect(page.locator('mc34-demo [data-state="unavailable"]')).toBeVisible();
  await expect(page.locator('mc34-demo p[data-delivery="failed"]')).toBeVisible();
  await page.getByRole('button', { name: 'Conectar monitor' }).click();
  await page.getByRole('button', { name: 'Reintentar entrega local' }).click();
  await expect(page.locator('mc34-demo [data-delivery="delivered"]')).toBeVisible();
  await page.locator('[data-module="hub"]').click();
  await page.getByRole('button', { name: 'Desconectar fuente' }).click();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).not.toContainText('6 m/s');
  await page.locator('[data-module="watch"]').click();
  await expect(page.locator('mc34-demo [data-state="unavailable"]')).toBeVisible();
  await page.locator('[data-module="hub"]').click();
  await page.getByRole('button', { name: 'Conectar fuente' }).click();
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('3');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('3 m/s');
  for (const module of ['nav', 'ais', 'weather', 'hub', 'sense', 'display', 'watch']) {
    const tab = page.locator(`[data-module="${module}"]`);
    await tab.click();
    await expect(tab).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-01');
  }
  await page.locator('[data-module="pilot"]').click();
  const pilot = page.locator('mc35-pilot');
  await expect(pilot).toContainText('DISARMED');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await pilot.getByRole('button', { name: 'Preparar' }).click();
  await expect(pilot).toContainText('READY');
  await pilot.getByRole('button', { name: 'Activar simulación' }).click();
  await expect(pilot).toContainText('SUPERVISED_ACTIVE');
  await pilot.getByLabel('Rumbo objetivo').fill('180');
  await pilot.getByRole('button', { name: 'Fijar objetivo' }).click();
  await expect(pilot).toContainText('Objetivo: 180');
  await pilot.getByLabel('Escenario determinista').selectOption('PILOT_GNSS_LOSS');
  await pilot.getByRole('button', { name: 'Ejecutar escenario' }).click();
  await expect(pilot).toContainText('FAULT_LOCKED');
  await pilot.getByRole('button', { name: 'Fijar objetivo' }).click();
  await expect(pilot).toContainText('Comando rechazado');
  await pilot.getByLabel('Fallo simulado').selectOption('gnss');
  await pilot.getByRole('button', { name: 'Recuperar' }).click();
  await expect(pilot).toContainText('Comando rechazado');
  await expect(pilot).toContainText('FAULT_LOCKED');
  await page.locator('[data-module="watch"]').click();
  await expect(page.getByTestId('watch-pilot-status')).toContainText('FAULT_LOCKED');
  await page.locator('[data-module="fleet"]').click();
  await expect(workspace.getByRole('row').filter({ hasText: 'DEMO-VESSEL-01' })).toContainText(
    'Degradado',
  );
  await page.locator('[data-module="pilot"]').click();
  await expect(pilot).toContainText('FAULT_LOCKED');
  await pilot.getByLabel('Supervisión simulada presente').check();
  await pilot.getByLabel('Fallo simulado').selectOption('gnss');
  await pilot.getByLabel('Fallo simulado').selectOption('');
  await pilot.getByRole('button', { name: 'Recuperar' }).click();
  await expect(pilot).toContainText('DISARMED');
  await page.locator('[data-module="professional"]').click();
  await workspace
    .getByLabel('Necesidades de la embarcación')
    .fill('Solicitud de instalación simulada');
  await workspace.getByRole('button', { name: 'Crear solicitud simulada' }).click();
  await expect(workspace).toContainText('LEAD-');
  await expect(workspace).toContainText('Disponibilidad comercial según MC-25');
  await expect(workspace).toContainText('NOT_ORDERABLE');
  await workspace.getByText('Cuestionario de compatibilidad (contrato MC-24)').click();
  await expect(workspace.getByLabel(/GQ-01/)).toBeVisible();
  await expect(workspace).toContainText('tipo de embarcación es');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(workspace).toContainText('Vessel type and intended use');
  await page.getByRole('button', { name: 'Español' }).click();
  await workspace.getByRole('button', { name: 'Evaluar compatibilidad' }).click();
  await expect(workspace).toContainText('INSUFFICIENT_INFORMATION');
  await workspace.getByLabel('Estado solicitado').selectOption('CONDITIONAL_APPROVAL');
  await workspace.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(workspace).toContainText('Operación rechazada');
  await workspace.getByLabel('Estado solicitado').selectOption('ASSESSMENT_REQUESTED');
  await workspace.getByRole('button', { name: 'Solicitar transición' }).click();
  await workspace.getByLabel('Estado solicitado').selectOption('DRAFT');
  await workspace.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(workspace).toContainText('Workflow: DRAFT');
  await workspace.locator('#mc35-candidate-NAV').selectOption('SKU-CAND-NAV-PRO');
  await workspace.getByRole('button', { name: 'Revisar borrador' }).click();
  await expect(workspace).toContainText('Synthetic draft revised');
  await expect(workspace).toContainText('CONDITIONAL · NOT_ORDERABLE · INSUFFICIENT_INFORMATION');
  const leadId = (await workspace.locator('h3').filter({ hasText: 'LEAD-' }).textContent())?.match(
    /LEAD-\d+/,
  )?.[0];
  expect(leadId).toBeTruthy();
  const leadRequest = async (data: object) =>
    (
      await page.request.post(`${headers.Origin}/__preview/mc35`, {
        headers,
        data: { token: billing.token, orgId: billing.orgId, id: leadId, ...data },
      })
    ).json();
  const leadBeforeForgery = await leadRequest({ action: 'lead-read' });
  expect(leadBeforeForgery.vesselId).toBe('DEMO-VESSEL-01');
  expect(leadBeforeForgery.history.some((entry: string) => entry.startsWith('Audit: '))).toBe(true);
  await expect(workspace.getByRole('heading', { name: /Historial/ })).toBeVisible();
  expect(
    await leadRequest({
      action: 'lead-revise',
      operation: 'forged-readiness',
      lines: [
        {
          family: 'NAV',
          syntheticUnits: 1,
          candidateId: 'SKU-CAND-NAV-PRO',
          orderability: 'ORDERABLE',
        },
      ],
    }),
  ).toBe('INVALID');
  expect(await leadRequest({ action: 'lead-read' })).toEqual(leadBeforeForgery);
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-session-ready', 'true');
  await page.locator('[data-module="professional"]').click();
  await expect(page.locator('[data-module="professional"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await workspace.locator('#mc35-credential').fill('test-only-admin-credential');
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await workspace.getByRole('button', { name: new RegExp(leadId!) }).click();
  await expect(workspace).toContainText('SKU-CAND-NAV-PRO');
  await page.locator('[data-module="fleet"]').click();
  await expect(workspace).toContainText('Pago simulado confirmado');
  await workspace.getByRole('button', { name: 'Inspeccionar DEMO-VESSEL-01' }).click();
  await expect(workspace).toContainText('PILOT-ALERT-');
  await workspace.getByRole('button', { name: 'Cerrar sesión' }).click();
  await workspace.locator('#mc35-actor').selectOption('owner');
  await workspace.locator('#mc35-credential').fill('test-only-owner-credential');
  const ownerLogin = page.waitForResponse(
    (response) =>
      response.url().endsWith('/__preview/mc35') &&
      response.request().postDataJSON()?.action === 'start',
  );
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  const owner = await (await ownerLogin).json();
  expect(owner.token).toBeTruthy();
  await expect(workspace).toContainText('DEMO-VESSEL-01');
  await expect(workspace).not.toContainText('DEMO-VESSEL-02');
  const ownerLead = await page.request.post(`${headers.Origin}/__preview/mc35`, {
    headers,
    data: { action: 'lead-read', token: owner.token, orgId: 'SIM-ORG-A', id: leadId },
  });
  expect(await ownerLead.json()).toEqual({ error: 'NOT_FOUND_OR_FORBIDDEN' });
  await page.locator('[data-module="professional"]').click();
  await expect(workspace).not.toContainText(leadId!);
  await workspace.getByRole('button', { name: 'Cerrar sesión' }).click();
  await workspace.locator('#mc35-actor').selectOption('admin');
  await workspace.locator('#mc35-credential').fill('test-only-admin-credential');
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await page.locator('[data-scenario]').selectOption('NORMAL_OPERATION');
  await page.locator('[data-module="nav"]').click();
  await expect(page.locator('.vessel')).toContainText('DEMO-VESSEL-01');
  await page.locator('[data-scenario]').selectOption('GNSS_LOSS');
  await expect(nav).toContainText('Posición no disponible');
  await page.locator('[data-scenario]').selectOption('GNSS_RECOVERY');
  await expect(nav).not.toContainText('Posición no disponible');
  await page.locator('[data-module="sense"]').click();
  await page.getByLabel('Velocidad simulada (m/s)').fill('6');
  await page.getByRole('button', { name: 'Enviar medición' }).click();
  await page.locator('[data-module="display"]').click();
  await expect(page.getByTestId('display-panel')).toContainText('6 m/s');
}

test('nine-family journey follows one vessel through fault, recovery and professional intake', async ({
  page,
}) => {
  await integratedJourney(page);
});

test('integrated journey repeats after supervisor reset', async () => {
  test.setTimeout(180_000);
  const { createDemoSupervisor } = await import('../../scripts/mc36-supervisor.mjs');
  const supervisor = await createDemoSupervisor({ headless: true });
  try {
    for (let cycle = 0; cycle < 2; cycle++) {
      const { page } = await supervisor.reset();
      await page.locator('[data-module="fleet"]').click();
      await page.locator('#mc35-credential').fill('test-only-admin-credential');
      await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
      await expect(page.locator('#mc35-org')).toBeVisible();
      await integratedJourney(page);
    }
  } finally {
    await supervisor.close();
  }
});

test('professional intake uses compatibility triage, transitions, draft and audit history', async ({
  page,
}) => {
  await page.locator('[data-module="professional"]').click();
  const workspace = page.locator('mc35-workspace');
  await workspace.locator('#mc35-credential').fill('test-only-admin-credential');
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await workspace
    .getByLabel('Necesidades de la embarcación')
    .fill('Instalación sintética de navegación');
  await workspace.getByRole('button', { name: 'Crear solicitud simulada' }).click();
  await expect(workspace).toContainText('LEAD-');
  await workspace.getByRole('button', { name: 'Evaluar compatibilidad' }).click();
  await expect(workspace).toContainText('INSUFFICIENT_INFORMATION');
  await workspace.getByLabel('Estado solicitado').selectOption('CONDITIONAL_APPROVAL');
  await workspace.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(workspace).toContainText('Operación rechazada');
  await workspace.getByLabel('Estado solicitado').selectOption('ASSESSMENT_REQUESTED');
  await workspace.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(workspace).toContainText('ASSESSMENT_REQUESTED');
  await workspace.getByLabel('Estado solicitado').selectOption('DRAFT');
  await workspace.getByRole('button', { name: 'Solicitar transición' }).click();
  await expect(workspace).toContainText('Workflow: DRAFT');
  await workspace.locator('#mc35-candidate-NAV').selectOption('SKU-CAND-NAV-PRO');
  await workspace.getByRole('button', { name: 'Revisar borrador' }).click();
  await expect(workspace).toContainText('Synthetic draft revised');
  await expect(workspace).toContainText('SKU-CAND-NAV-PRO');
  await expect(workspace).toContainText('CONDITIONAL · NOT_ORDERABLE · INSUFFICIENT_INFORMATION');
  await workspace.getByLabel('Seguimiento').fill('Contactar en una semana');
  await workspace.getByRole('button', { name: 'Registrar actividad' }).click();
  await expect(workspace).toContainText('Follow-up: Contactar en una semana');
  const leadId = (await workspace.locator('h3').filter({ hasText: 'LEAD-' }).textContent())?.match(
    /LEAD-\d+/,
  )?.[0];
  expect(leadId).toBeTruthy();
  await page.reload();
  await page.locator('[data-module="professional"]').click();
  await workspace.locator('#mc35-credential').fill('test-only-admin-credential');
  await workspace.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await workspace.getByRole('button', { name: new RegExp(leadId!) }).click();
  await expect(workspace).toContainText('Follow-up: Contactar en una semana');
});

test('HTTP rejects a foreign vessel, foreign billing and the rotated session', async ({
  request,
}) => {
  const snapshot = await (await request.get('/__preview/mc33-snapshot')).json();
  const post = async (data: object) =>
    (
      await request.post('/__preview/mc35', {
        headers: { Origin: 'http://127.0.0.1:4319' },
        data,
      })
    ).json();
  const started = await post({
    action: 'start',
    session: snapshot.position.session,
    credential: 'test-only-admin-credential',
  });
  expect(started.token).toBeTruthy();
  const oldToken = started.token;
  const context = { token: oldToken, orgId: 'SIM-ORG-A' };
  const selected = await post({ ...context, action: 'select-vessel', vesselId: 'DEMO-VESSEL-02' });
  expect(selected.snapshot.position.vessel).toBe('DEMO-VESSEL-02');
  const oldPilot = await request.post('/__preview/mc35-pilot', {
    headers: { Origin: 'http://127.0.0.1:4319' },
    data: { action: 'read', session: snapshot.position.session, vessel: 'DEMO-VESSEL-01' },
  });
  expect(oldPilot.status()).toBe(403);
  expect((await post({ ...context, action: 'vessel', vesselId: 'DEMO-VESSEL-01' })).vessel.id).toBe(
    'DEMO-VESSEL-01',
  );
  expect(await post({ ...context, action: 'vessel', vesselId: 'DEMO-VESSEL-03' })).toEqual({
    error: 'NOT_FOUND_OR_FORBIDDEN',
  });
  expect(await post({ token: oldToken, orgId: 'SIM-ORG-B', action: 'billing' })).toEqual({
    error: 'NOT_FOUND_OR_FORBIDDEN',
  });
  const switched = await post({ ...context, action: 'switch', target: 'SIM-ORG-B' });
  expect(switched.token).toBeTruthy();
  const invalidatedPilot = await request.post('/__preview/mc35-pilot', {
    headers: { Origin: 'http://127.0.0.1:4319' },
    data: { action: 'read', session: selected.snapshot.position.session, vessel: 'DEMO-VESSEL-02' },
  });
  expect(invalidatedPilot.status()).toBe(403);
  const next = await post({
    token: switched.token,
    orgId: 'SIM-ORG-B',
    action: 'select-vessel',
    vesselId: 'DEMO-VESSEL-03',
  });
  expect(next.snapshot.position.vessel).toBe('DEMO-VESSEL-03');
  expect(await post({ ...context, action: 'billing' })).toEqual({
    error: 'NOT_FOUND_OR_FORBIDDEN',
  });
  expect(
    (await post({ token: switched.token, orgId: 'SIM-ORG-B', action: 'billing' })).subscription
      .synthetic,
  ).toBe(true);
});

for (const width of [320, 390, 768, 1440]) {
  test(`MC35 controls are accessible without overflow at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    for (const module of ['pilot', 'fleet', 'professional']) {
      await page.locator(`[data-module="${module}"]`).click();
      if (module === 'pilot') {
        const pilot = page.locator('mc35-pilot');
        await expect(pilot.getByLabel('Supervisión simulada presente')).toBeVisible();
        for (const button of await pilot.getByRole('button').all()) {
          const box = await button.boundingBox();
          expect(box && box.height >= 44 && box.width >= 44, 'PILOT touch target').toBe(true);
        }
      }
      if (module === 'fleet' && (await page.locator('#mc35-credential').isVisible())) {
        await page.locator('#mc35-credential').fill('test-only-admin-credential');
        await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
      }
      await expect(page.locator(`[data-module="${module}"]`)).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        ),
        `${module} overflow`,
      ).toBeLessThanOrEqual(1);
      const results = await new AxeBuilder({ page }).analyze();
      expect(results.violations, `${module} accessibility at ${width}px`).toEqual([]);
      await page.screenshot({
        path: testInfo.outputPath(`${module}-${width}.png`),
        fullPage: true,
      });
    }
  });
}

test('MC35 navigation and key controls work in English and Spanish', async ({ page }) => {
  await page.locator('[data-module="pilot"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Supervisión simulada presente')).toBeVisible();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByLabel('Simulated supervision present')).toBeVisible();
  await page.locator('[data-module="fleet"]').click();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
});

test('shared demo context follows sign-in, organization switch and sign-out', async ({ page }) => {
  const context = page.locator('.vessel');
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(context).toContainText('Organización simulada: SIM-ORG-A');
  await expect(context).toContainText('Perfil ficticio: Administrador demo');
  await page.locator('#mc35-org').selectOption('SIM-ORG-B');
  await expect(context).toContainText('Organización simulada: SIM-ORG-B');
  await page.locator('[data-module="nav"]').click();
  await page.getByRole('button', { name: 'English' }).click();
  await expect(context).toContainText('Simulated organization: SIM-ORG-B');
  await expect(context).toContainText('Fictional profile: Demo administrator');
  await page.locator('[data-module="fleet"]').click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(context).not.toContainText('Simulated organization:');
  await expect(context).not.toContainText('Fictional profile:');
});

test('fleet status labels and instrument scenario are localized without changing values', async ({
  page,
}) => {
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  const workspace = page.locator('mc35-workspace');
  await expect(workspace).toContainText('Estado de suscripción: Activo');
  await expect(workspace).toContainText('Derecho: Activo');
  await expect(workspace.getByRole('row').filter({ hasText: 'DEMO-VESSEL-01' })).toContainText(
    'Actual',
  );
  await expect(workspace.locator('#mc35-filter option[value="UNAVAILABLE"]')).toHaveText(
    'No disponible',
  );
  await workspace.locator('#mc35-filter').selectOption('UNAVAILABLE');
  await expect(workspace.getByRole('row').filter({ hasText: 'DEMO-VESSEL-01' })).toHaveCount(0);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(workspace).toContainText('Subscription status: Active');
  await expect(workspace).toContainText('Entitlement: Active');
  await expect(workspace.locator('#mc35-filter option[value="UNAVAILABLE"]')).toHaveText(
    'Unavailable',
  );
  await workspace.locator('#mc35-filter').selectOption('CURRENT');
  await expect(workspace.getByRole('row').filter({ hasText: 'DEMO-VESSEL-01' })).toContainText(
    'Current',
  );
  await page.locator('[data-module="hub"]').click();
  await expect(page.getByLabel('Instrument scenario')).toBeVisible();
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByLabel('Escenario de instrumentos')).toBeVisible();
});

test('profile cannot change while sign-in is pending', async ({ page }) => {
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  let release!: () => void;
  const pending = new Promise<void>((resolve) => (release = resolve));
  let intercepted!: () => void;
  const started = new Promise<void>((resolve) => (intercepted = resolve));
  await page.route('**/__preview/mc35', async (route) => {
    if (route.request().postDataJSON()?.action === 'start') {
      intercepted();
      await pending;
    }
    await route.continue();
  });
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await started;
  await expect(page.locator('#mc35-actor')).toBeDisabled();
  release();
  await expect(page.locator('.vessel')).toContainText('Perfil ficticio: Administrador demo');
});

test('revoked demo context is cleared while viewing another module', async ({ page }) => {
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(page.locator('.vessel')).toContainText('Organización simulada: SIM-ORG-A');
  await page.locator('[data-module="nav"]').click();
  await page.route('**/__preview/mc35', async (route) => {
    if (route.request().postDataJSON()?.action === 'organizations') {
      await route.fulfill({ json: { error: 'NOT_FOUND_OR_FORBIDDEN' } });
    } else {
      await route.continue();
    }
  });
  await expect(page.locator('.vessel')).not.toContainText('Organización simulada:', {
    timeout: 12000,
  });
  await page.locator('[data-module="fleet"]').click();
  await expect(page.locator('#mc35-credential')).toBeVisible();
});

test('unverified demo context is hidden during a network failure and restored', async ({
  page,
}) => {
  await page.locator('[data-module="fleet"]').click();
  await page.locator('#mc35-credential').fill('test-only-admin-credential');
  await page.getByRole('button', { name: 'Iniciar sesión simulada' }).click();
  await expect(page.locator('.vessel')).toContainText('Organización simulada: SIM-ORG-A');
  await page.locator('[data-module="nav"]').click();
  let fail = true;
  await page.route('**/__preview/mc35', async (route) => {
    if (fail && route.request().postDataJSON()?.action === 'organizations') await route.abort();
    else await route.continue();
  });
  await expect(page.locator('.vessel')).not.toContainText('Organización simulada:', {
    timeout: 12000,
  });
  fail = false;
  await expect(page.locator('.vessel')).toContainText('Organización simulada: SIM-ORG-A', {
    timeout: 12000,
  });
});
