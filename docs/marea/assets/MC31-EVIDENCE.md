# MC-31 — evidencia de trabajo interno

## Verificación adicional del 10 de noviembre de 2026

Estado: **PARTIAL**. Se cambió la vista previa para cargar sus componentes por ruta; no se modificaron los presupuestos. El build optimizado del preview pasó de los 826,42 kB iniciales registrados anteriormente a 278,22 kB (aviso: 600 kB). El catálogo (314,09 kB), la landing (153,71 kB) y los activos (20,55 kB) se cargan como chunks diferidos. El total inicial incluye CSS; no equivale al tráfico total de cada ruta.

En el árbol con ese cambio: build público y preview, TypeScript, MC-20, MC-30 (37/37), i18n, commerce, SEO, backup y formato pasaron. Las pruebas visuales, de accesibilidad automatizada y rendimiento MC-30/31 pasaron 11/11; las 56 referencias coincidieron. La medición local de desarrollo obtuvo LCP de 136 ms a 390 px y 108 ms a 1440 px, con CLS 0; no son datos de campo.

Playwright: 15/15 pruebas públicas y 84/84 de catálogo pasaron sobre el build actualizado.

Un auditor independiente examinó los tres SVG y sus capturas a 320, 390, 768 y 1440 px, revisó el diff de rutas y repitió MC-30 y las 11 pruebas visuales. No detectó un defecto en el cambio de rutas. Las tres correcciones visuales históricas siguen cerradas; el texto dentro de los SVG es pequeño en móvil y la información principal figura en HTML. El auditor mantiene abierto **MC31-AUD-01 (MAJOR)**: faltan contratos de relaciones y mutaciones específicas ligadas a los tres activos MC-31; los controles existentes no prueban suficientemente identidad, evidencia, estado y etiquetas por activo. No existe aceptación independiente global.

Siguen pendientes la validación adversarial específica, la revisión humana marina, la revisión manual con lector de pantalla y la comprobación dinámica HTTP; no se han concedido las autorizaciones externas. No se afirma aceptación interna ni preparación de MC-32.

Estado: **PARTIAL**. Base: `96834ec897cccf60b750324614d07975a66d7397`. Este registro describe pruebas sobre el árbol de trabajo, no una aprobación de publicación.

## Activos y revisión

Los tres SVG y sus hashes, dimensiones, procedencia y textos alternativos constan en `manifest/MC-29-ASSETS.json`. La composición editorial incluye el SVG y el HTML editable `preview/landing/asset-preview.ts#mc31-campaign`. Los tres registros permanecen `REVIEW_PENDING`.

Un auditor independiente revisó los SVG, los cambios semánticos de la vista previa y las capturas MC-31 a 320, 390, 768 y 1440 px. Señaló y volvió a revisar la corrección de bandas vacías, el idioma de las imágenes y la composición editorial; confirmó que la captura de 320 px regenerada contiene el gráfico actualizado. Aceptó esos cierres visuales concretos, sin conceder una aceptación global ni sustituir la revisión humana marina. La revisión semántica del archivo de preview correspondió al SHA-256 `5e6c2b759c685812d92210f5dcdbb6038d71ae335471e0714e576d630c217e78`. El auditor ejecutó independientemente `npm run test:mc30`: 35/35 PASS. Posteriormente la sesión del auditor terminó por límite de uso; la revisión final completa queda pendiente.

## Pruebas ejecutadas

