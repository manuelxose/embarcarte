# MC-35: seguridad de la simulación PILOT

**Estado: PARCIAL.** Esta matriz describe evidencia de software en el estado de trabajo, no una aceptación del hito, certificación ni autorización para gobernar una embarcación. `PILOT_PHYSICAL_ACTUATION = DISABLED` y `PILOT_REAL_VESSEL_USE = BLOCKED` son restricciones de alcance: el modelo inspeccionado no tiene transporte ni interfaz de actuador. Es necesario verificar el conjunto integrado antes de concluir que no existe otra vía de actuación.

El modelo [`mc35-pilot-model.ts`](../../preview/landing/mc35-pilot-model.ts) es una máquina de estados sintética. El servicio [`mc35-pilot-service.mjs`](../../scripts/mc35-pilot-service.mjs) recibe funciones de autorización y telemetría del servidor; su seguridad integrada depende de esas funciones y de la ruta que las conecta. El reloj de los tests es determinista. Los comandos y los estados de salud son simulados; un watchdog o una parada HTTP no demuestran independencia física.

## Matriz de seguridad de software

| Riesgo y precondición                                                                                        | Inhibición y transición esperada                                                                                       | Escenario y evidencia observada                                                                                                | Veredicto                                                                                                    |
| ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| Activación sin supervisión o datos saludables                                                                | `prepare` y `arm` rechazan; permanece desactivado o preparado                                                          | `mc35-pilot.test.mjs`: activación sin supervisión; `mc35-pilot-service.test.mjs`: supervisión deshabilitada y salud incompleta | PARCIAL: probado en dominio y servicio con datos sintéticos                                                  |
| GNSS, rumbo, sensor, HUB, comunicaciones, watchdog o supervisión no disponibles en estado preparado o activo | `FAULT_LOCKED`; rechaza rumbo y recuperación hasta restaurar salud; recuperación explícita vuelve a `DISARMED`         | Un test por cada campo en `mc35-pilot.test.mjs`; fallo de comunicaciones y GNSS en `mc35-pilot-service.test.mjs`               | PARCIAL: inyección de campos, no fallo físico ni integración completa WATCH                                  |
| Solicitud de parada o control manual durante actividad                                                       | `STOPPED`, objetivo borrado; el rumbo posterior queda inhibido y exige recuperación                                    | Test de movimiento/parada y test de `override` en `mc35-pilot.test.mjs`                                                        | PARCIAL: software únicamente                                                                                 |
| Orden caducada, repetida, con rumbo inválido o identidad ajena                                               | Rechazo; no cambia el objetivo aceptado ni avanza el rumbo                                                             | `mc35-pilot.test.mjs`; test de identidad, repetición y telemetría en `mc35-pilot-service.test.mjs`                             | PARCIAL: falta verificar el recorrido integrado y sus contextos reales                                       |
| Petición de actuación física no soportada                                                                    | Rechazo `UNSUPPORTED_ACTUATION`; no existe actuador en el modelo                                                       | Test de `physical-actuation` en `mc35-pilot.test.mjs`                                                                          | PARCIAL: el test cubre el modelo, no demuestra todas las rutas del runtime                                   |
| Recuperación mientras persiste un fallo                                                                      | Rechazo y bloqueo mantenido; tras restaurar salud se requiere `recover`, después preparar y activar                    | Tests parametrizados de fallo y recuperación en `mc35-pilot.test.mjs`                                                          | PARCIAL: no se ha acreditado el recorrido de navegador completo                                              |
| Identidad falsa o acceso revocado                                                                            | El servicio exige identidad resuelta por `authorize` y rechaza acceso; no acepta identidad contradictoria en el cuerpo | `mc35-pilot-service.test.mjs`, con callback de autorización controlado por el test                                             | PARCIAL: un callback de prueba no prueba por sí solo autenticación MC-32 ni aislamiento de extremo a extremo |

Los nombres operativos implementados son `DISARMED`, `READY`, `SUPERVISED_ACTIVE`, `STOPPED` y `FAULT_LOCKED`; no se ha probado aquí la semántica de los estados adicionales solicitados. La suite histórica `mc32-safety-simulation.test.mjs` prueba un modelo local propio en el archivo de test, no verifica por sí sola que PILOT MC-35 utilice el contrato MC-32 en el runtime.

El catálogo `MC35_PILOT_SCENARIOS` contiene los 15 disparadores solicitados y se conecta a `scenario` en el servicio de preview, que resuelve la sesión y exige estado activo y sano. Los 15 se ejecutan por la interfaz en Chromium, con comprobación del resultado y recuperación. El fallo inyectado es puntual: una lectura posterior reaplica la salud sintética, pero el bloqueo permanece hasta la recuperación explícita.

El rumbo de entrada procede de una observación sintética admitida por MC-32. Parada y recuperación pasan además por eventos autenticados del simulador MC-32, con una credencial sintética interna y versión y huella verificadas; no es autenticación de un operador real. El objetivo de rumbo se autoriza por MC-35, pues MC-32 no define esa capacidad. PILOT consume salud sintética GNSS de MC-33 y salud de HUB/SENSE de MC-34; desconexión, inhibición y recuperación con nueva medición se prueban en navegador. La frescura utiliza el reloj determinista de la demo. WATCH registra alertas PILOT sintéticas y permite reconocerlas bajo autorización; FLEET muestra estado e historial por organización y embarcación durante la ejecución del servidor.

El recorrido `e2e/landing/mc35-journey.spec.ts` prueba los 15 escenarios por la interfaz, GNSS, HUB/SENSE, `FAULT_LOCKED` y reconocimiento en WATCH, `DEGRADED` e historial en FLEET, aislamiento y recuperación. Una desconexión real del navegador provoca el vencimiento del watchdog de software y exige recuperación explícita tras reconectar. La suite MC-35 pasó **26/26** en Chromium.

### Evidencia ejecutada

Comando ejecutado desde el worktree MC-35:

```powershell
node --import ./scripts/marea-landing-ts-register.mjs --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test scripts/mc35-pilot.test.mjs scripts/mc35-pilot-service.test.mjs scripts/mc32-safety-simulation.test.mjs
```

Resultado: **25/25 pruebas superadas** (9 del modelo MC-35, 1 del servicio MC-35 y 15 del modelo local MC-32). Además, `node --import ./scripts/marea-landing-ts-register.mjs --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test scripts/mc35-pilot-scenarios.test.mjs scripts/mc35-pilot-service.test.mjs` pasó **18/18**: 16 pruebas de escenarios/modelo, una del recorrido de escenario por servicio y una del servicio. No se declara revisión independiente.

Pendiente para aceptación: ampliar pruebas adversariales del puente MC-32, verificar el comportamiento ante reinicio del proceso y contrastar el conjunto con el contrato de seguridad autoritativo. Esta lista no sustituye la matriz de aceptación MC-35.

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
