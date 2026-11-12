# MC-32 — aceptación final de la demo interna

Evaluación del 12 de noviembre de 2026. Este documento sustituye el resultado de la evaluación anterior, que reflejaba un estado incompleto. El alcance es software simulado, con credenciales de prueba, SQLite local y sin actuación física. Las exclusiones aceptadas por el usuario no son evidencia de verificación física, legal o comercial.

## Matriz de contratos y pruebas

Las familias no necesitan archivos independientes: identidad, capacidades y autorización se expresan y validan como campos de sobres compartidos y versionados. Las rutas siguientes son ejecutables y usan los validadores reales. Las pruebas incluyen operaciones válidas, rechazo, comprobación de estado y recuperación según corresponda.

| Familia | Definición, consumidor y evidencia |
| --- | --- |
| Solicitud y respuesta de aplicación | `simulation-request` v1 y `simulation-response` v3; `AuthenticatedSimulation.executeContract` y `mc32-simulation-client.mjs`; `mc32-simulation-contract.test.ts` y `mc32-error-version.test.ts`. |
| Identidad de dispositivo | Identidad y época en solicitud, respuesta y sesión, validadas contra la instancia; `mc32-request-contract.test.ts`, `mc32-command-session.test.ts` y `mc32-cross-repo.test.ts` rechazan sustituciones. |
| Capacidades | Campos validados de respuesta y sesión, sujetos al límite del cliente y al permiso del simulador; `mc32-simulation-contract.test.ts`, `mc32-command-session.test.ts` y `mc32-cross-repo.test.ts` rechazan escaladas. |
| Observación | Contrato de observación compartido y negociación; productor Open Marine, ingestión y proyección SQLite Embarcarte. `mc32-cross-repo.test.ts` verifica identidad, sesión, versión, unidades, tiempo y autorización, además de la restauración. |
| Configuración | Solicitud v1 y respuesta v3; el simulador valida firma, sesión, límites y parada. `mc32-request-contract.test.ts`, `mc32-simulation-contract.test.ts` y `mc32-health.test.ts` comprueban rechazo sin aplicar configuración y recuperación. |
| Autenticación y sesión | `command-session` v1, `openSession`, validador de sesión y cliente; `mc32-command-session.test.ts` cubre firma, identidad, caducidad, revocación y sustitución. La sesión de ingestión es independiente y está vinculada a la versión de observación negociada. |
| Autorización | Permisos en sesión y solicitud, comprobados por cliente, simulador e ingestión; pruebas de sesión, solicitud y frontera cruzada rechazan principales y capacidades no autorizados. |
| Control de simulación | Solicitud firmada y sesión v1 hacia el simulador; las pruebas del autopiloto y de eventos de seguridad comprueban parada, recuperación, permisos y repetición. |
| Eventos de seguridad | `simulated-safety-event` v1 y `validateMc32SafetyEvent`; `mc32-safety-event.test.ts` valida evento, identidad, nonce, firma y recuperación. `mc32-health.test.ts` inyecta fallos simulados de comunicaciones, sensores, watchdog y override. |
| Despacho de comandos | El simulador no actuante valida solicitud y sesión; `mc32-request-contract.test.ts` rechaza la operación física no admitida y comprueba estado y restauración. La API de comandos también rechaza escrituras. |
| Errores estructurados | Respuesta v3 y `validateMc32Response`; `mc32-error-version.test.ts` rechaza un error incompatible con la acción y comprueba que el cliente invalida la sesión y se recupera. |
| Compatibilidad de versiones | Validadores de solicitud, respuesta, sesión y negociación de observación; pruebas de sesión, errores y frontera cruzada rechazan versiones incompatibles. `mc32-contract-pin.test.ts` verifica huella y distribución compilada. |

## Decisión D1–D14

| Dimensión | Resultado demo | Evidencia o alcance |
| --- | --- | --- |
| D1 contratos | PASS | Matriz anterior y pruebas de contrato y adversarias. |
| D2 separación | PASS | Cliente, simulador e ingestión SQLite son fronteras separadas ejercitadas por integración cruzada. |
| D3 identidad | PASS | Credenciales y sesiones sintéticas autenticadas, con rechazo, caducidad y revocación. Aprovisionamiento de producción: PASS_DEMO_SCOPE. |
| D4 repetición | PASS | Nonces de simulador y pruebas SQLite de repetición, concurrencia, reinicio y rollback. Persistencia de producción: PASS_DEMO_SCOPE. |
| D5 integración | PASS | Pruebas cruzadas con productores, consumidores y estado simulado reales. |
| D6 comandos | PASS | Sesión y firma verificadas para comandos simulados; comandos físicos: PASS_DEMO_SCOPE. |
| D7 seguridad | PASS | Fallos, parada, rechazo y recuperación en software simulado. |
| D8 seguridad física | PASS_DEMO_SCOPE | Excluida de la aceptación demo; no verificada. |
| D9 propiedad y autorizaciones comerciales | PASS_DEMO_SCOPE | Excluidas de la aceptación demo; no verificadas. |
| D10 inventario técnico | PASS | Inventarios CycloneDX npm vinculados a lockfiles y pruebas de cadena de suministro. Aprobaciones externas: PASS_DEMO_SCOPE. |
| D11 dependencias | PASS | Auditorías de producción sin vulnerabilidades; hallazgos de desarrollo aceptados para demo en `compliance/MC32-DEMO-DEPENDENCY-AUDIT.md`. |
| D12 regresiones | PASS | Comandos y resultados indicados abajo. |
| D13 compatibilidad | PASS | Huella, distribución y pruebas cruzadas ejecutadas en ambos worktrees. |
| D14 revisión AI independiente | WAIVED_BY_USER | Dispensa explícita del usuario. |

## Verificación ejecutada

- Embarcarte: 49 pruebas `scripts/mc32-*.test.mjs`; `typecheck`, `build`, `test:i18n`, `test:commerce`, `test:seo`, `test:backup`, `format:check` y `test:e2e` terminaron con código 0; 15 pruebas de navegador pasaron. `test:performance` terminó con código 0 y produjo mediciones, sin umbral de aceptación.
- Open Marine: `test:mc32:cross` pasó 7/7, incluida la huella; `build`, `lint` y `npm test` terminaron con código 0. Lint informó 347 avisos y cero errores; autopiloto pasó 73 pruebas con dos HIL omitidas por estar fuera de alcance.
- En ambos: `npm audit --omit=dev` informó cero vulnerabilidades; `mc32-supply-chain.mjs inventory-check` pasó. Las pruebas de cadena de suministro y avisos pasaron 9/9 en Embarcarte y 7/7 en Open Marine.
- No se realizó ni se necesita para esta decisión una prueba física, certificación, autorización de redistribución o provisión de credenciales de producción. La simulación no demuestra seguridad para gobierno real.

```
MC32_DEMO_IMPLEMENTATION = PASS
MC32_INTERNAL_IMPLEMENTATION = PASS_INTERNAL_SCOPE
MC32_DEMO_ACCEPTANCE = PASS
MC33_DEMO_READY = true
```
