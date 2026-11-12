# MC-34 — informe parcial de demostración

Nota: este registro describe el primer incremento; véase MC34-DEMO-ACEPTACION.md para el estado posterior y las verificaciones actualizadas.

Estado: **PARTIAL**. MC34_DEMO_IMPLEMENTATION = PARTIAL; MC34_INTERNAL_IMPLEMENTATION = PARTIAL; MC34_DEMO_ACCEPTANCE = PARTIAL; MC35_DEMO_READY = false.

La base es MC-33 `b282bc5`, con MC-22 `6ad4fec` y MC-32 `a6c4171` como antecesores. La vista interna añade HUB, SENSE, DISPLAY y WATCH a la sesión MC-33. Una medición sintética local puede llegar de SENSE a HUB, DISPLAY y WATCH; WATCH permite reconocimiento y entrega local simulada. La validación local de SENSE no es autenticación ni admisión MC-32. Las observaciones de movimiento de MC-33 conservan su frontera MC-32 existente.

| Criterio | Estado          | Evidencia o trabajo pendiente                                                                                                                                      |
| -------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1–D8    | PARTIAL         | Interacciones iniciales, validación local, DISPLAY y alertas; faltan escenarios y comportamiento requerido completos.                                              |
| D9–D10   | PARTIAL         | Se usa identidad de sesión MC-33, pero SENSE/HUB no tienen admisión autenticada MC-32 ni se ha demostrado aislamiento completo.                                    |
| D11–D14  | PARTIAL         | Dos pruebas de navegador, incluida una ruta SENSE–DISPLAY–WATCH; faltan recorrido completo, escenarios adversariales, tamaños y accesibilidad.                     |
| D15      | PARTIAL         | Build de la vista previa, 48 pruebas MC-33, 3 pruebas de dominio MC-34 y 2 pruebas de navegador MC-34 aprobadas. Faltan las demás regresiones y gates solicitados. |
| D16      | PASS_DEMO_SCOPE | Hardware, ensayos físicos, certificación y derechos comerciales quedan fuera de la aceptación demo; no se han verificado.                                          |

Pendiente: los 17 escenarios deterministas y sus pruebas, validación de fronteras y sesión, recuperación y aislamiento completos, experiencia accesible y localizada completa, regresiones MC-22/MC-32 y demás comprobaciones solicitadas. No iniciar MC-35 hasta completar y verificar MC-34. No se ha realizado revisión independiente ni se afirma su aprobación.

El grafo no existía en el worktree aislado, por lo que no se actualizó. `npm ci` informó de 16 vulnerabilidades moderadas y scripts de instalación bloqueados; no se ha auditado su impacto.
