# MC-35: informe y handoff de demo

**Aceptación: PARTIAL. MC-36 no debe comenzar.** Se ha reforzado la identidad sintética y se han integrado contratos MC-25 y MC-26 en la demo. El recorrido integrado incluye facturación, replay, aislamiento, PILOT, cotización y recarga. Quedan sin demostrar todas las combinaciones adversariales exigidas y el vencimiento de sesión en el recorrido real.

- `MC35_DEMO_IMPLEMENTATION = PARTIAL`
- `MC35_INTERNAL_IMPLEMENTATION = PARTIAL`
- `MC35_DEMO_ACCEPTANCE = PARTIAL`
- `MC36_DEMO_READY = false`
- `INDEPENDENT_AI_REVIEW = WAIVED_BY_USER`: la dispensa no es una revisión independiente aprobada.
- `PILOT_PHYSICAL_ACTUATION = DISABLED`; no se autoriza uso en una embarcación real.

## Matriz D1–D18

| Criterio | Estado | Evidencia y límite |
| --- | --- | --- |
| D1 PILOT interactivo | PASS | La suite de navegador cubre preparación, activación, parada, escenarios y recuperación simulados. |
| D2 Supervisión y autorización | PARTIAL | La sesión sintética se emite tras credencial por perfil y las acciones se autorizan en servidor; falta demostrar el vencimiento en el recorrido real. |
| D3 Fallos, parada y recuperación | PASS | Los escenarios de software y watchdog tienen pruebas de dominio y navegador. |
| D4 Caso de seguridad de software | PARTIAL | Hay pruebas del puente MC-32; falta cerrar la cobertura adversarial integrada de seguridad. |
| D5 FLEET multiorganización | PARTIAL | Hay organizaciones, asignaciones y cambio de contexto; falta el recorrido integral completo. |
| D6 Aislamiento e identidad | PARTIAL | Sesiones por perfil, autorización por organización, rol y embarcación, revocación y rechazos tienen cobertura; faltan combinaciones adversariales y expiración integrada. |
| D7 Embarcaciones y monitorización | PARTIAL | WATCH y FLEET muestran alertas e historial durante la vida del proceso; no hay persistencia duradera verificada. |
| D8 Facturación sintética | PARTIAL | El adaptador utiliza modelos MC-26 de suscripción, concesión y factura; pruebas de eventos, duplicados y recuperación no completan toda la matriz integrada solicitada. |
| D9 Solicitudes profesionales | PASS | La creación, evaluación y seguimiento de solicitudes ficticias están cubiertos en dominio y navegador. |
| D10 Compatibilidad y presupuestos | PARTIAL | MC-24 evalúa compatibilidad; MC-25 resuelve identidad y disponibilidad del candidato y restringe familia y bundle. La cotización sigue siendo condicional y no autoriza pedidos. Falta la cobertura integrada completa. |
| D11 Autorización e historial profesional | PARTIAL | Se comprueban rol, propiedad, asignación y revocación; leads y auditoría residen en memoria y no se ha probado su recuperación tras reinicio. |
| D12 Contratos MC-32 | PARTIAL | Los contratos y rutas simuladas tienen regresión; faltan casos adversariales integrados del recorrido completo. |
| D13 Recorrido integral | PASS | Chromium recorre las nueve familias, factura bajo MC-26, rechaza replay y embarcación ajena, provoca y recupera un fallo PILOT, rechaza una promoción de SKU forjada y recupera la cotización condicional tras recargar y autenticarse. |
| D14 Dominio y adversariales | PARTIAL | Pasan 55 pruebas MC-35, incluida una mutación MC-25; no se han demostrado todos los casos adversariales cruzados exigidos. |
| D15 Navegador E2E | PASS | Pasan 28 pruebas Chromium MC-35, incluidas selección de candidato, concurrencia de facturación y recorrido integrado. |
| D16 UX, accesibilidad y localización | PARTIAL | Las suites incluyen comprobaciones de accesibilidad y tamaños de pantalla; no se afirma cobertura exhaustiva de todos los estados. |
| D17 Regresión aplicable | PARTIAL | Los controles indicados abajo pasan; la matriz completa, incluido el recorrido adversarial integral, no está cerrada. |
| D18 Exclusiones de demo | PASS_DEMO_SCOPE | Hardware, actuación real, parada física, certificación, pruebas de mar, clearance de marca, pagos reales y aprobación comercial externa quedan fuera de la demo. No se afirma que se hayan realizado. |

