# MC-36: aceptación de la demo integrada

**Estado provisional: PARTIAL.** La aceptación final requiere completar y verificar las comprobaciones pendientes indicadas abajo. No se declara preparación para navegación, producto físico ni lanzamiento comercial.

## Base y alcance

- Rama: `codex/marea-mc36-final-demo-release`; base MC-35: `4a383b22a3f508fa37f94713b792e46c387a8217`.
- La revisión del código correspondiente a este informe es el commit que contiene este archivo. La ejecución de `git rev-parse HEAD` identifica su SHA; no se incluye aquí un SHA autorreferencial.
- La revisión independiente de IA está dispensada por el usuario: `INDEPENDENT_AI_REVIEW = WAIVED_BY_USER`; no se afirma que se haya realizado.
- No se encontró en el repositorio un contrato original MC-36 independiente. La matriz siguiente conserva los criterios D1–D17 del encargo recibido; no sustituye un contrato original que pudiera existir fuera del repositorio.

## Cambios y límites

La cabecera de la demo presenta organización y perfil sintéticos junto a la embarcación, usando el contexto autorizado existente. Una comprobación periódica limpia el contexto cuando el servidor rechaza la sesión y oculta la identidad mientras no puede comprobarse por un fallo de red. El intervalo es de cinco segundos más la latencia; los navegadores pueden retrasarlo en segundo plano. Las autorizaciones siguen ejecutándose en servidor.

La prueba integrada de Chromium amplía el recorrido previo de NAV, AIS, WEATHER, SENSE, HUB, DISPLAY, WATCH, PILOT, FLEET y canal profesional. Comprueba la propagación de medición, degradaciones y recuperación, aislamiento, facturación sintética y gobernanza. La información sintética no autoriza navegación ni transmisión AIS, actuación física o cobros reales.

| Familia o canal | Inventario de demo   | Evidencia principal                                                                              |
| --------------- | -------------------- | ------------------------------------------------------------------------------------------------ |
| NAV             | ACCEPTED_AND_WORKING | Ruta, posición y pérdida/recuperación GNSS en el viaje integrado.                                |
| AIS             | ACCEPTED_AND_WORKING | Blanco sintético compartido con NAV y estado de dato antiguo. Recepción simulada únicamente.     |
| WEATHER         | ACCEPTED_AND_WORKING | Periodos, caducidad y recuperación de previsión sintética identificada.                          |
| SENSE           | ACCEPTED_AND_WORKING | Medición sintética admitida y desconexión de fuente.                                             |
| HUB             | ACCEPTED_AND_WORKING | Admisión y distribución de la observación a DISPLAY y WATCH.                                     |
| DISPLAY         | ACCEPTED_AND_WORKING | Medición admitida y retirada del valor tras desconexión.                                         |
| WATCH           | ACCEPTED_AND_WORKING | Alerta, reconocimiento, fallo de entrega y recuperación.                                         |
| PILOT           | ACCEPTED_AND_WORKING | Supervisión, objetivo, inhibición, fallo y recuperación simulados.                               |
| FLEET           | ACCEPTED_AND_WORKING | Organización, embarcación, estado y facturación sintéticos con aislamiento.                      |
| PROFESSIONAL    | ACCEPTED_AND_WORKING | Solicitud, compatibilidad MC-24, gobernanza MC-25, borrador condicional y rechazo de transición. |

Estas clasificaciones se refieren exclusivamente a la demo verificada y no acreditan disponibilidad comercial ni uso a bordo.

El arranque local y el reinicio se describen en [MC36-DEMO-LOCAL.md](MC36-DEMO-LOCAL.md). El supervisor ofrece un control de terminal que reinicia su propio servidor y contexto Chromium; no expone un endpoint de reset. El puente MC-32 conserva la comprobación de huellas y depende de la revisión compilada de Open Marine indicada allí. Los historiales viven en memoria y se pierden al reiniciar. Una prueba ejecuta el recorrido completo dos veces con un reinicio real del supervisor entre ellas; no es una parada física.

