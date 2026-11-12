# MC-26 — Informe ejecutivo (ES)

**Hito:** MC-26/36 — Checkout, pagos, facturas y flujos de prueba de suscripciones (solo hosted/tokenized)
**Rama:** `feature/marea-mc26-checkout-payments`
**Base:** `6e7e6a052eb59d77ba748c3d3a08fce66fdbfcac` (HEAD verificado de MC-25)
**Fecha:** 2026-11-05
**Estado:** rama local, **sin push**, **sin merge**, sin despliegue ni publicación

---

## 1. Resumen

MC-26 ha construido el **dominio transaccional** de una futura ruta de compra y lo
ha ejercitado con fixtures sintéticos aislados. Todo el dominio es **fail-closed**:
la ruta real de pedido se rechaza para **todos** los objetos del catálogo, porque
MC-25 sigue siendo la única fuente de comercialización y hoy devuelve
`NOT_ORDERABLE` para las 26 ediciones y los 6 bundles.

Los cuatro contadores comerciales permanecen en cero:

```
REAL_ORDERS_CREATED            = 0
REAL_PAYMENTS_CAPTURED         = 0
REAL_INVOICES_ISSUED           = 0
REAL_SUBSCRIPTIONS_ACTIVATED   = 0
```

**No se ha conectado ningún proveedor de pagos, no se ha cobrado nada, no se ha
emitido ninguna factura legal y no se ha activado ninguna suscripción real.**

## 2. Dimensiones de aceptación (separadas a propósito)

| Dimensión | Resultado |
| --- | --- |
| D1 — Flujos de prueba implementados internamente | **CUMPLIDO** (ver §4) |
| D2 — Verificación real de sandbox de proveedor | **NO VERIFICADO** — no hay acuerdo de comerciante ni autorización de sandbox |
| D3 — Preparación comercial real | **NO PREPARADO** — 0 productos comprables |
| D4 — Autorización para emitir facturas | **NO AUTORIZADO** — sin entidad legal ni confirmación fiscal |
| D5 — Autorización para activar suscripciones | **NO AUTORIZADO** — sin contrato de facturación |

Una suite de pagos simulados en verde **no** demuestra preparación real de pagos.

## 3. Qué se ha construido

| Capa | Entregable |
| --- | --- |
| B | Motor de elegibilidad de checkout, con espacio de nombres `MC26-TESTONLY-` separado del catálogo real |
| C | Contrato de adaptador hosted/tokenized (solo interfaz) y adaptador de prueba determinista sin red |
| D | Máquina de estados de pago: 8 estados, 8 transiciones legales, registros inmutables |
| E | Ciclo de vida de factura con techo `DRAFT`; `LEGALLY_ISSUED` inalcanzable |
| F | Ciclo de vida de suscripción con techo de concesión sintética; `REAL_*` inalcanzables |
| G | Verificación de webhooks (firma, frescura, replay, idempotencia) y enrutado a conciliación |
| H | Auditoría y conciliación sobre un almacén de prueba en memoria |
| I | Pantalla interna `internal/catalog/payments` (ES/EN), solo loopback, noindex |
| J | Puertas externas: preservadas abiertas, ninguna cerrada |

## 4. Verificación ejecutada (evidencia real)

| Comprobación | Resultado |
| --- | --- |
| Runner confinado `node scripts/test.mjs` | **PASS — 9/9 etapas** |
| Validador MC-26 | **20/20** |
| Suite unitaria + adversarial | **24/24** (20 casos adversariales + controles negativos) |
| TypeScript (`run-tsc`) | **PASS** (ambos proyectos exit 0) |
| Build de producción Angular | **PASS** |
| Build de preview | **PASS** |
| Puerta de build con binding inválido | **PASS** — el binding inválido se rechaza |
| Aislamiento del bundle de producción | **206 ficheros, 0 símbolos de prueba de pago** |
| E2E catálogo completo | **140/140** |
| Suite unitaria heredada (MC-24/25/26 juntas) | **108/108** |
| Regresiones MC-20 / MC-22 / MC-23 / MC-24 / MC-25 | 56/56 · 56/56 · 15/15 · 13/13 · 20/20 |
| Deriva de generador (`check:mc25:data`) | **PASS** — sin deriva |

Accesibilidad automatizada: axe informa **0 incidencias críticas o graves** en ES
y EN, sin desbordamiento horizontal a 1440/768/390/320 px. La prueba **manual con
lector de pantalla NO se ha realizado**; no se reclama conformidad WCAG.

## 5. Defectos encontrados y corregidos

