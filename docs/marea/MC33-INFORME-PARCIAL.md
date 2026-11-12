# MC-33 — informe de ejecución parcial

**Histórico:** este informe describe el incremento `a4b67a2`; la continuación y su evidencia se registran en `MC33-DEMO-ACEPTACION.md`.

Fecha: 12 de noviembre de 2026. Ámbito: demostración interna de software; no sirve para navegar.

La vista `internal/demo` integra NAV, AIS de solo recepción y WEATHER con datos sintéticos, puntos de ruta guardados por embarcación, escenarios y cambio ES/EN. El esquema es original y no es una carta náutica. El servidor de preview permanece limitado a loopback y no indexable.

El rumbo y la velocidad se obtienen mediante el consumidor de pruebas MC-32, con una credencial y sesión sintéticas verificadas en servidor. El endpoint produce únicamente muestras fijas; si no puede verificar o admitirlas, devuelve 503 y la interfaz deja ambas medidas sin valor. La posición, AIS y WEATHER usan contratos sintéticos MC-33 separados: su comprobación local de identidad declarada no es autenticación MC-32. El adaptador MC-32 crea una sesión de vida breve por consulta; no hay todavía una sesión autenticada compartida y persistente para los tres productos.

Las rutas guardadas se conservan en localStorage. La pestaña ya cargada sigue funcionando al desconectar la red; los datos que permanecen en memoria se marcan como antiguos. No se ha implementado el arranque de la aplicación sin conexión ni una caché persistente de forecasts. Recuperar el escenario normal restaura las muestras aceptadas de referencia; no demuestra una actualización externa de GNSS, AIS o meteorología.

| Dimensión | Estado | Evidencia / pendiente |
| --- | --- | --- |
| D1 NAV | PARTIAL | Posición sintética, rumbo y velocidad MC-32, mapa y controles; falta admisión autenticada de posición y escenarios completos. |
| D2 Rutas | PASS | CRUD, validación y guardado local comprobados en navegador. |
| D3 GNSS y offline | PARTIAL | Pérdida, recuperación y desconexión en pestaña activa; sin arranque offline ni renovación GNSS autenticada. |
| D4 AIS | PARTIAL | Selección, mapa, pérdida y solo recepción; falta fuente autenticada y trayectoria completa de actualización. |
| D5 AIS procedencia | PARTIAL | Fuentes y fechas sintéticas, validador de mutaciones; la identidad declarada no es autenticación. |
| D6 WEATHER | PARTIAL | Periodos, viento, fuente y fecha sintéticos; falta integración autenticada y trayectoria completa de actualización. |
| D7 WEATHER caducidad | PARTIAL | Escenarios visibles de caducidad y ausencia; falta verificar todos los defectos contra la ruta completa de interfaz. |
| D8 Sesión compartida | PARTIAL | Una embarcación y estado compartido; sesión MC-32 efímera solo para rumbo y velocidad. |
| D9 Contrato MC-32 | PARTIAL | Consumidor real y pruebas cruzadas para rumbo/velocidad; MC-32 no define posición, AIS ni pronósticos. |
| D10 Adversarias | PARTIAL | Validadores y algunos consumidores tienen controles negativos y recuperación; no se cubre toda la matriz mediante la ruta integrada. |
| D11 Navegador | PARTIAL | Viajes automatizados MC-33 y navegador público; no se ha cubierto la totalidad de la matriz solicitada. |
| D12 Responsive y accesibilidad | PARTIAL | Axe y ausencia de desbordamiento a 320, 390, 768 y 1440 px; falta auditoría completa de teclado y lector de pantalla. |
| D13 Regresión | PARTIAL | Se han ejecutado las suites indicadas abajo; falta la totalidad de gates aplicables. |
| D14 Aceptación integrada | PARTIAL | Las tres vistas funcionan juntas; las limitaciones anteriores impiden la aceptación completa. |

## Verificación ejecutada

- `npm run test:mc33`: 39 pruebas aprobadas.
- `npm run test:mc33:e2e`: 10 pruebas aprobadas, incluidas capturas en las cuatro anchuras y Axe WCAG 2 A/AA.
- `npm run typecheck`, `npm run build:landing:preview` y `npm run build`: aprobados.
- `npm run test:i18n`, `npm run test:seo`, `npm run test:commerce`: aprobados después de generar el build público.
- `npm run test:e2e`: 15 pruebas aprobadas.
- `npm run test:mc20:unit`: 72 pruebas aprobadas; validador MC-20/21/22: 56/56 sin sobrescribir evidencia histórica; `test:mc26:unit`: 24; `node --test scripts/mc32-*.test.mjs`: 49.
- En Open Marine, `test:mc32:cross` con `MC32_EMBARCARTE_PATH` apuntando a este worktree: 7 pruebas aprobadas, incluida la comparación de distribución compilada.
- `npm audit --omit=dev`: cero vulnerabilidades. `npm run test:backup` y `npm run format:check`: aprobados; el formato incluyó archivos heredados que fallaban.

Las capturas se guardaron bajo `test-results/mc33-<ancho>-<módulo>.png` durante la ejecución y son artefactos locales no versionados. El puerto estándar 4302 estaba ocupado; los tests MC-33 usan 4313 sin modificar el otro proceso.

## Exclusiones y decisión

HARDWARE = PASS_DEMO_SCOPE; PHYSICAL_CERTIFICATION = PASS_DEMO_SCOPE; SEA_TRIALS = PASS_DEMO_SCOPE; COMMERCIAL_LEGAL_CLEARANCE = PASS_DEMO_SCOPE; PRODUCTION_IDENTITY = PASS_DEMO_SCOPE. Estas exclusiones no son verificaciones físicas ni legales. INDEPENDENT_AI_REVIEW = WAIVED_BY_USER.

```
MC33_DEMO_IMPLEMENTATION = PARTIAL
MC33_INTERNAL_IMPLEMENTATION = PARTIAL
MC33_DEMO_ACCEPTANCE = PARTIAL
MC34_DEMO_READY = false
```

## Continuación hacia MC-34

Antes de aceptar MC-33: definir y verificar la identidad y sesión comunes para posiciones, AIS y pronósticos sin presentar los contratos sintéticos como MC-32; integrar nuevas observaciones y recuperación a través de esas fronteras; completar las mutaciones en consumidores reales, arranque y recuperación offline, pruebas de teclado/lector de pantalla y regresiones pendientes. No iniciar MC-34 hasta que la matriz se vuelva a ejecutar con evidencia suficiente.