## Matriz del encargo

| Criterio                       | Estado          | Evidencia o trabajo pendiente                                                                                                   |
| ------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| D1 Dependencias e hitos        | PASS            | Linaje MC-32–35, base MC-35 y gates de la revisión verificada.                                                                  |
| D2 Nueve familias              | PASS            | Recorrido integrado, dominio y regresiones MC-33–35 ejecutados.                                                                 |
| D3 Canal profesional           | PASS            | Solicitud, compatibilidad, borrador condicional, historial y rechazo de promoción forjada.                                      |
| D4 Contexto compartido         | PASS            | Organización, buque y perfil compartidos; revocación comprobada periódicamente, con latencia indicada.                          |
| D5 Contrato MC-32              | PASS            | 49 pruebas y preflight del puente con huella fijada.                                                                            |
| D6 Identidad y aislamiento     | PASS            | Pruebas de sesión, roles, organización, buque, facturación y datos ajenos.                                                      |
| D7 Seguridad PILOT simulada    | PASS            | Supervisión, inhibición, fallo y recuperación en simulación; sin actuación física.                                              |
| D8 Gobernanza y facturación    | PASS            | MC-25/26, replay, idempotencia y rechazo de candidatura no autorizada.                                                          |
| D9 Recorrido integral          | PASS            | Mismo recorrido completo ejecutado dos veces con reset real del supervisor entre ambas.                                         |
| D10 Desconexión y recuperación | PASS            | Pruebas de desconexión, offline, watchdog, sensores, GNSS y reinicio.                                                           |
| D11 Interfaz adaptable         | PARTIAL         | Axe y desbordamiento en cuatro anchuras para los módulos; inspección visual manual limitada a capturas representativas.         |
| D12 Accesibilidad e i18n       | PARTIAL         | Axe, teclado y ES/EN pasan; no se completó una revisión manual integral con lector de pantalla.                                 |
| D13 Build y regresión          | PASS            | `npm run verify:mc36` terminó con código 0 sobre `e1990a3d034d3e3de93894bbef6a9200b557ee6a`.                                    |
| D14 Rendimiento y fiabilidad   | PARTIAL         | Demo, memoria e historial de 1.000 eventos medidos; un fallo de inicio anterior no se reprodujo ni tuvo causa determinada.      |
| D15 Release local              | PARTIAL         | Supervisor, parada y dos recorridos tras reset probados; no se reconstruyó Open Marine desde cero en otro equipo.               |
| D16 Documentación              | PARTIAL         | Guía y matriz entregadas; no se localizó el contrato original MC-36 independiente para contrastar requisitos adicionales.       |
| D17 Exclusiones                | PASS_DEMO_SCOPE | Hardware, navegación real, ensayos de mar, certificación, marca, acuerdos, pagos y lanzamiento están excluidos, no completados. |

## Verificaciones observadas

Con Node 24.18.0, `npm ci` terminó con código 0 y señaló 18 vulnerabilidades moderadas en el conjunto completo de dependencias; `npm audit --omit=dev` informó cero vulnerabilidades de producción. El build SSR terminó con código 0 y prerenderizó 96 rutas. `npm run typecheck`, `test:mc33`, `test:mc34`, `test:mc35`, `test:mc25`, `test:mc26`, `test:i18n`, `test:commerce`, `test:seo`, `test:backup`, `test:mc25:unit`, `test:mc26:unit` y `test:mc22:unit` terminaron con código 0. `node --test scripts/mc32-*.test.mjs` pasó 49/49. Las pruebas focalizadas de contexto pasaron 3/3 y el recorrido integrado ampliado pasó 1/1.

