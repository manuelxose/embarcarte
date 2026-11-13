# MC-35: seguridad de la simulación PILOT

**Estado: PASS_INTERNAL_SCOPE para los escenarios de software indicados.** Esta matriz no es una certificación ni autorización para gobernar una embarcación. `PILOT_PHYSICAL_ACTUATION = DISABLED` y `PILOT_REAL_VESSEL_USE = BLOCKED`: el modelo y el puente utilizan simulación en proceso, sin transporte de actuador.

El modelo [`mc35-pilot-model.ts`](../../preview/landing/mc35-pilot-model.ts) es una máquina de estados sintética. El servicio [`mc35-pilot-service.mjs`](../../scripts/mc35-pilot-service.mjs) recibe funciones de autorización y telemetría del servidor; su seguridad integrada depende de esas funciones y de la ruta que las conecta. El reloj de los tests es determinista. Los comandos y los estados de salud son simulados; un watchdog o una parada HTTP no demuestran independencia física.

## Matriz de seguridad de software

| Riesgo y precondición                                                                                        | Inhibición y transición esperada                                                                                       | Escenario y evidencia observada                                                                                                | Veredicto                                                                                                    |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Activación sin supervisión o datos saludables | `prepare` y `arm` rechazan | Modelo y servicio MC-35: `mc35-pilot.test.mjs`, `mc35-pilot-service.test.mjs`; escenarios en Chromium | PASS_INTERNAL_SCOPE |
| GNSS, rumbo, sensor, HUB, comunicaciones, watchdog o supervisión no disponibles | `FAULT_LOCKED`; inhibición hasta salud y recuperación explícita | Campos parametrizados del modelo, `mc35-shared-health.test.mjs`, watchdog y escenarios Chromium; GNSS/HUB/SENSE y WATCH/FLEET en recorrido integrado | PASS_INTERNAL_SCOPE |
| Parada o control manual durante actividad | `STOPPED`, objetivo borrado, rumbo inhibido hasta recuperación | `mc35-pilot.test.mjs` y escenarios `PILOT_MANUAL_OVERRIDE` / `PILOT_SOFTWARE_STOP` en Chromium | PASS_INTERNAL_SCOPE |
| Orden caducada, repetida, rumbo inválido o identidad ajena | Rechazo sin alterar el objetivo aceptado | `mc35-pilot.test.mjs`, servicio y escenarios de caducidad, replay y autorización en Chromium | PASS_INTERNAL_SCOPE |
| Petición de actuación física no soportada | Rechazo `UNSUPPORTED_ACTUATION` | Modelo y escenario `PILOT_UNSUPPORTED_ACTUATION` en navegador; el puente MC-32 carga únicamente simulación en proceso fijada por huella | PASS_INTERNAL_SCOPE |
| Recuperación mientras persiste un fallo | Rechazo y bloqueo; tras salud, recuperación explícita | Campos parametrizados, escenarios y navegador; el puente MC-32 rechaza reset sin salud | PASS_INTERNAL_SCOPE |
| Identidad falsa, revocada o credencial MC-32 caducada | Rechazo sin mando; sesión nueva permite recuperación | Frontera FLEET y HTTP `mc35-identity.spec.ts`; `mc35-mc32-safety.test.mjs` y recuperación concurrente en navegador | PASS_INTERNAL_SCOPE |

Los nombres operativos implementados son `DISARMED`, `READY`, `SUPERVISED_ACTIVE`, `STOPPED` y `FAULT_LOCKED`; no se ha probado aquí la semántica de los estados adicionales solicitados. La suite histórica `mc32-safety-simulation.test.mjs` prueba un modelo local propio en el archivo de test, no verifica por sí sola que PILOT MC-35 utilice el contrato MC-32 en el runtime.

