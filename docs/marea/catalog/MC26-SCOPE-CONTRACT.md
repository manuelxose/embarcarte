# MC-26 scope contract

**Milestone:** MC-26/36 — Checkout, payments, invoices and subscription test flows (hosted/tokenized only)
**Branch:** `feature/marea-mc26-checkout-payments`
**Base:** `6e7e6a052eb59d77ba748c3d3a08fce66fdbfcac` (verified MC-25 delivery HEAD)
**Status:** `INTERNAL_ONLY` — no real order, no real payment, no real invoice, no real subscription
**Date:** 2026-11-05

## 1. What MC-26 may build

MC-26 implements the **transaction domain** of a future commerce path and proves it
with isolated synthetic fixtures. Every layer below is authorised internally:

| Layer | Deliverable | Authority |
| --- | --- | --- |
| A | Canonical catalogue and SKU readiness | **Inherited from MC-25** — read-only, not reimplemented |
| B | Checkout eligibility engine and order intents | New — pure, fail-closed |
| C | Hosted/tokenized provider adapter contract | New — interface only, no live client |
| D | Payment state machine | New — pure transition table |
| E | Invoice document and accounting-state model | New — legally-issued state unreachable |
| F | Subscription lifecycle | New — deterministic, no live recurring charge |
| G | Webhook validation and recovery | New — deterministic test keys and idempotency |
| H | Audit and reconciliation | New — append-only event log, in-memory test store |
| I | Internal test harness | New — confined scripts plus one internal preview screen |
| J | Public commercial release gates | **Inherited** — preserved open, not closed |

## 2. What MC-26 must NOT do

- Create a real order, capture a real payment, issue a real invoice or activate a
  real subscription.
- Add a second orderability flag or bypass `evaluateSkuReadiness(editionId)`.
- Mint a merchant SKU code from an edition identifier.
- Contact any live payment provider, or add a payment secret to source, frontend
  bundle or logs.
- Collect, store or transmit raw card data, CVV or magnetic-stripe data.
- Persist personal customer data, or create a customer account.
- Expose a public checkout route, a public payment endpoint or a public API.
- Invent VAT rates, legally valid invoices, tax identifiers or invoice numbering.
- Promise a subscription SLA or customer service capability.
- Close any external gate, merge, deploy, publish or start MC-27.

## 3. The commercial invariant (binding)

`evaluateSkuReadiness(editionId)` from `src/app/marea-catalog/governance/sku-readiness.ts`
(version `mc25-readiness/1.0.0`) is the **only** source of orderability.

```
real checkout requires commercialOrderability === 'ORDERABLE'
```

Today every canonical edition, candidate SKU, family and bundle is
`NOT_ORDERABLE`. Therefore the checkout eligibility engine returns
`ELIGIBLE = false` for every real target, and the counters that MC-26 must keep at
zero are:

```
REAL_ORDERS_CREATED = 0
REAL_PAYMENTS_CAPTURED = 0
REAL_INVOICES_ISSUED = 0
REAL_SUBSCRIPTIONS_ACTIVATED = 0
```

### 3.1 Synthetic positive paths use a separate test-only namespace

Positive-path checkouts (payment confirmed, invoice draft, subscription activated)
are only reachable through an **`MC26-TESTONLY-` prefixed target identifier** that
resolves in a frozen, separate test fixture registry. This registry:

- cannot be produced from an edition id, a plan id or a bundle id;
- is unreachable through the production path (a non-prefixed id is never a test
  target, and test targets produced by the fixture never carry commercial meaning);
- is not readable by the production eligibility path unless the runtime context is
  explicitly `TEST`, which the production build and the public routes never set.

A synthetic target carries `orderable: false` at the type level for commercial
purposes: it grants a test entitlement only.

## 4. Acceptance criteria (third-party checkable)

Each item is a command or an assertion with a recorded result.

| ID | Criterion |
| --- | --- |
| A-01 | `evaluateCheckoutEligibility()` refuses all 26 editions and all 6 bundles with named refusal reasons; no parallel flag exists. |
| A-02 | A forged readiness response, an injected facts object, a forged approved SKU or an unknown identity is refused. |
| A-03 | The payment state machine accepts exactly the declared transitions and rejects every other pair, with the state objects immutable. |
| A-04 | No client callback or success redirect can confirm a payment; only a verified provider event can. |
| A-05 | Amounts are integer minor units with an explicit currency; client amounts are ignored; zero/negative/mismatched totals are refused. |
| A-06 | Duplicate session creation for the same order intent is refused (idempotency key). |
| A-07 | Webhook signature verification refuses missing, invalid, expired-timestamp and replayed events; idempotent retries are absorbed. |
| A-08 | Out-of-order, unknown-transaction, amount-mismatch and currency-mismatch events route to `RECONCILIATION_REQUIRED`, not to a confirmed state. |
| A-09 | Invoice lifecycle reaches at most `DRAFT`; `LEGALLY_ISSUED` is unreachable without legal identity and approval. |
| A-10 | Subscription lifecycle reaches at most a **test** entitlement; no real entitlement grant exists. |
| A-11 | The test adapter makes zero real network calls, uses synthetic identifiers and cannot be selected in a production context. |
| A-12 | The production bundle contains zero payment test functionality and zero catalogue identifiers. |
| A-13 | All 20 adversarial boundaries fail closed with evidence. |
| A-14 | Typecheck, production build, preview build, negative-binding check, MC-25 and catalogue regressions are green. |
| A-15 | An independent auditor who did not author the implementation returns a verdict; BLOCKER and MAJOR findings are closed. |

## 5. Inherited debt MC-26 must keep visible

`FINANCIAL_V18`, `MC16_FINAL_02`, MC-13 `F-05/F-11/F-14`, MC-15 `GSC-01/GSC-02`,
AIS licensing `DEC-04`, HUB hardware selection, zero verified compatibility rows,
professional English review, manual WCAG/AT testing, six unformatted MC-23 files,
heuristic claims validation, no durable SKU approval backend, no merchant SKU
registry, no approved price list, no verified inventory, no approved
privacy/consumer terms, no payment merchant agreement.

## 6. External gates — immutable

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

No internal success closes any of them. In particular, a green simulated payment
suite is **not** evidence of payment readiness.