Comercio, SEO y backup fallaron inicialmente porque el build SSR aún no existía; se repitieron después del build y pasaron. El primer recorrido integrado en la suite completa falló por un selector ambiguo frente al historial acumulado; tras corregirlo, `npx playwright test -c playwright.mc35.config.ts` pasó 31/31, incluidos los cuatro anchos y el recorrido integrado. `test:mc33:e2e` pasó 16/16 y `test:mc34:e2e` 12/12. El proyecto no define script `lint`. `npm run test:performance` terminó con código 0 y produjo mediciones de páginas públicas, sin umbrales; no demuestra el rendimiento de la demo interna. El ejecutor `npm run verify:mc36` guarda resultados automáticos en `.tmp/mc36/`; sus resultados no reemplazan la inspección humana ni esta matriz.

La primera ejecución de `verify:mc36` terminó con código 1 por ese fallo del selector. Sus demás etapas pasaron, incluidas catálogo 140/140, MC-25 15/15, MC-26 24/24 y E2E público 15/15. La cadena confinada MC-26 rechazó inicialmente los nuevos archivos MC-36 en la regla histórica de alcance; se añadieron cuatro rutas exactas y una prueba que sigue rechazando rutas ajenas. Después, `test:mc20:unit` pasó 73/73 y `test:mc26:confined` sus 9 etapas.

La segunda ejecución de `verify:mc36`, sobre `ed1553c325f1ab0c8f073ffe4e8a740d8e580038`, también terminó con código 1: MC-33 agotó una espera de inicio en una de 16 pruebas y MC-35 agotó el tiempo tras recargar en una de 31. Las demás etapas pasaron. La causa concreta del fallo de inicio MC-33 no quedó determinada; la traza fue sobrescrita por la siguiente suite. En MC-35 la captura mostraba NAV seleccionado tras el clic en PROFESSIONAL, compatible con un clic antes de hidratación; se añadió una espera y comprobación explícitas.

La repetición posterior de `npx playwright test -c playwright.mc33.config.ts` pasó 16/16; la de `npx playwright test -c playwright.mc35.config.ts` pasó 31/31 con la espera añadida. Esto no determina la causa del fallo intermitente MC-33. `npm run test:mc36:reset` pasó dos ciclos con proceso dedicado y contexto nuevo: comprueba factura y ruta modificadas, una medición SENSE, alertas y fallo PILOT, rechazo de sesión y token anteriores, estado inicial y conservación de otro contexto. No prueba un botón de reinicio ni una parada física.

La ejecución completa posterior `npm run verify:mc36`, sobre `d14435d9621f99c32d22bfd9437127b034019e96`, terminó con código 0: todas las etapas del ejecutor pasaron, incluidas MC-33 16/16, MC-34 12/12, MC-35 31/31, catálogo 140/140, MC-25 15/15, MC-26 24/24 y E2E público 15/15. El resultado legible por máquina y el resumen quedan en `.tmp/mc36/`, directorio local no versionado. Hay cambios posteriores de código y pruebas que requieren una nueva ejecución.

Para investigar el fallo intermitente previo, se repitió `npx playwright test -c playwright.mc33.config.ts` tres veces más: las tres ejecuciones terminaron con código 0. No se reprodujo el fallo, por lo que su causa sigue sin determinarse. Las suites MC-33 y MC-34 conservan ahora sus trazas en directorios separados.

La ejecución `npm run verify:mc36` sobre `0fd1ead53631a4637ea424454df7f288a9ff905d` terminó con código 0, incluidas las pruebas del supervisor y el contexto compartido. Después se ampliaron las aserciones del recorrido y se localizaron estados de FLEET y el escenario de instrumentos; esas modificaciones requieren la verificación de la revisión posterior. `npm run test:mc36:repeat` pasó ejecutando todo el recorrido, reiniciando el supervisor y ejecutándolo de nuevo. Se revisaron capturas representativas a [320](../../evidence/mc36/nav-320.png), [390](../../evidence/mc36/display-390.png), [768](../../evidence/mc36/fleet-768.png) y [1440 px](../../evidence/mc36/pilot-1440.png); las suites automatizadas comprueban además los módulos a las cuatro anchuras.