El catálogo `MC35_PILOT_SCENARIOS` contiene los 15 disparadores solicitados y se conecta a `scenario` en el servicio de preview, que resuelve la sesión y exige estado activo y sano. Los 15 se ejecutan por la interfaz en Chromium, con comprobación del resultado y recuperación. El fallo inyectado es puntual: una lectura posterior reaplica la salud sintética, pero el bloqueo permanece hasta la recuperación explícita.

El rumbo de entrada procede de una observación sintética admitida por MC-32. Parada y recuperación pasan además por eventos autenticados del simulador MC-32, con una credencial sintética interna y versión y huella verificadas; no es autenticación de un operador real. El objetivo de rumbo se autoriza por MC-35, pues MC-32 no define esa capacidad. PILOT consume salud sintética GNSS de MC-33 y salud de HUB/SENSE de MC-34; desconexión, inhibición y recuperación con nueva medición se prueban en navegador. La frescura utiliza el reloj determinista de la demo. WATCH registra alertas PILOT sintéticas y permite reconocerlas bajo autorización; FLEET muestra estado e historial por organización y embarcación durante la ejecución del servidor.

El recorrido `e2e/landing/mc35-journey.spec.ts` prueba los 15 escenarios por la interfaz, GNSS, HUB/SENSE, `FAULT_LOCKED` y reconocimiento en WATCH, `DEGRADED` e historial en FLEET, aislamiento y recuperación. Una desconexión real del navegador provoca el vencimiento del watchdog de software y exige recuperación explícita tras reconectar. La suite MC-35 pasó **28/28** en Chromium.

### Evidencia ejecutada

Comando ejecutado desde el worktree MC-35:

```powershell
node --import ./scripts/marea-landing-ts-register.mjs --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test scripts/mc35-pilot.test.mjs scripts/mc35-pilot-service.test.mjs scripts/mc32-safety-simulation.test.mjs
```

Resultado: **25/25 pruebas superadas** (9 del modelo MC-35, 1 del servicio MC-35 y 15 del modelo local MC-32). Además, `node --import ./scripts/marea-landing-ts-register.mjs --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test scripts/mc35-pilot-scenarios.test.mjs scripts/mc35-pilot-service.test.mjs` pasó **18/18**: 16 pruebas de escenarios/modelo, una del recorrido de escenario por servicio y una del servicio. No se declara revisión independiente.

El puente real rechaza huellas incompatibles, recuperación sin salud y credenciales caducadas; una sesión nueva puede detener y recuperar la simulación. El reinicio pierde los historiales en memoria y no constituye evidencia de persistencia duradera. Esta matriz solo cubre la demo de software.

Para ejecutar el puente, compilar antes el simulador de Open Marine correspondiente con `npx tsc -p marine-autopilot-engine/tsconfig.json` en el worktree `open-marine-mc32`. El puente comprueba la huella del contrato y de los tres archivos compilados que utiliza; si faltan o difieren, la recuperación falla cerrada. La ruta se puede configurar con `MC32_OPEN_MARINE_PATH`.

## Plan futuro de validación física — no ejecutado

Fuera de la aceptación de la demo (`PASS_DEMO_SCOPE` significa excluido, no validado). Antes de cualquier uso real se deberá definir un programa independiente con responsables, banco, criterios de aceptación, registro de configuración y evidencia trazable para:

1. Watchdog independiente: pérdida de aplicación y comunicaciones, temporización, enclavamiento y fallo del propio watchdog.
2. Parada de emergencia física independiente y prioridad efectiva sobre la cadena de mando.
3. Control manual y desconexión verificables bajo carga y en condiciones de fallo.
4. Pérdida y retorno de alimentación, arranque seguro y prevención de reactivación inesperada.
5. Aislamiento del actuador y prevención de movimientos no comandados, incluidos fallos de cableado.
6. Tolerancia a fallos de sensores, comunicaciones y control, incluyendo fallos combinados y comunes.
7. Ensayos ambientales y de mar planificados y autorizados, con evaluación de riesgos, medios de seguridad y criterios de interrupción.

Ninguna de estas actividades se ha ejecutado ni se declara aprobada en esta demostración.
