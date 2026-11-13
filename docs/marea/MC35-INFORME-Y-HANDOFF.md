# MC-35: informe ejecutivo y handoff

**Estado: PARTIAL. MC-35 no está aceptado y MC-36 no debe comenzar.** La demo interna integra PILOT, FLEET y el canal profesional con datos y perfiles ficticios. La selección libre de perfiles sintéticos y la cobertura pendiente impiden afirmar que toda la matriz obligatoria está superada.

- `MC35_DEMO_IMPLEMENTATION = PARTIAL`
- `MC35_INTERNAL_IMPLEMENTATION = PARTIAL`
- `MC35_DEMO_ACCEPTANCE = PARTIAL`
- `MC36_DEMO_READY = false`
- `INDEPENDENT_AI_REVIEW = WAIVED_BY_USER`: la dispensa del encargo no equivale a una revisión independiente superada.
- `PILOT_PHYSICAL_ACTUATION = DISABLED`; `PILOT_REAL_VESSEL_USE = BLOCKED`.

| Criterio                                       | Estado          | Evidencia y límite                                                                                                                                                                                                                           |
| ---------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 PILOT interactivo                           | PASS            | Preparación, activación, rumbo, respuesta, parada y recuperación en navegador.                                                                                                                                                               |
| D2 Supervisión y autorización                  | PARTIAL         | Sesión, embarcación, rol y supervisión sintética; falta resolver la selección libre de perfiles de preview como frontera de identidad.                                                                                                       |
| D3 Fallos, parada y recuperación               | PASS            | Los 15 escenarios se ejecutan por la interfaz; una desconexión real del navegador activa el watchdog de software y exige recuperación explícita.                                                                                             |
| D4 Caso de seguridad de software               | PARTIAL         | [Matriz y plan físico](MC35-SEGURIDAD-DEMO.md); pendiente contrastar íntegramente cada riesgo y transición con el contrato autoritativo.                                                                                                     |
| D5 FLEET multiorganización                     | PARTIAL         | Dos organizaciones, cuatro embarcaciones, asignación y sesiones sintéticas; falta cerrar todas las combinaciones funcionales.                                                                                                                |
| D6 Aislamiento entre organizaciones            | PARTIAL         | El servidor comprueba organización, asignación, sesión y acceso a alertas. El selector de perfiles ficticios permite escoger un administrador de demo y no acredita autenticación de identidad real.                                         |
| D7 Embarcaciones y monitorización              | PARTIAL         | WATCH registra y permite reconocer alertas PILOT; FLEET muestra estado e historial por organización y embarcación. El historial reside en memoria y se pierde al reiniciar.                                                                  |
| D8 Facturación sintética                       | PARTIAL         | Pruebas de fallo, duplicados, recuperación, expiración, cancelación y concurrencia optimista; falta contrastar la matriz completa de eventos. No se procesan pagos reales.                                                                   |
| D9 Solicitudes profesionales                   | PASS            | Un propietario ficticio crea solicitud; un coordinador asigna a un instalador, que continúa el flujo, en navegador.                                                                                                                          |
| D10 Compatibilidad y presupuestos              | PARTIAL         | Se usa triage MC-24 y borrador sintético; se rechazan campos de SKU y precio no aprobados. La gobernanza MC-25 no está integrada por completo.                                                                                               |
| D11 Autorización e historial profesional       | PARTIAL         | Roles ficticios, propiedad, asignación, rechazo y revocación se prueban; el historial vive en memoria y no tiene marcas temporales.                                                                                                          |
| D12 Contratos MC-32 y seguridad                | PARTIAL         | Rumbo y velocidad usan admisión MC-32; parada y recuperación atraviesan el simulador MC-32 autenticado con credenciales sintéticas internas. MC-32 no define objetivo de rumbo, autorizado por MC-35. Faltan casos adversariales integrados. |
| D13 Recorrido de nueve familias                | PASS            | Chromium recorre las nueve familias, fallo, recuperación y canal profesional; también prueba reconocimiento e aislamiento de alertas.                                                                                                        |
| D14 Dominio y adversariales                    | PARTIAL         | 48 pruebas MC-35 pasan; la lista adversarial obligatoria completa todavía no está contrastada.                                                                                                                                               |
| D15 Navegador E2E                              | PASS            | 26 pruebas Chromium incluyen los 15 escenarios, desconexión real, recuperación, aislamiento, accesibilidad y recorridos integrados.                                                                                                          |
| D16 UX, accesibilidad y localización           | PARTIAL         | Axe, teclado, ES/EN y capturas a 320, 390, 768 y 1440 px; falta cobertura exhaustiva de todos los estados y cadenas.                                                                                                                         |
| D17 Regresión aplicable                        | PARTIAL         | Las comprobaciones abajo pasan; las ejecutadas antes de los últimos cambios se identifican como tales.                                                                                                                                       |
| D18 Exclusiones físicas, legales y comerciales | PASS_DEMO_SCOPE | Fabricación, hardware, certificación, pruebas de mar, pagos reales, acuerdos y clearance legal se excluyen de la aceptación de demo. No están ejecutados ni verificados.                                                                     |

## Evidencia ejecutada

- `npm run test:mc35`: 48/48; Playwright MC-35: 26/26. La suite incluye los 15 escenarios PILOT, cambios de organización y embarcación, aislamiento, roles, facturación, alerta WATCH/FLEET, watchdog y recuperación de red.
- El flujo profesional consulta la disponibilidad por familia de MC-25 y muestra sus requisitos pendientes; no aplica todavía toda la gobernanza de ediciones y SKU. La facturación sintética de FLEET es independiente de los contratos de suscripción y factura MC-26, que solo permiten registros de prueba y borradores.
- MC-33: 50/50 de dominio y 16/16 de navegador; MC-34: 28/28 de dominio y 12/12 de navegador. Algunas ejecuciones preceden a los últimos cambios de interfaz y watchdog.
- Contratos MC-32: 49/49; pruebas cruzadas Open Marine: 7/7; catálogo Chromium: 140/140. MC-22: 56/56 con `MC20_NO_EVIDENCE=1`, tras ampliar explícitamente el alcance histórico a los archivos MC-35 sin alterar las reglas de producto.
- Build público y preview, typecheck, comercio, i18n con SSR, SEO, backup, formato y E2E público pasaron en las ejecuciones realizadas. `test:performance` generó mediciones; no aplica umbrales ni es un gate.
- Las capturas a cuatro anchos están en `evidence/mc35`. Se inspeccionaron las vistas principales; no se afirma cobertura visual exhaustiva.

## Handoff: completar MC-35 antes de MC-36

1. Definir y probar una identidad de demo que no permita asumir otro perfil simplemente desde el selector y completar los casos adversariales de autorización contra esa frontera.
2. Completar integración de gobernanza SKU MC-25, estudiar la integración de los contratos MC-26 y completar la cobertura de facturación y auditoría; decidir si el historial debe persistir entre reinicios.
3. Ampliar pruebas adversariales del puente MC-32, incluido fallo del artefacto, caducidad y recuperación simultánea. No atribuir al contrato MC-32 una capacidad de objetivo de rumbo que no define.
4. Repetir las regresiones afectadas sobre el estado final y contrastar D1–D17 antes de decidir la aceptación. Solo entonces puede iniciarse MC-36.

El watchdog y la parada son de software. La validación de watchdog y parada física independientes, gobierno manual, alimentación, aislamiento del actuador, tolerancia a fallos y pruebas de mar sigue siendo un plan futuro no ejecutado en la matriz de seguridad.
