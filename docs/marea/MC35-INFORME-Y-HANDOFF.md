# MC-35: informe y handoff de demo

**Aceptación de demo de software: PASS.** La identidad sintética, la gobernanza MC-25 y la facturación MC-26 se comprueban en las fronteras de dominio y en el recorrido integrado. La aceptación no comprende los elementos físicos, legales ni comerciales excluidos en D18.

- `MC35_DEMO_IMPLEMENTATION = PASS`
- `MC35_INTERNAL_IMPLEMENTATION = PASS_INTERNAL_SCOPE`
- `MC35_DEMO_ACCEPTANCE = PASS`
- `MC36_DEMO_READY = true`
- `INDEPENDENT_AI_REVIEW = WAIVED_BY_USER`: la dispensa no es una revisión independiente aprobada.
- `PILOT_PHYSICAL_ACTUATION = DISABLED`; no se autoriza uso en una embarcación real.

## Matriz D1–D18

| Criterio | Estado | Evidencia y límite |
| --- | --- | --- |
| D1 PILOT interactivo | PASS | La suite de navegador cubre preparación, activación, parada, escenarios y recuperación simulados. |
| D2 Supervisión y autorización | PASS | Credenciales por perfil y autorización en servidor; caducidad y revocación se prueban en la frontera FLEET con reloj controlado y la identidad se comprueba por HTTP. |
| D3 Fallos, parada y recuperación | PASS | Los escenarios de software y watchdog tienen pruebas de dominio y navegador. |
| D4 Caso de seguridad de software | PASS | La [matriz de seguridad](MC35-SEGURIDAD-DEMO.md) vincula riesgos, inhibiciones y pruebas de modelo, servicio, MC-32 y navegador. |
| D5 FLEET multiorganización | PASS | Asignación, cambio de organización, embarcaciones y separación de datos se prueban en dominio y Chromium. |
| D6 Aislamiento e identidad | PASS | Credenciales, vencimiento, revocación y acceso por organización, rol y embarcación se contrastan en dominio y HTTP; el control de publicación anónima se probó con mutación. |
| D7 Embarcaciones y monitorización | PASS | WATCH y FLEET muestran fallos, alertas e historial; la alerta se recupera tras recargar durante la vida del proceso. La persistencia entre reinicios no se exige ni se afirma. |
| D8 Facturación sintética | PASS | FLEET usa suscripciones, concesiones y facturas de prueba MC-26; se verifican renovación, fallo, recuperación, cancelación, caducidad, replay, corrupción y concurrencia. |
| D9 Solicitudes profesionales | PASS | La creación, evaluación y seguimiento de solicitudes ficticias están cubiertos en dominio y navegador. |
| D10 Compatibilidad y presupuestos | PASS | MC-24 evalúa compatibilidad; MC-25 valida identidad, familia y bundle. La cotización condicional, SKU inválido y promoción forjada se comprueban en dominio y navegador; no se autoriza pedido. |
| D11 Autorización e historial profesional | PASS | Rol, propiedad, asignación, revocación, historial y recarga se prueban en dominio y navegador; la memoria es volátil al reiniciar. |
| D12 Contratos MC-32 | PASS | 49 pruebas MC-32, puente autenticado real, huella, caducidad, recuperación insegura y recuperación concurrente verificadas en la simulación. |
| D13 Recorrido integral | PASS | Chromium recorre las nueve familias, factura bajo MC-26, rechaza replay y embarcación ajena, provoca y recupera un fallo PILOT, rechaza una promoción de SKU forjada y recupera la cotización condicional tras recargar y autenticarse. |
| D14 Dominio y adversariales | PASS | 58 pruebas MC-35 incluyen matriz cruzada de identidad, gobernanza, facturación y recuperación; se verifican mutaciones de gobernanza, telemetría y corrupción de contrato. |
| D15 Navegador E2E | PASS | Pasan 28 pruebas Chromium MC-35, incluidas selección de candidato, concurrencia de facturación y recorrido integrado. |
| D16 UX, accesibilidad y localización | PASS | Axe, teclado, ES/EN y ausencia de desbordamiento pasan; se inspeccionaron capturas actuales a 320, 390, 768 y 1440 px. |
| D17 Regresión aplicable | PASS | Build, typecheck, formato, dominio, navegador, catálogo, i18n, SEO, comercio, backup y validadores MC-25/26 pasan según los comandos abajo. |
| D18 Exclusiones de demo | PASS_DEMO_SCOPE | Hardware, actuación real, parada física, certificación, pruebas de mar, clearance de marca, pagos reales y aprobación comercial externa quedan fuera de la demo. No se afirma que se hayan realizado. |

