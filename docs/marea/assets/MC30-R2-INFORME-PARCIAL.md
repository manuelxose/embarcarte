# MC-30-R2 — informe interno parcial

Fecha: 2026-11-09. Rama: `codex/marea-mc30-product-visuals`; base: `cad6a78`.

**MC30_INTERNAL_IMPLEMENTATION = PARTIAL**

**MC30_VERDICT = PARTIAL**

Se conservó el trabajo AIS previo mediante una copia del diff y del SVG en
`C:/Users/Admin/Documents/workspace/mc30-recovery-20261109/`. Se añadieron ocho
SVG originales y se integraron junto al AIS y los tres activos MC-29 existentes
en `/internal/assets`. El manifiesto registra 12 archivos con sus huellas y
metadatos ES/EN; todos siguen `REVIEW_PENDING`. Son conceptos internos, sin
autorización de publicación, indexación ni despliegue.

La revisión independiente renderizó los nueve conceptos a 320 px y detectó
ausencia de límites visibles en AIS, PILOT y FLEET. Se añadieron etiquetas y
explicaciones estructuradas bilingües; la re-revisión confirmó la mitigación
en la página integrada. El texto dentro del AIS sigue siendo pequeño en móvil:
depende del equivalente HTML y no se acepta para uso autónomo. La revisión no
constituye una aceptación completa de ingeniería marina, derechos o seguridad.

## Evidencia ejecutada

- Inventario y controles existentes: `node --test scripts/check-mc29-assets.test.mjs`, 13/13, salida 0; 12 archivos con tamaño y SHA-256 verificados.
- Vista integrada: `npx playwright test -c playwright.landing.config.ts e2e/landing/assets-mc30.spec.ts`, 4/4, salida 0, a 320, 390, 768 y 1440 px. Doce imágenes cargadas, sin desbordamiento horizontal ni infracciones graves/críticas de axe. Las capturas están en `C:/Users/Admin/Documents/workspace/mc30-recovery-20261109/assets-{320,390,768,1440}.png`.
- Build Angular de preview y build de producción: salida 0; producción prerenderizó 96 rutas. El build público copia `public/`; el preview copia `preview/landing/assets` a `mc29-assets`. De 330 archivos emitidos en producción, ninguno coincide por SHA-256 con los SVG conceptuales. La búsqueda de referencias y rutas internas en HTML, JS, MJS y XML emitidos no encontró coincidencias. El servidor de preview escucha en loopback, valida Host y añade noindex.
- `npm run test:i18n`, `npm run test:seo`, `npm run test:commerce`: salida 0. `npm run test:mc22:unit`: 70/70, salida 0.
- `npm run test:mc22:e2e`: 84/84 en Chromium, salida 0, incluyendo SSR, aislamiento y accesibilidad automatizada del catálogo.
- `npm run test:mc22`: 55/56, salida 1: MC20-32 exige el alcance histórico de MC-20 y señala archivos posteriores de MC-29/30. No se modificó el gate histórico.
- `npx tsc --noEmit -p preview/landing/tsconfig.json`: salida 1 por TS2354, no encuentra `tslib` en `src/app/marea-design-system/core/i18n.ts`; la compilación Angular de preview sí terminó correctamente.
- `npm run test:performance`: salida 0; mide páginas públicas existentes, no sustituye una medición de rendimiento de la vista nueva ni establece umbrales.

## Pendiente para cierre y relevo MC-31

- Completar un registro estructurado de relaciones y controles negativos que contrasten cada relación visual con los contratos canónicos. Las pruebas actuales verifican inventario, identidad y metadatos, no la semántica completa ni todos los casos adversariales solicitados.
- Completar una auditoría independiente integral de ingeniería marina, derechos, integración y aislamiento, y volver a revisar el resultado final. No declarar ACCEPTED antes de disponer de evidencia.
- Medir LCP y bytes en la vista visual real; revisar legibilidad de todos los detalles, lector de pantalla y accesibilidad manual. Las pruebas automáticas no demuestran conformidad WCAG.
- Resolver el error independiente de TypeScript. La prueba histórica MC20-32 requiere una decisión explícita sobre su alcance.
- Graphify está instalado pero `graphify-out/graph.json` no existe en este worktree; actualización incremental no ejecutada. No se generó un grafo nuevo.
- DeepSeek Harness existe, pero el intento de inspeccionar el perfil desktop mediante `dsh --profile desktop --dump-config` terminó con salida 1: el perfil está gestionado exclusivamente por la aplicación Electron. No se verificó AgentTeams mediante esa vía; se usaron contextos de agentes disponibles, sin atribuirles una aprobación global.
- Derechos externos, licencias y autorizaciones de publicación siguen bloqueados. No iniciar MC-31 hasta que se tome la decisión correspondiente sobre estos pendientes.
