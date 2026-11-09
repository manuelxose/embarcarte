# MC-29 — entrega interna parcial

Estado: **PARTIAL**. Base: MC-18 `3490c0f71eb6eaa89588b7a6d75bb3b6066cd094`; el registro de la línea posterior declara dependencias MC-04, MC-17 y MC-18. MC-28 no es dependencia y no se incorpora. Rama local `codex/marea-mc29-asset-wave`.

## Alcance y archivos

La vista aislada `/internal/assets` muestra los tres SVG registrados en `manifest/MC-29-ASSETS.json`: el lockup provisional de MC-04 reutilizado y dos originales locales, `preview/landing/assets/corporate-horizon.svg` y `preview/landing/assets/ecosystem-concept.svg`. El manifiesto registra dimensiones, bytes, SHA-256, textos alternativos, origen y derechos pendientes. Son propuestas para revisión interna, no productos reales ni activos autorizados para publicación. El diagrama enumera las nueve familias sin afirmar conexiones verificadas; no constituye una arquitectura de integración completa. El horizonte es una ilustración esquemática y no satisface todavía la imagen corporativa completa solicitada.

La copia de imágenes se limita al proyecto de preview de MC-18; no se añaden archivos a `public/`, rutas públicas, sitemap ni metadatos OG. El servidor de preview existente escucha en loopback. Ningún activo se ha marcado aceptado; los derechos de publicación y la marca siguen pendientes.

## Evidencia

- `npm run build` y `npm run build:landing:preview`: salida 0; el build principal mostró avisos CommonJS existentes.
- `node --test scripts/check-mc29-assets.test.mjs`: 12 pruebas aprobadas, incluyendo errores de clasificación, dimensiones, hash, rutas, derechos e identificadores duplicados. El validador verifica los tres archivos, pero no interpreta semánticamente certificaciones y compara la integración del preview mediante texto, no una fuente única.
- `npm run test:i18n`, `test:commerce`, `test:seo`, `test:backup`, `test:e2e` y `format:check`: salida 0; E2E 15 pruebas. SMTP no configurado en pruebas; correos omitidos.
- `npm run test:performance`: salida 0 y mediciones en `artifacts/performance/m04-performance.json`; no establece umbrales y mide páginas existentes, no esta vista interna.
- Revisión independiente en Chromium: tres imágenes cargadas, HTTP 200 en loopback, escritorio 1440 y móvil 390 sin desbordamiento horizontal. La primera revisión detectó etiquetas fuera de círculos y texto pequeño; tras la corrección confirmó que las etiquetas caben en escritorio y que la lista y el aviso de la página son legibles en móvil, aunque el texto dentro del SVG sigue pequeño. Capturas temporales: `%TEMP%/mc29-corrected-desktop.png` y `%TEMP%/mc29-corrected-mobile.png`. El hero se mantiene pendiente por calidad y alcance.

## Bloqueos y continuación

La generación externa de imágenes permanece bloqueada: no se han verificado proveedor, condiciones de uso, modelo y coste, número aprobado, autorización escrita de gasto ni permiso de transmitir referencias. La existencia de una herramienta de generación no acredita estos requisitos. Falta producir y revisar las imágenes corporativas y derivados AVIF/WebP requeridos, un diagrama que explique relaciones respaldadas, pruebas completas de integración y afirmaciones del manifiesto, aceptación independiente, y revisión manual con tecnología de apoyo. No se afirma conformidad WCAG ni disponibilidad comercial. El lanzador DeepSeek existe, pero no se verificó una configuración de herramientas restringida para una revisión de solo lectura; se empleó revisión independiente disponible en esta sesión.

Para MC-30: conservar el manifiesto y los maestros internos como insumos no aprobados; resolver primero los bloqueos de derechos, generación, narrativa corporativa y arquitectura del ecosistema. MC-30 no se ha iniciado. No se ha publicado, desplegado, fusionado ni enviado ninguna rama remota.
