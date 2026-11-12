# MC-33 — demostración interna NAV, AIS y WEATHER

Evaluación del 12 de noviembre de 2026. Este informe sustituye la evaluación parcial de `MC33-INFORME-PARCIAL.md` para la demostración de software. Los datos, el mapa y las identidades son sintéticos: no son una carta ni una fuente de navegación real.

## Resultado y alcance

La ruta interna `http://127.0.0.1:4313/internal/demo` muestra una embarcación compartida en NAV, AIS y WEATHER. NAV permite editar y guardar una ruta; AIS muestra objetivos de solo recepción y WEATHER permite recorrer periodos de viento. La pérdida y recuperación GNSS, antigüedad y pérdida AIS, caducidad meteorológica y desconexión se pueden reproducir desde el selector. El reloj de simulación controla las edades; cuando avanza, los datos afectados dejan de presentarse como actuales.

El servidor de preview emite y admite las cuatro familias en una sesión sintética MC-33 firmada, con identidad de embarcación, dispositivo, fuente, capacidades, fechas y detección de repetición. El rumbo y la velocidad pasan además por la ingesta autenticada y el contrato compartido MC-32. La sesión MC-33 es una envoltura de demostración separada, no una ampliación del esquema MC-32 ni una identidad de producción. Una nueva consulta crea una nueva sesión sintética. El endpoint solo genera fixtures internos y falla de forma cerrada si el contrato o la ingesta no están disponibles.

Tras una visita conectada, el service worker de alcance `/internal/demo` conserva la aplicación necesaria para abrirla sin red. Las rutas se guardan por embarcación; una copia local de los datos sintéticos se muestra como antigua mientras no hay conexión. El service worker no almacena el endpoint de sesión ni páginas de catálogo. La primera preparación requiere conexión.

## Matriz de demostración

| Dimensión | Resultado | Evidencia |
| --- | --- | --- |
| D1 NAV | PASS | Interfaz, posición sintética, rumbo y velocidad admitidos, mapa esquemático y recorrido en Chromium. |
| D2 Rutas | PASS | Alta, edición, eliminación, validación y persistencia en la prueba NAV. |
| D3 GNSS/offline | PASS | Pérdida y recuperación, recarga realmente desconectada y reconexión en pruebas de navegador. |
| D4 AIS | PASS | Identidad, selección, detalle, posición y pérdida de objetivo; interfaz solo recepción. |
| D5 AIS procedencia | PASS | Fuente, fecha y antigüedad visibles; pruebas de fuente, versión, sesión, repetición y coordenadas. |
| D6 WEATHER | PASS | Área, fuente, emisión, validez, viento y selección de periodos sintéticos. |
| D7 WEATHER vigencia | PASS | Caducidad calculada con reloj controlado, ausencia, unidades inválidas y recuperación. |
| D8 Sesión compartida | PASS | Snapshot de cuatro familias asociado a una sesión MC-33; sustitución y cruce de embarcación rechazados. |
| D9 Compatibilidad MC-32 | PASS | Rumbo y velocidad cruzan el consumidor real; huella y distribución verificadas en prueba cruzada. |
| D10 Adversarias | PASS | 48 pruebas MC-33, mutaciones en sesión y consumidor, y rechazo/recuperación en navegador. |
| D11 Navegador | PASS | Recorrido completo integrado y pruebas de errores, 16 casos Chromium. |
| D12 Responsive/accesibilidad | PASS | 320, 390, 768 y 1440 px, Axe WCAG 2 A/AA, navegación por teclado y ES/EN. No se afirma una certificación WCAG. |
| D13 Regresiones | PASS | Comandos y límites detallados abajo; pruebas públicas previas corresponden al incremento anterior sin cambios en aplicación pública. |
| D14 Demostración integrada | PASS | Recorrido de ruta, AIS, WEATHER, pérdida y recuperación en una sesión de navegador. |

## Verificación

- `npm run test:mc33`: 48/48; incluye identidad, firma, sustitución de sesión, unidades, fechas, duplicados, aislamiento, recuperación y conservación del estado.
- `playwright test -c playwright.mc33.config.ts`: 16/16, incluida la visita offline real, errores de snapshot, respuesta tardía, teclado y el recorrido completo. Las capturas locales se generaron en `test-results/mc33-<ancho>-<módulo>.png`; se inspeccionaron NAV de escritorio y WEATHER móvil.
- `npm run typecheck`, `npm run build:landing:preview` y `npm run build`: PASS. El build público generó 96 rutas prerenderizadas y mostró avisos de dependencias CommonJS ya existentes.
- `test:i18n`, `test:seo`, `test:commerce`, `test:mc26:unit` (24/24) y `scripts/mc32-*.test.mjs` (49/49): PASS. Validador MC-20/21/22: 56/56 sin sobrescribir evidencia histórica; las pruebas unitarias MC-20 pasaron 72/72 en el incremento previo.
- `test:mc32:cross` en Open Marine con `MC32_EMBARCARTE_PATH` apuntando a este worktree: 7/7, incluida la distribución compilada. La suite pública Chromium pasó 15/15 en el incremento previo. `test:backup`, `format:check` y `npm audit --omit=dev` pasaron en ese incremento; sin dependencias nuevas. No existe script `lint` en este proyecto.

## Exclusiones y entrega posterior

HARDWARE = PASS_DEMO_SCOPE; PHYSICAL_CERTIFICATION = PASS_DEMO_SCOPE; SEA_TRIALS = PASS_DEMO_SCOPE; COMMERCIAL_LEGAL_CLEARANCE = PASS_DEMO_SCOPE; PRODUCTION_IDENTITY = PASS_DEMO_SCOPE. Son exclusiones de esta demo, no verificaciones físicas ni legales. INDEPENDENT_AI_REVIEW = WAIVED_BY_USER.

Para reproducir la vista, ejecutar `npm run build:landing:preview` y arrancar el servidor con `MAREA_LANDING_PREVIEW_PORT=4313` desde este worktree. La frontera MC-32 usa por defecto el worktree hermano `open-marine-mc32`; puede seleccionarse con `MC32_OPEN_MARINE_PATH`. Si falta o no coincide la huella, la interfaz no fabrica datos. No publicar ni usar esta vista para gobierno de embarcaciones.

Handoff MC-34: conservar los límites de demo, las pruebas MC-33 y la separación entre sesión sintética MC-33, contratos MC-32 y datos sin certificación. No interpretar este resultado como autorización comercial o de hardware.

```
MC33_DEMO_IMPLEMENTATION = PASS
MC33_INTERNAL_IMPLEMENTATION = PASS_INTERNAL_SCOPE
MC33_DEMO_ACCEPTANCE = PASS
MC34_DEMO_READY = true
```