## Identidad y gobernanza

El servidor emite sesiones sintéticas de duración limitada después de validar credenciales configuradas fuera del navegador mediante `MAREA_MC35_DEMO_CREDENTIALS`. Las acciones de FLEET, solicitudes, embarcaciones y simulación comprueban la sesión y el alcance aplicable; cerrar sesión revoca el acceso. No son credenciales de clientes ni OAuth de producción. La expiración se prueba con reloj controlado en la frontera real de FLEET.

La telemetría publicada conserva su hora de recepción. La prueba de identidad verifica que un bootstrap anónimo no la sobrescribe; una mutación deliberada que reintrodujo esa publicación hizo fallar la prueba y fue retirada. El código restaurado volvió a pasar.

El límite de gobernanza profesional reutiliza `sku-identity.ts` y `sku-readiness.ts` de MC-25 y el configurador MC-24. Un candidato debe pertenecer a la familia y al bundle evaluado; los resultados muestran identidad, restricciones, requisitos pendientes y estado condicional. La prueba de mutación elimina temporalmente el control de familia y demuestra que la aserción detecta el defecto. Esto no acredita por sí solo la integración completa en todos los consumidores comerciales.

El adaptador de facturación reutiliza `subscription.ts` e `invoice.ts` de MC-26 con concesiones y facturas de prueba. La identidad de la suscripción se mantiene al renovar y recuperar; una prueba envía peticiones concurrentes al servidor y verifica un único efecto. Los importes son sintéticos y no existe emisión comercial ni cobro real. FLEET inhibe telemetría con derechos inactivos y permite la recuperación de facturación.

## Historial y persistencia

El encargo MC-35 original exige historial de comandos, actividad de flota, alertas por organización, facturación y auditoría profesional, sin especificar persistencia tras reinicio. PILOT, facturación, alertas, solicitudes y auditoría usan memoria del proceso; se pierden al reiniciar. Las pruebas recuperan actividad profesional, factura y alerta PILOT tras recargar y autenticarse de nuevo, mientras continúa el mismo proceso. No se ha demostrado la recuperación de todos los historiales ni se declara un PASS de almacenamiento duradero.

## Verificación comunicada

| Comprobación | Resultado |
| --- | --- |
| MC-35 dominio (`npm run test:mc35`) | 58/58 |
| MC-35 Chromium (`npm run test:mc35:e2e`) | 28/28 |
| `npm run test:mc33` / `npm run test:mc33:e2e` | 50/50 / 16/16 |
| `npm run test:mc34` / `npm run test:mc34:e2e` | 28/28 / 12/12 |
| `node --test scripts/mc32-*.test.mjs` | 49/49 |
| `npm run test:mc25:unit` | 58/58 |
| `npm run test:mc26:unit` | 24/24 |
| Validadores `npm run test:mc25` / `npm run test:mc26` | 20/20 / 20/20 |
| `$env:MC20_NO_EVIDENCE='1'; npm run test:mc26:confined` | 9/9 etapas |
| Lector Git empaquetado (`npm run test:mc23:git`) | 1/1 |
| Catálogo unitario (`$env:MC20_NO_EVIDENCE='1'; npm run test:mc22:unit`) | 72/72 |
| `npm run build`, `npm run typecheck`, `npm run test:i18n`, `npm run test:commerce`, `npm run test:seo`, `npm run test:backup`, `npm run format:check` | PASS |
| Catálogo Chromium (`$env:MAREA_LANDING_PREVIEW_PORT='4329'; npx playwright test -c playwright.catalog.config.ts`) | 140/140 |
| E2E público (`npm run test:e2e`) | 15/15 |
| Recarga de solicitud profesional (`npx playwright test -c playwright.mc35.config.ts --grep 'professional intake uses'`) | 1/1 |

El comando de catálogo con el puerto predeterminado 4302 terminó antes de ejecutar pruebas porque el servidor salió durante el arranque. La repetición utilizó el puerto alternativo 4329 y superó las 140 pruebas. No hay un script `lint` definido en `package.json`.

`npm run test:performance` generó mediciones; no aplica umbrales y no se contabiliza como gate. Las pruebas no acreditan persistencia entre reinicios ni validación física.

## Handoff

MC-36 puede comenzar dentro del alcance de demo. Mantener la configuración de credenciales sintéticas fuera del código, la ausencia de actuación física y la presentación condicional de productos. La durabilidad entre reinicios requiere un requisito y diseño separados; la demo actual pierde los historiales al detener el proceso.
