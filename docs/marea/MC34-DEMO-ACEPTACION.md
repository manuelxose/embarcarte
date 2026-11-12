# MC-34 — aceptación de la demostración de software

- MC34_DEMO_IMPLEMENTATION = PASS
- MC34_INTERNAL_IMPLEMENTATION = PASS_INTERNAL_SCOPE
- MC34_DEMO_ACCEPTANCE = PASS
- MC35_DEMO_READY = true

La vista interna `/internal/demo` integra HUB, SENSE, DISPLAY y WATCH con NAV, AIS y WEATHER. Es una simulación: no gobierna embarcaciones ni envía notificaciones externas. Los escenarios, datos y autorizaciones son sintéticos.

La velocidad introducida en línea pasa por el contrato MC-32 en el servidor de preview, con identidad de prueba y una sesión de ingesta efímera. El servidor exige una sesión emitida en el snapshot MC-33 y conserva una autorización local de preview durante 30 minutos; esta autorización es distinta de la firma MC-33 y no es una credencial de producción. Los escenarios deterministas y el funcionamiento sin red usan validación local de demostración, identificada como tal. El diagnóstico entre embarcaciones usa dos instancias locales y no demuestra aislamiento de un servicio de producción.

El selector reinicia datos y alertas de la simulación. La preferencia de DISPLAY y la ruta MC-33 persisten según las pruebas; no se promete persistencia de alertas ni mediciones MC-34 tras recargar. Los 17 escenarios, sus reglas y recuperación se describen en [MC34-ESCENARIOS.md](MC34-ESCENARIOS.md).

Para ejecutar: `npm ci`, `npm run build:landing:preview`, `$env:MAREA_LANDING_PREVIEW_PORT='4313'`, `npm run serve:landing:preview`, y abrir `http://127.0.0.1:4313/internal/demo`. El contrato compilado de Open Marine se encuentra por defecto en `../open-marine-mc32`; su huella se comprueba y la vista no fabrica admisión de servidor si no está disponible. `npm run test:mc34` y `npm run test:mc34:e2e` ejecutan las pruebas específicas.

La revisión independiente de IA se dispensó expresamente para esta demo; no se declara una revisión independiente aprobada. El grafo no existía en este worktree y no se generó uno nuevo.

## Matriz de aceptación

| Criterio                | Resultado       | Evidencia                                                                                                                                                        |
| ----------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1–D2 HUB               | PASS            | Diagnóstico, admisión, rechazo y recuperación; pruebas de dominio y recorrido de navegador.                                                                      |
| D3–D4 SENSE             | PASS            | Velocidad sintética, identidad, unidades, historial, estados y validación; pruebas adversariales y navegador.                                                    |
| D5–D6 DISPLAY           | PASS            | Vistas, preferencia, lectura compartida y desconexión; pruebas de navegador.                                                                                     |
| D7–D8 WATCH             | PASS            | Alerta, acuse y cola local con fallo y reintento; pruebas de dominio y navegador.                                                                                |
| D9 sesión compartida    | PASS            | El recorrido usa la embarcación y sesión MC-33; el diagnóstico de aislamiento es local y sintético.                                                              |
| D10 contratos           | PASS            | Ingesta dinámica en línea por MC-32, sesión de preview emitida por servidor y pruebas cruzadas; los escenarios locales no se presentan como autenticación MC-32. |
| D11 recorrido integrado | PASS            | SENSE → HUB → DISPLAY → NAV → WATCH, degradación, recuperación y recarga en Chromium.                                                                            |
| D12 adversariales       | PASS            | 26 pruebas MC-34, incluidos aislamiento, versiones, capacidad, unidades, fechas, repetición y recuperación.                                                      |
| D13 navegador           | PASS            | 12 pruebas Chromium MC-34 y 16 MC-33.                                                                                                                            |
| D14 UX y accesibilidad  | PASS            | Axe y ausencia de desbordamiento en cuatro módulos a 320, 390, 768 y 1440 px; teclado, ES/EN y 16 capturas en `evidence/mc34`.                                   |
| D15 regresión           | PASS            | Build público y preview, typecheck, MC-22, MC-32, MC-33, i18n, comercio, SEO, backup, formato y suites de navegador indicadas abajo.                             |
| D16 exclusiones         | PASS_DEMO_SCOPE | Fabricación, hardware físico, pruebas ambientales y de mar, certificaciones y derechos comerciales quedan fuera; no se han realizado ni se afirman.              |

## Comprobaciones ejecutadas

- `npm run test:mc34`: 26/26; `npx playwright test -c playwright.mc34.config.ts`: 12/12.
- `npm run test:mc33`: 48/48; Playwright MC-33: 16/16.
- Pruebas `scripts/mc32-*.test.mjs`: 49/49; `test:mc32:cross` en Open Marine: 7/7.
- MC-22: 56/56 con `MC20_NO_EVIDENCE=1`, pruebas unitarias y 140/140 de catálogo en Chromium. El puerto 4302 estaba ocupado; se usó 4322 sin detener el otro proceso. El validador histórico reconoce expresamente el alcance MC-34.
- `npm run build` pasó con `NG_BUILD_MAX_WORKERS=2` y 96 rutas prerenderizadas; el primer intento agotó workers. `npm run build:landing:preview` y `npm run typecheck` pasaron.
- `test:i18n`, `test:commerce`, `test:seo`, `test:backup`, `format:check` y `test:e2e` público (15/15) pasaron. `npm audit --omit=dev --audit-level=moderate`: cero vulnerabilidades. No existe script `lint`.
- `test:performance` generó mediciones; no es un gate de umbrales. `npm ci` informó de 16 vulnerabilidades moderadas incluyendo dependencias de desarrollo y scripts de instalación bloqueados; no se aplicaron actualizaciones de dependencias.

## Handoff MC-35

Usar este commit como base de demostración, mantener separadas la sesión local de preview, la ingesta sintética MC-32 y cualquier identidad o hardware real, y preservar las regresiones MC-33/MC-34. La autorización de preview caduca a los 30 minutos; debe iniciarse una nueva sesión de demostración para continuar la ingesta de servidor.
