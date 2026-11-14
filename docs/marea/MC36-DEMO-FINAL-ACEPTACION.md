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

El arranque local y el reinicio por parada y nueva ejecución se describen en [MC36-DEMO-LOCAL.md](MC36-DEMO-LOCAL.md). El puente MC-32 conserva la comprobación de huellas; depende de la revisión compilada de Open Marine indicada allí. Los historiales viven en memoria y se pierden al reiniciar. No se ha demostrado un control único de reinicio desde la interfaz ni la repetición determinista de todos los dominios.

## Matriz del encargo

| Criterio                       | Estado          | Evidencia o trabajo pendiente                                                                                                   |
| ------------------------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| D1 Dependencias e hitos        | PARTIAL         | Base MC-35 y ascendencia MC-32–35 comprobadas; falta cerrar la ejecución completa en la revisión final.                         |
| D2 Nueve familias              | PARTIAL         | Recorrido integrado ampliado y pruebas de dominio; falta cerrar todas las etapas y escenarios solicitados.                      |
| D3 Canal profesional           | PARTIAL         | Recorrido integrado y controles MC-25 existentes; falta cierre de la suite completa.                                            |
| D4 Contexto compartido         | PARTIAL         | Selección y cabecera verificadas en navegador; la revocación se detecta periódicamente, no de forma instantánea.                |
| D5 Contrato MC-32              | PARTIAL         | 49 pruebas de contrato y preflight del puente ejecutados; falta cierre completo de integración en revisión final.               |
| D6 Identidad y aislamiento     | PARTIAL         | Pruebas de identidad existentes y tres pruebas focalizadas de contexto; falta cierre adversarial completo.                      |
| D7 Seguridad PILOT simulada    | PARTIAL         | Fallo, inhibición y recuperación ejercitados en navegador; no representa una función física.                                    |
| D8 Gobernanza y facturación    | PARTIAL         | Validadores y pruebas unitarias MC-25/26 ejecutados; falta consolidar todos los resultados finales.                             |
| D9 Recorrido integral          | PARTIAL         | Recorrido ampliado pasa de forma focalizada; falta demostrar todos los pasos literales y repetición tras reinicio.              |
| D10 Desconexión y recuperación | PARTIAL         | Se prueban fallos de sensores y GNSS; falta el cierre sistemático de offline y reinicio global.                                 |
| D11 Interfaz adaptable         | PARTIAL         | Pruebas existentes de anchuras y accesibilidad; falta inspección visual final y capturas actuales.                              |
| D12 Accesibilidad e i18n       | PARTIAL         | Paridad i18n y pruebas focalizadas; falta cierre completo de accesibilidad y navegación en revisión final.                      |
| D13 Build y regresión          | PARTIAL         | `npm run verify:mc36` pasó sobre `d14435d9621f99c32d22bfd9437127b034019e96`; falta ejecutarlo sobre los cambios posteriores.    |
| D14 Rendimiento y fiabilidad   | PARTIAL         | Demo interna y memoria medidas brevemente en laboratorio; faltan pruebas de historiales largos.                                 |
| D15 Release local              | PARTIAL         | Inicio, salud HTTP, login y parada probados; falta verificar repetición integral desde entorno limpio.                          |
| D16 Documentación              | PARTIAL         | Existe guía local; esta matriz no acredita los criterios aún pendientes.                                                        |
| D17 Exclusiones                | PASS_DEMO_SCOPE | Hardware, navegación real, ensayos de mar, certificación, marca, acuerdos, pagos y lanzamiento están excluidos, no completados. |

## Verificaciones observadas

Con Node 24.18.0, `npm ci` terminó con código 0 y señaló 18 vulnerabilidades moderadas en el conjunto completo de dependencias; `npm audit --omit=dev` informó cero vulnerabilidades de producción. El build SSR terminó con código 0 y prerenderizó 96 rutas. `npm run typecheck`, `test:mc33`, `test:mc34`, `test:mc35`, `test:mc25`, `test:mc26`, `test:i18n`, `test:commerce`, `test:seo`, `test:backup`, `test:mc25:unit`, `test:mc26:unit` y `test:mc22:unit` terminaron con código 0. `node --test scripts/mc32-*.test.mjs` pasó 49/49. Las pruebas focalizadas de contexto pasaron 3/3 y el recorrido integrado ampliado pasó 1/1.