## Identidad y gobernanza

El servidor emite sesiones sintéticas de duración limitada después de validar credenciales configuradas fuera del navegador. Las acciones de FLEET, solicitudes, embarcaciones y simulación comprueban la sesión y el alcance aplicable; cerrar sesión revoca el acceso. No son credenciales de clientes ni OAuth de producción. La prueba de expiración y la matriz adversarial integrada siguen pendientes.

La telemetría publicada conserva su hora de recepción. La prueba de identidad verifica que un bootstrap anónimo no la sobrescribe; una mutación deliberada que reintrodujo esa publicación hizo fallar la prueba y fue retirada. El código restaurado volvió a pasar.

El límite de gobernanza profesional reutiliza `sku-identity.ts` y `sku-readiness.ts` de MC-25 y el configurador MC-24. Un candidato debe pertenecer a la familia y al bundle evaluado; los resultados muestran identidad, restricciones, requisitos pendientes y estado condicional. La prueba de mutación elimina temporalmente el control de familia y demuestra que la aserción detecta el defecto. Esto no acredita por sí solo la integración completa en todos los consumidores comerciales.

El adaptador de facturación reutiliza `subscription.ts` e `invoice.ts` de MC-26 con concesiones y facturas de prueba. La identidad de la suscripción se mantiene al renovar y recuperar; una prueba envía peticiones concurrentes al servidor y verifica un único efecto. Los importes son sintéticos y no existe emisión comercial ni cobro real. La cobertura no demuestra todas las combinaciones de propagación de derechos solicitadas.

## Historial y persistencia

El encargo MC-35 original exige historial de comandos, actividad de flota, alertas por organización, facturación y auditoría profesional, sin especificar persistencia tras reinicio. PILOT, facturación, alertas, solicitudes y auditoría usan memoria del proceso; se pierden al reiniciar. Las pruebas recuperan actividad profesional, factura y alerta PILOT tras recargar y autenticarse de nuevo, mientras continúa el mismo proceso. No se ha demostrado la recuperación de todos los historiales ni se declara un PASS de almacenamiento duradero.

## Verificación comunicada

| Comprobación | Resultado |
| --- | --- |
| MC-35 dominio (`npm run test:mc35`) | 55/55 |
| MC-35 Chromium (`npm run test:mc35:e2e`) | 28/28 |
| MC-33 dominio / Chromium | 50/50 / 16/16 |
| MC-34 dominio / Chromium | 28/28 / 12/12 |
| Contratos MC-32 | 49/49 |
| MC-25 unitarias / mutación | 58/58 / 1/1 |
| MC-26 unitarias | 24/24 |
| Build, typecheck, i18n, comercio, SEO, backup y formato | PASS |
| Catálogo Chromium (`MAREA_LANDING_PREVIEW_PORT=4329`, `npx playwright test -c playwright.catalog.config.ts`) | 140/140 |
| E2E público (`npm run test:e2e`) | 15/15 |
| Recarga de solicitud profesional (`npx playwright test -c playwright.mc35.config.ts --grep 'professional intake uses'`) | 1/1 |

El comando de catálogo con el puerto predeterminado 4302 terminó antes de ejecutar pruebas porque el servidor salió durante el arranque. La repetición utilizó el puerto alternativo 4329 y superó las 140 pruebas. No hay un script `lint` definido en `package.json`.

Estos resultados no sustituyen las pruebas nuevas que faltan ni prueban persistencia. Las pruebas de navegador incluyen verificaciones de accesibilidad y respuesta a distintos anchos; no equivalen a una auditoría exhaustiva.

## Handoff

1. Completar pruebas de expiración y la matriz adversarial cruzada de identidad, gobernanza y facturación, verificando ausencia de mutación y recuperación del estado legítimo.
2. Completar la verificación de recuperación tras recarga para los historiales restantes. Decidir e implementar almacenamiento duradero solo si se establece ese requisito.
3. Completar la cobertura de compatibilidad y consumidores comerciales MC-25, y verificar idempotencia, reconciliación y propagación de derechos MC-26 en el consumidor real.
4. Repetir los controles afectados sobre el estado final y reevaluar D1–D17 antes de decidir la aceptación de MC-35 o iniciar MC-36.
