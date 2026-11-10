# MC-31 — paquete para revisión de ingeniería naval

Estado de aceptación humana: **NOT_VERIFIED**. Las relaciones son PROPOSED salvo la recepción AIS, DEFINED_NOT_TESTED; el registro `manifest/MC-31-RELATIONSHIPS.json` identifica las referencias a SVG, HTML ES/EN y fuentes. AIS y PILOT aparecen en el texto HTML y no se representan en el SVG. El control es determinista y no interpreta lenguaje libre. Los diagramas no prueban una instalación ni compatibilidad.

## Refit de velero — MR31-REFIT-001

- Archivo: `preview/landing/assets/mc31-sailing-refit-concept.svg`; SHA-256 `f4ff65356f061ab7d85c414381ddaf057fc3d4bfd05b83ac7f2149857666dc81`.
- Capturas de referencia: `e2e/landing/assets-mc31-visual.spec.ts-snapshots/mc31-refit-{320,390,768,1440}-chromium-win32.png`.
- Relaciones PROPOSED: sensores → HUB; HUB → pantalla; NAV → información de navegación; presentación ilustrativa → DISPLAY; operador → sistema de gobierno conceptual. AIS recibe emisiones en estado DEFINED_NOT_TESTED. Fuentes: `src/app/marea-catalog/content/hub.ts`, `src/app/marea-catalog/content/nav.ts`, `src/app/marea-catalog/content/ais.ts` y `docs/marea/catalog/MC22-TECHNICAL-FACTS-AND-LIMITATIONS.md`; catálogo: `docs/marea/catalog/data/catalog-projection.json`.
- Supuesto: flujo conceptual de datos; no representa cableado, emplazamiento, protocolos ni compatibilidad verificados. AIS es de solo recepción; PILOT exige supervisión y su seguridad está bloqueada. NAV → motor no está autorizado.
- Preguntas: ¿la direccionalidad y las zonas ilustradas pueden confundirse con una instalación aprobada? ¿Qué requisitos de aislamiento, cableado y compatibilidad faltan para una instalación concreta?

## Flujo profesional — MR31-WORKFLOW-001

- Archivo: `preview/landing/assets/mc31-installer-workflow-concept.svg`; SHA-256 `5b780edff13b982477865c597501d737b8247caf4561f97f4960efc60fcf8346`.
- Capturas: `e2e/landing/assets-mc31-visual.spec.ts-snapshots/mc31-workflow-{320,390,768,1440}-chromium-win32.png`.
- Relaciones PROPOSED: evaluación → análisis de compatibilidad; análisis de compatibilidad → revisión de evidencia. Fuente: `docs/marea/assets/MC31-SCOPE.md`.
- Supuesto: secuencia de evaluación conceptual; no existe aprobación de instalación, red aprobada ni servicio certificado. La preparación depende de las aprobaciones necesarias.
- Preguntas: ¿son suficientes los puntos de revisión y bloqueo? ¿Qué competencias y evidencias deben exigirse antes de cualquier instalación?

## Campaña editorial — MR31-CAMPAIGN-001

- Archivo: `preview/landing/assets/mc31-editorial-campaign-concept.svg`; SHA-256 `a913bc112fba6a15d57a324ef9b9d4edfa4c1e23ae5e31b9b31286e230ae8980`.
- Capturas: `e2e/landing/assets-mc31-visual.spec.ts-snapshots/mc31-campaign-{320,390,768,1440}-chromium-win32.png`.
- Relación PROPOSED: ilustración editorial → conversación. Fuente: `docs/marea/assets/MC31-SCOPE.md`.
- Supuesto: composición abstracta, sin datos reales de navegación, integración, disponibilidad ni lanzamiento. Publicación y marca pendientes de autorización legal.
- Preguntas: ¿el arco o la embarcación podrían interpretarse como datos reales, producto disponible o capacidad validada? ¿Son claras las limitaciones del concepto?

Prueba manual con lector de pantalla: **NOT_RUN**. Pruebas HTTP de aislamiento prohibidas: **NOT_RUN**. El clearance legal, la aceptación humana y la autorización de publicación permanecen pendientes.
