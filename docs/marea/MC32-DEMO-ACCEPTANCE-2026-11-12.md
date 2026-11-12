# MC-32: evaluación de la demo — 12 de noviembre de 2026

**Resultado: FAIL.** La demo no alcanza todavía todos los requisitos software solicitados. Los resultados siguientes no convierten las exclusiones de la demo en verificaciones físicas o legales.

- D1, D3, D5, D6, D12 y D13: **PARTIAL**. Hay contratos y flujos simulados ejecutables, pero no se ha demostrado para cada familia la matriz completa de validación, consumidor, autorización, rechazo, invariancia y recuperación. La autenticación de comandos usa HMAC por petición; no se ha integrado una sesión de comandos compartida y versionada. Identidad, capacidades, sesión y autorización carecen de cobertura contractual autónoma completa.
- D2: separación de aplicación, simulador y almacenamiento ejercitada en pruebas aisladas.
- D4: las pruebas de ingestión ejercitan SQLite, repetición, concurrencia, reinicio y rollback; los nonces del simulador están limitados a su instancia.
- D7: hay pruebas de seguridad simulada, pero no se ha demostrado aquí la matriz completa exigida de eventos y transiciones.
- D8 y las partes físicas, de aprovisionamiento de producción, comerciales y legales de D3–D11: **PASS_DEMO_SCOPE**, exclusiones aceptadas por el usuario, no pruebas realizadas.
- D10 y D11: inventarios npm y auditorías de producción comprobados; las advertencias de desarrollo se clasifican en `compliance/MC32-DEMO-DEPENDENCY-AUDIT.md`.
- D14: **WAIVED_BY_USER**.

## Evidencia ejecutada

- Embarcarte: `npm run typecheck`, `build`, `test:i18n`, `test:commerce`, `test:seo`, `test:backup`, `format:check` y `test:e2e` finalizaron con código 0; navegador 15/15. Las pruebas `scripts/mc32-*.test.mjs` pasaron 48/48.
- Open Marine: `npm run test:mc32:cross`, `build`, `lint` y `npm test` finalizaron con código 0. La integración cruzada pasó 4/4, incluida la comparación de huella y distribución. Lint informó 347 avisos y cero errores; la compilación de pruebas de interfaz informó avisos. Las pruebas HIL no forman parte de esta aceptación.
- Se rechazaron errores de seguridad incompatibles con la acción, solicitudes manipuladas, firma inválida, operación física no admitida y repetición, con comprobaciones de estado y restauración en los casos añadidos.
- `npm audit --omit=dev` informó cero vulnerabilidades en ambos repositorios; los inventarios npm y las pruebas de cadena de suministro pasaron según el registro técnico.

Los resultados describen el código y las pruebas ejecutados en esta evaluación. No se ha verificado la totalidad de las doce familias ni la matriz adversaria requerida; faltan esos cambios y su regresión antes de declarar aceptación.

```
MC32_DEMO_IMPLEMENTATION = PARTIAL
MC32_INTERNAL_IMPLEMENTATION = PARTIAL
MC32_DEMO_ACCEPTANCE = FAIL
MC33_DEMO_READY = false
```