Comercio, SEO y backup fallaron inicialmente porque el build SSR aún no existía; se repitieron después del build y pasaron. El primer recorrido integrado en la suite completa falló por un selector ambiguo frente al historial acumulado; tras corregirlo, `npx playwright test -c playwright.mc35.config.ts` pasó 31/31, incluidos los cuatro anchos y el recorrido integrado. `test:mc33:e2e` pasó 16/16 y `test:mc34:e2e` 12/12. El proyecto no define script `lint`. `npm run test:performance` terminó con código 0 y produjo mediciones de páginas públicas, sin umbrales; no demuestra el rendimiento de la demo interna. El ejecutor `npm run verify:mc36` guarda resultados automáticos en `.tmp/mc36/`; sus resultados no reemplazan la inspección humana ni esta matriz.

La primera ejecución de `verify:mc36` terminó con código 1 por ese fallo del selector. Sus demás etapas pasaron, incluidas catálogo 140/140, MC-25 15/15, MC-26 24/24 y E2E público 15/15. La cadena confinada MC-26 rechazó inicialmente los nuevos archivos MC-36 en la regla histórica de alcance; se añadieron cuatro rutas exactas y una prueba que sigue rechazando rutas ajenas. Después, `test:mc20:unit` pasó 73/73 y `test:mc26:confined` sus 9 etapas.

La segunda ejecución de `verify:mc36`, sobre `ed1553c325f1ab0c8f073ffe4e8a740d8e580038`, también terminó con código 1: MC-33 agotó una espera de inicio en una de 16 pruebas y MC-35 agotó el tiempo tras recargar en una de 31. Las demás etapas pasaron. La causa concreta del fallo de inicio MC-33 no quedó determinada; la traza fue sobrescrita por la siguiente suite. En MC-35 la captura mostraba NAV seleccionado tras el clic en PROFESSIONAL, compatible con un clic antes de hidratación; se añadió una espera y comprobación explícitas.

La repetición posterior de `npx playwright test -c playwright.mc33.config.ts` pasó 16/16; la de `npx playwright test -c playwright.mc35.config.ts` pasó 31/31 con la espera añadida. Esto no determina la causa del fallo intermitente MC-33. `npm run test:mc36:reset` pasó dos ciclos con proceso dedicado y contexto nuevo: comprueba factura y ruta modificadas, una medición SENSE, alertas y fallo PILOT, rechazo de sesión y token anteriores, estado inicial y conservación de otro contexto. No prueba un botón de reinicio ni una parada física.

La ejecución completa posterior `npm run verify:mc36`, sobre `d14435d9621f99c32d22bfd9437127b034019e96`, terminó con código 0: todas las etapas del ejecutor pasaron, incluidas MC-33 16/16, MC-34 12/12, MC-35 31/31, catálogo 140/140, MC-25 15/15, MC-26 24/24 y E2E público 15/15. El resultado legible por máquina y el resumen quedan en `.tmp/mc36/`, directorio local no versionado. Hay cambios posteriores de código y pruebas que requieren una nueva ejecución.

Para investigar el fallo intermitente previo, se repitió `npx playwright test -c playwright.mc33.config.ts` tres veces más: las tres ejecuciones terminaron con código 0. No se reprodujo el fallo, por lo que su causa sigue sin determinarse. Las suites MC-33 y MC-34 conservan ahora sus trazas en directorios separados.

Medición de laboratorio de la demo interna: servidor local dedicado, Chromium headless, 1440 × 900 y cinco contextos nuevos sin limitación de red. El tiempo hasta sesión lista fue 1978, 358, 230, 239 y 299 ms; mediana 299 ms. Hubo 14 solicitudes y 2.080.104 bytes de recursos transferidos por carga. No es una medición de campo ni una comparación antes/después. Las capturas de FLEET a 320 y 1440 px se inspeccionaron sin recortes aparentes y con desbordamiento horizontal medido de 0 px. Las capturas son temporales, no evidencia versionada.

Otra medición local con Chromium headless, contexto autenticado y 150 cambios de módulo registró, tras recolección de basura, un heap JS de 5.927.000, 6.942.120, 7.176.932 y 7.328.556 bytes a los 0, 50, 100 y 150 cambios. Los nodos DOM fueron 580/689/689/689 y los listeners 64/88/88/88; mediana de clic 34,2 ms y p95 50,2 ms. Es una sola ejecución corta, no una medición de INP ni prueba de presencia o ausencia de fugas. Los historiales largos no se han medido.

## Veredicto

`MC36_DEMO_ACCEPTANCE = PARTIAL` y `MAREA_DEMO_READY = false` mientras queden criterios sin evidencia completa. Se mantienen pendientes la aceptación integral, las capturas y revisión visual finales y la verificación del reinicio repetible de todos los dominios. La medición interna se limita al laboratorio descrito. No se presenta como preparada para producción.