| ID | Clase | Encontrado por | Estado |
| --- | --- | --- | --- |
| D-MC26-01 | MAYOR | Sondeo del capitán | corregido — frescura de webhook de dos lados |
| D-MC26-02 | **BLOQUEANTE** | test-automation | corregido — verificación de procedencia en tiempo de ejecución |
| D-MC26-03 | MAYOR | test-automation | corregido — `Money` anidado inmutable |
| D-MC26-04 | deuda heredada | test-automation | corregido — aserción vacua de MC-25 sobre bundles |
| D-MC26-05 | alcance de control | Capitán | corregido — alcance del escaneo de fuga en producción |
| D-MC26-06 | **BLOQUEANTE** | Ataque del capitán | corregido — capacidad privada del módulo |

Los dos BLOQUEANTES afectaban a la confirmación de pago. El segundo (D-MC26-06) lo
encontró el capitán **atacando el propio control de procedencia**: un `Symbol` es
copiable, y recolectar un token legítimo permitía forzar `CAPTURED` con un importe
y una moneda arbitrarios. Se sustituyó por identidad privada del módulo; hoy toda
copia de un evento genuino se rechaza con `FORGED_PAYMENT_CONFIRMATION`.

## 6. Auditoría independiente

Se intentó dos veces con Claude Code (externo): en ambas ocasiones su sandbox
**denegó todas las herramientas** y el auditor se negó —correctamente— a emitir un
veredicto inventado. La auditoría se ejecutó finalmente con un revisor nativo que
no había escrito el código. El registro completo, incluidos los intentos fallidos
y el ataque del capitán, está en `MC26-INDEPENDENT-AUDIT.md`.

## 7. Riesgos y limitaciones que se mantienen

- **RES-MC26-01** — sin proveedor ni acuerdo de comerciante: D2 no verificado.
- **RES-MC26-02** — sin persistencia durable: la recuperación tras caída **no está
  verificada**; las pruebas usan almacén en memoria.
- **RES-MC26-03** — sin entidad legal ni numeración de facturas: no se emite factura.
- **RES-MC26-04** — sin tipos de IVA aprobados ni decisión OSS.
- **RES-MC26-05** — sin contrato de facturación: no hay suscripción real.
- **RES-MC26-11** — la firma de webhook es FNV-1a **no criptográfica** sobre una
  clave sintética; está declarada como tal y **no** es autenticación real.
- Sin base de privacidad (DPA/DPIA): `GATE-PRIVACY-DPA-DPIA` sigue BLOQUEADA.

## 8. Deuda heredada (sin cambios)

`FINANCIAL_V18`, `MC16_FINAL_02`, MC-13 F-05/F-11/F-14, MC-15 GSC-01/GSC-02,
licencia AIS DEC-04, selección de hardware HUB, cero filas de compatibilidad
verificadas, revisión profesional del inglés, pruebas manuales WCAG,
seis ficheros MC-23 sin formatear, backend de aprobación de SKU inexistente,
registro de SKU de comerciante vacío, lista de precios no aprobada, inventario no
verificado, condiciones de privacidad/consumo no aprobadas y ningún acuerdo de
comerciante de pagos.

## 9. Puertas externas — inmutables

```
TRADEMARK_LEGAL_CLEARANCE = NOT_GRANTED
MAREA_PUBLIC_USE = NO_GO
SOURCE_IP_CLEARANCE = NOT_CLEARED
LICENSING_RIGHTS_GRANTED = false
PRICE_APPROVED = NONE
COMMERCIAL_AVAILABILITY = NOT_FOR_SALE
PUBLICATION_AUTHORIZED = false
INDEXATION_AUTHORIZED = false
PRODUCTION_DEPLOYMENT = NOT_AUTHORIZED
GATE-PRIVACY-DPA-DPIA = BLOCKED
GATE-PAYMENTS = BLOCKED
PILOT_SAFETY_GATE = BLOCKED
```

Ningún éxito interno ha cerrado ninguna puerta.

## 10. Veredicto

```
MC26_INTERNAL_IMPLEMENTATION = PASS_INTERNAL_SCOPE
MC26_VERDICT                 = PARTIAL
```

**PARTIAL** porque D2, D3, D4 y D5 no pueden satisfacerse: dependen de
autorizaciones legales y comerciales externas que MC-26 no posee y no puede
inventar. El alcance interno autorizado está implementado y verificado con
evidencia ejecutada.

## 11. Operaciones no realizadas

Sin merge, sin despliegue, sin publicación, sin indexación, sin pedido real, sin
cobro real, sin factura real, sin suscripción real, sin contacto con proveedor y
sin iniciar MC-27.