La ejecución final `npm run verify:mc36` sobre `e1990a3d034d3e3de93894bbef6a9200b557ee6a` terminó con código 0 y todas sus etapas PASS: MC-33 16/16, MC-34 12/12, MC-35 34/34, repetición integrada 1/1, catálogo 140/140, MC-25 15/15, MC-26 24/24 y E2E público 15/15. También pasaron TypeScript, builds, formato, reset, supervisor, dominios, MC-25/26, cadena confinada, comercio, i18n, SEO, backup, contratos MC-32 y auditoría de dependencias de producción. El resultado automático está en `.tmp/mc36/results.json`. La única modificación posterior es este informe.

Medición de laboratorio de la demo interna: servidor local dedicado, Chromium headless, 1440 × 900 y cinco contextos nuevos sin limitación de red. El tiempo hasta sesión lista fue 1978, 358, 230, 239 y 299 ms; mediana 299 ms. Hubo 14 solicitudes y 2.080.104 bytes de recursos transferidos por carga. No es una medición de campo ni una comparación antes/después. Las capturas de FLEET a 320 y 1440 px se inspeccionaron sin recortes aparentes y con desbordamiento horizontal medido de 0 px.

Otra medición local con Chromium headless, contexto autenticado y 150 cambios de módulo registró, tras recolección de basura, un heap JS de 5.927.000, 6.942.120, 7.176.932 y 7.328.556 bytes a los 0, 50, 100 y 150 cambios. Los nodos DOM fueron 580/689/689/689 y los listeners 64/88/88/88; mediana de clic 34,2 ms y p95 50,2 ms. Es una sola ejecución corta, no una medición de INP ni prueba de presencia o ausencia de fugas.

En Node 24.18.0, una medición aislada del dominio de facturación procesó 1.000 cambios de plan sintéticos: los bloques hasta 100/500/1.000 eventos promediaron 0,063/0,284/0,622 ms por evento y las respuestas serializadas ocuparon 6.518/30.918/61.419 bytes. El historial se conserva en memoria, se busca linealmente para detectar duplicados y se copia al responder; el crecimiento es esperable y no demuestra una fuga. Las alertas PILOT tienen límite de 4.096 entradas por historial. La medición no incluye HTTP ni operación prolongada.

Comando reproducible de esa medición, ejecutado en PowerShell desde el worktree:

```powershell
$code = @'
import { createMc35Billing } from './scripts/mc35-billing.mjs';
import { performance } from 'node:perf_hooks';
const billing = createMc35Billing(['SIM-ORG-A'], () => 1767225600000);
for (const [start, end] of [[0,100],[100,500],[500,1000]]) {
  global.gc(); const memory = process.memoryUsage().heapUsed; const time = performance.now();
  for (let i=start; i<end; i++) {
    const result = billing.change('SIM-ORG-A', {eventId:`measure-${i}`, type:'CHANGE_PLAN', version:i, plan:i%2?'SIM-DEMO':'SIM-EXTENDED'});
    if (result.error) throw new Error(`${i}: ${result.error}`);
  }
  const elapsed = performance.now()-time; global.gc(); const value=billing.read('SIM-ORG-A');
  console.log(JSON.stringify({events:value.events.length,batch:end-start,elapsedMs:+elapsed.toFixed(1),averageMs:+(elapsed/(end-start)).toFixed(3),heapDeltaBytes:process.memoryUsage().heapUsed-memory,serializedBytes:Buffer.byteLength(JSON.stringify(value))}));
}
'@
rtk bypass node --expose-gc --input-type=module -e $code
```

## Veredicto

`MC36_DEMO_ACCEPTANCE = PARTIAL` y `MAREA_DEMO_READY = false`: la batería automática pasa, pero no se ha localizado el contrato original MC-36 independiente, no se ha completado la inspección manual integral con lector de pantalla ni la reconstrucción de Open Marine desde cero en otro equipo, y sigue sin causa determinada el fallo intermitente de inicio observado anteriormente. La medición interna se limita al laboratorio descrito. No se presenta como preparada para producción.