- `npm run build`: PASS, 96 rutas prerenderizadas; avisos existentes de dependencias CommonJS.
- `npm run build:landing:preview`: PASS. El proyecto de preview es separado del build público.
- `npx ng build marea-landing-preview --configuration production --output-path dist/marea-landing-preview-production`: PASS con aviso de presupuesto: 826,42 kB iniciales frente a 600 kB de aviso y 1,2 MB de error.
- `npm run test:mc30`: 37/37 PASS, incluidos integridad y hash de 15 SVG, casos adversariales heredados y pruebas de afirmaciones no admitidas en texto HTML, SVG y metadatos. La revisión independiente ejecutó la versión anterior con 35 pruebas.
- `npm run test:mc20`: 56/56 PASS después de incorporar los archivos MC-31 concretos al ámbito de integración. `npm run test:mc20:unit`: 71/71 PASS; MC-21 y MC-22 usan esos mismos comandos.
- `npx playwright test -c playwright.catalog.config.ts`: 84/84 PASS.
- `npm run test:e2e`: 15/15 PASS después de excluir del runner público la suite de catálogo interno, que tiene su propio servidor y configuración. Una ejecución anterior se interrumpió al detectar que estaba ejecutando el catálogo contra el servidor público.
- `npm run test:i18n`, `npm run test:commerce`, `npm run test:seo`, `npm run test:backup`: PASS tras el build público. SEO comprobó 101 URLs; backup verificó restauración e integridad.
- `npm run test:performance`: PASS; genera mediciones generales y no impone umbrales. No sustituye la medición de la vista MC-31.
- `npx playwright test -c playwright.landing.config.ts e2e/landing/assets-mc31-visual.spec.ts e2e/landing/assets-mc30.spec.ts e2e/landing/assets-mc31-performance.spec.ts`: 11/11 PASS. Chromium Playwright 1.64.1, Windows; 56 referencias de 14 experiencias en cuatro anchuras. Axe revisó WCAG 2 A/AA sin infracciones serious o critical en las cuatro anchuras; no equivale a conformidad completa.
- Mutación negativa: se ocultó temporalmente `#mc31-refit img` en la prueba de 320 px. Playwright terminó con código 1 y notificó 4.481 píxeles distintos en `mc31-refit-320.png`. Se retiró la mutación y la suite restaurada pasó. Se regeneró además explícitamente la referencia de campaña de 320 px tras detectar una imagen anterior; el auditor la inspeccionó.
- `npm run format:check`: PASS tras los ajustes del validador MC-20 y los tests de activos.
- `rtk bypass npx tsc --noEmit -p tsconfig.app.json --moduleResolution bundler` y el mismo comando con `-p preview/landing/tsconfig.json`: PASS. Las ejecuciones reescritas automáticamente por RTK informaron TS2354; la ejecución directa verifica que `tslib` 2.8.1 se resuelve correctamente.

## Rendimiento e aislamiento

En Chromium local sin limitación de red o CPU, `/internal/assets` registró, a 390 px, LCP 884 ms y CLS 0; a 1440 px, LCP 292 ms y CLS 0. En ambos casos hubo 17 recursos, 15 de activos y 2.490.643 bytes de transferencia registrados. Son mediciones de laboratorio del build de desarrollo, no una evaluación bajo condiciones móviles representativas. Los 15 SVG suman 24.961 bytes (4.878 bytes los tres MC-31), inferiores al objetivo de 400 kB y máximo de 600 kB para imágenes citado en `MC30-PREVIEW-PERFORMANCE.md`. El build optimizado supera el presupuesto de aviso de JavaScript inicial del preview; queda pendiente resolver o aceptar esa advertencia con evidencia.

El build público copia activos desde `public`, mientras que el proyecto separado de preview copia `preview/landing/assets`. La enumeración de 330 archivos de `dist/embarcarte` no encontró hashes iguales a los tres SVG; una búsqueda de sus nombres y rutas de preview no encontró referencias en ese árbol. SEO comprobó sitemap y metadatos públicos. El intento de iniciar un servidor público temporal para comprobar las URLs HTTP fue rechazado por la política de ejecución: **HTTP NOT_RUN**. La inspección de hashes no demuestra por sí sola aislamiento dinámico completo.

## Pendiente y autorizaciones

Quedan por completar la revisión final independiente del estado exacto, la revisión humana de ingeniería marina, la verificación adversarial específica de relaciones MC-31, la comprobación dinámica HTTP bloqueada, el contraste con presupuestos, la revisión manual de teclado y la prueba con lector de pantalla (**NOT_RUN**). Los controles de afirmaciones comprueban vocabulario conocido, no todas las formulaciones posibles. No hay evidencia para `PASS_INTERNAL_SCOPE`.

`TRADEMARK_LEGAL_CLEARANCE = NOT_GRANTED`; `MAREA_PUBLIC_USE = NO_GO`; `SOURCE_IP_CLEARANCE = NOT_CLEARED`; `LICENSING_RIGHTS_GRANTED = false`; `PRICE_APPROVED = NONE`; `COMMERCIAL_AVAILABILITY = NOT_FOR_SALE`; `PUBLICATION_AUTHORIZED = false`; `INDEXATION_AUTHORIZED = false`; `PRODUCTION_DEPLOYMENT = NOT_AUTHORIZED`.
