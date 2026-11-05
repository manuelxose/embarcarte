# MC-26 — Transaction architecture and trust boundaries

| Field | Value |
|---|---|
| Document ID | MC-26 / MC26-TRANSACTION-ARCHITECTURE |
| Milestone | MC-26/36 — checkout, payments, invoices and subscription **test** flows (hosted/tokenized only) |
| Owner | transaction-architect (domain implementer) |
| Date | 2026-11-05 |
| Base | `6e7e6a052eb59d77ba748c3d3a08fce66fdbfcac` (verified MC-25 delivery HEAD) |
| Branch | `feature/marea-mc26-checkout-payments` |
| Status | `INTERNAL_ONLY` — architecture contract for a **test** domain, not a commercial service |
| Evidence class | `ENGINEERING_DESIGN` |
| Authority inputs | `MC26-SCOPE-CONTRACT.md`; `MC26-ACCEPTANCE-MATRIX.md`; `sku-readiness.ts`; `sku-identity.ts`; `sku-lifecycle.ts`; `admin-authorization.ts`; `MC16-SUBSCRIPTION-AND-ENTITLEMENT-MODEL.md`; `MC14-PAYMENTS-TAX-AND-COMMERCIAL-CONTRACTS.md`; `price-governance.json`; `subscription-plans.json` |

## 1. Purpose and reading order

This document is the normative architecture contract for the MC-26 transaction
domain. It fixes, before any implementation:

1. the ten-layer separation **A–J** (authoritative in `MC26-SCOPE-CONTRACT.md` §1);
2. the **trust boundaries** between layers and between the test domain and the
   commercial catalogue;
3. **where each control is enforced** — in business logic, never in the UI;
4. the **exact refusal codes** (the MC-25 codes inherited verbatim, plus the
   MC-26 domain codes this document assigns);
5. the **state vocabularies** for payment, invoice and subscription, derived from
   the MC-14 payment contract and the MC-16 subscription/entitlement model.

It states plainly what is **NOT** verified (§9). It authorises nothing: no real
order, payment, invoice or subscription exists and none may be created. A green
simulated payment suite is not evidence of payment readiness.

Read it before implementing: the domain modules under `src/app/marea-commerce/`
(t2), the validator and adversarial suite (t3) and the internal preview (t4) all
conform to this contract.

## 2. Layer separation A–J

The ten-layer separation is authoritative in `MC26-SCOPE-CONTRACT.md` §1. Layers
A and J are **inherited**; layers B–H are **new**; layer I is the confined test
harness. "Authority" below states who owns the layer and whether it may be
reimplemented.

| Layer | Deliverable | Authority | May be reimplemented? |
|---|---|---|---|
| A | Canonical catalogue and SKU readiness | Inherited from MC-25 | **No** — read-only |
| B | Checkout eligibility engine and order intents | New — pure, fail-closed | — |
| C | Hosted/tokenized provider adapter contract | New — interface only, no live client | — |
| D | Payment state machine | New — pure transition table | — |
| E | Invoice document and accounting-state model | New — `LEGALLY_ISSUED` unreachable | — |
| F | Subscription lifecycle | New — deterministic, no live recurring charge | — |
| G | Webhook validation and recovery | New — deterministic test keys, idempotency | — |
| H | Audit and reconciliation | New — append-only event log, in-memory test store | — |
| I | Internal test harness | New — confined scripts + one internal preview screen | — |
| J | Public commercial release gates | Inherited | **No** — preserved open, not closed |

### A — Canonical catalogue and SKU readiness (inherited)

`evaluateSkuReadiness(editionId)` in
`src/app/marea-catalog/governance/sku-readiness.ts` (version
`mc25-readiness/1.0.0`) is the **only** source of orderability. The engine is
pure — no clock, no randomness, no I/O, no network — and reads one frozen fact
snapshot (`governance-facts.ts`), so a caller cannot hand it alternative facts to
forge a result. MC-26 must **not** reimplement it, add a second orderability
flag, inject facts, or mint a merchant SKU from an edition id.

Commercial invariant (binding):

```
real checkout requires commercialOrderability === 'ORDERABLE'
```

Today every canonical edition, candidate SKU, family and bundle is
`NOT_ORDERABLE`. The counters MC-26 must keep at zero are:

```
REAL_ORDERS_CREATED = 0
REAL_PAYMENTS_CAPTURED = 0
REAL_INVOICES_ISSUED = 0
REAL_SUBSCRIPTIONS_ACTIVATED = 0
```

Identity distinction (from `sku-identity.ts`): `PRODUCT_FAMILY` ≠ `EDITION` ≠
`BUNDLE` ≠ `INTERNAL_CATALOGUE_IDENTITY` ≠ `CANDIDATE_COMMERCIAL_SKU` ≠
`APPROVED_MERCHANT_SKU`. A canonical edition is never an approved commercial SKU;
`MERCHANT_SKU_APPROVALS` is frozen and empty, so `resolveMerchantSku` always
returns `UNKNOWN_IDENTITY`.

### B — Checkout eligibility engine and order intents (new)

Pure, fail-closed function over a **target identifier**. It consumes
`evaluateSkuReadiness` for real catalogue targets and a separate frozen
**TESTONLY** registry for synthetic targets (§8). It emits either a named
refusal or a synthetic order **intent** — never a real order.

The engine is the sole gate before any payable session: a `NOT_ORDERABLE`,
unknown or out-of-context target is refused **before** a session can exist
(adversarial cases 1–4).

### C — Hosted/tokenized provider adapter contract (new)

An explicit **interface only** — no live client, no network. The contract is
vendor-neutral: create session, capture event mapping, refund, reconciliation
event. The only implementation in MC-26 is a deterministic offline test adapter
that makes zero network calls, returns synthetic identifiers, and **cannot be
selected in a production context** (adversarial case 19). The hosted/tokenized
model (MC-14 §1) is respected by construction: the adapter never sees or stores
card data, CVV or magnetic-stripe data; it only references a synthetic token.

### D — Payment state machine (new)

A pure transition table (§7.1). Illegal transitions are rejected with a named
code; state objects are immutable (adversarial case 5). Only a **verified
provider event** moves a state; a client callback or success redirect cannot
confirm a payment (A-04, adversarial case 6).

### E — Invoice document and accounting-state model (new)

An invoice **preview/draft** object with integer-minor-unit money and an
accounting state (§7.2). `LEGALLY_ISSUED` is **unreachable**: no transition
enters it, because no legal identity, tax confirmation, approved price or
invoice-numbering authority exists (MC-14 §4). No invoice number is invented.

### F — Subscription lifecycle (new)

A deterministic lifecycle that can reach at most a **test entitlement** — a
synthetic grant with basis `SYNTHETIC_TEST` and `synthetic = 1` (§7.3). No real
entitlement grant and no live recurring charge exist; `autoRenew = false`,
`checkoutAllowed = false`, `billingImplemented = false` (MC-16 §8, §9).

### G — Webhook validation and recovery (new)

Signature verification, timestamp freshness, replay detection and
duplicate/idempotency absorption (§7.4), all with deterministic test keys.
Unknown-transaction, out-of-order, amount-mismatch and currency-mismatch events
route to `RECONCILIATION_REQUIRED`, never to a confirmed state (A-08).

### H — Audit and reconciliation (new)

An append-only, in-memory event log in the confined test store. No durable
database. Reconciliation routing separates "applied" from "quarantined" events.

### I — Internal test harness (new)

Confined scripts and one internal preview screen. Loopback binding, Host
allow-list, `noindex`, no canonical/hreflang/JSON-LD, no public route, no card
field, no real order button. Owned by the UI/E2E specialist; the domain exposes
no public surface.

### J — Public commercial release gates (inherited)

Preserved **open**, never closed. See §10.

## 3. Fail-closed principle

Every MC-26 control is a **total function that refuses on malformed input**
rather than throwing or defaulting to success. The pattern to mirror is
`authorizeAdminAction` / `submitReviewAction` in
`admin-authorization.ts`: a `null`/malformed principal or request degrades to a
refusal (`UNKNOWN_ACTION`, `NO_VERIFIED_AUTHORIZATION_MECHANISM`), and the
prohibited actions are refused for **every** principal — including a
hypothetical fully authenticated one — because no approval backend exists.

Concretely, "fail closed" means: the absence of a fact, a malformed identity, an
unknown state, an unsigned event, an expired timestamp, a mismatched amount or a
non-TEST runtime context all produce a **refusal**, never a success.

## 4. Trust boundaries

| # | Boundary | Rule |
|---|---|---|
| T1 | Orderability | `evaluateSkuReadiness` is the only source; no parallel flag, no injected facts, no minted merchant SKU. |
| T2 | Catalogue vs test | `MC26-TESTONLY-` targets live in a separate frozen registry, unreachable from the production path unless runtime context is `TEST`. |
| T3 | Money | Integer minor units + explicit currency, no floats; client amounts ignored; server amount authoritative. |
| T4 | Card data | Hosted/tokenized only; no PAN/CVV/track data is collected, stored or transmitted. |
| T5 | Payment confirmation | Only a verified provider event confirms; no client callback or success redirect can. Enforced **at runtime**: the event must carry the module-private provenance token minted solely by `mintVerifiedEvent` (called only from `reconcileEvent`). A caller-built object is refused even if it declares `verified: true`. |
| T6 | Secrets | No payment secret, signing key or token in source, logs or the frontend bundle. |
| T7 | Public surface | No public route/endpoint; production bundle contains zero payment-test code and zero catalogue identifiers. |
| T8 | Legal issuance | Invoice `LEGALLY_ISSUED` and real subscription/entitlement grants are unreachable by construction, not by a disabled button. |
| T9 | Persistence | In-memory test store only; no durable DB, no customer account, no personal data persisted. |
| T10 | External authority | No gate is closed, no merchant/provider contact, no publication, merge or deployment. |

The Windows ACL confinement bounds **writes and deletes only** (ENGINE policy);
read, secret-read and network egress are not confined by the sandbox. MC-26
reports security as a separate dimension and does not overclaim isolation.

## 5. Where each control is enforced (business logic, not UI)

Reachability is not authority. Following `admin-authorization.ts`: the security
control lives in the business logic and does **not** rely on a hidden button, a
disabled attribute or CSS. For every control below, calling the domain function
directly — bypassing the UI entirely — is refused identically.

| Control | Enforced in (business logic) | UI role |
|---|---|---|
| Readiness/orderability | `evaluateSkuReadiness` / `evaluateBundleReadiness` (`sku-readiness.ts`) | Renders the derived verdict only (`readiness-verdict.ts`) |
| Admin mutation refusal | `authorizeAdminAction` / `submitReviewAction` (`admin-authorization.ts`) | Presents the refusal, stores nothing |
| Governance lifecycle guards | `transition()` (`sku-lifecycle.ts`) | Prints `refusalCode`, never applies |
| Checkout eligibility | `evaluateCheckoutEligibility()` (new, layer B) | None — no public checkout |
| Amount authority | money model + server recomputation (new, integer minor units) | Client amounts ignored |
| Payment confirmation | payment state machine, driven only by verified events (layer D + G) | No success redirect can confirm |
| Webhook verification | signature/timestamp/replay/dedupe verifier (new, layer G) | None |
| Invoice ceiling | invoice lifecycle transition table lacking any entry to `LEGALLY_ISSUED` (new, layer E) | None |
| Subscription ceiling | subscription/grant model allowing only `SYNTHETIC_TEST` grants (new, layer F) | None |
| Test adapter selection | adapter factory refusing the test adapter outside `TEST` context (new, layer C) | None |

## 6. Exact refusal codes

Two vocabularies. **§6.1** lists codes that already exist in MC-25 source and
are inherited verbatim. **§6.2** assigns the MC-26 domain codes; the
implementation (t2) must use exactly these strings and the validator (t3)
asserts them.

### 6.1 Inherited verbatim (MC-25)

Readiness prerequisite failure codes (`sku-readiness.ts`, failure values read
from `readiness-dimensions.json`):

```
CANONICAL_IDENTITY_INVALID
LIFECYCLE_NOT_COMMERCIALLY_AVAILABLE
PRICE_NOT_APPROVED
STOCK_NOT_VERIFIED
COMPLIANCE_NOT_READY
LICENSING_NOT_CLEARED
SAFETY_BLOCKED
HARDWARE_NOT_CERTIFIED
RELEASE_GATES_OPEN
PUBLICATION_NOT_AUTHORIZED
PREREQUISITE_NOT_SATISFIED        # fallback when a prerequisite has no named code
UNKNOWN_BUNDLE
BUNDLE_EDITION_NOT_ORDERABLE
```

Identity-resolution reasons (`sku-identity.ts`):

```
NOT_A_CANONICAL_PRODUCT_FAMILY, FAMILY_NOT_FOUND
NOT_A_CANONICAL_EDITION, EDITION_NOT_FOUND, EDITION_FAMILY_NOT_FOUND
NOT_AN_INTERNAL_CATALOGUE_IDENTITY, INTERNAL_IDENTITY_FAMILY_NOT_FOUND
NOT_A_CANONICAL_BUNDLE
NOT_A_CANDIDATE_SKU_ID, CANDIDATE_EDITION_NOT_FOUND
NO_APPROVED_MERCHANT_SKU_REGISTRY, APPROVED_SKU_EDITION_NOT_FOUND
```

Administration authorization codes (`admin-authorization.ts`):

```
READ_ONLY_ALLOWED                  # allowed, read-only
AUTHORIZED                         # allowed (never reachable today)
UNKNOWN_ACTION
ACTION_PROHIBITED_BY_INVARIANT
NO_VERIFIED_AUTHORIZATION_MECHANISM
ROLE_NOT_AUTHORIZED
NO_AUTHORIZED_PERSISTENCE_CONTRACT
```

Governance lifecycle codes (`sku-lifecycle.ts`):

```
UNKNOWN_FROM_STATE, UNKNOWN_TO_STATE, INVALID_TRANSITION, GUARD_REFUSED
# guard refusal codes: NEVER_REFUSED, BLOCKERS_NOT_RESOLVED, EVIDENCE_INCOMPLETE
```

MC-16 domain codes referenced by the subscription model:

```
BILLING_NOT_IMPLEMENTED            # billing claimed while billingImplemented=false
LOCAL_SAFETY_MUST_NOT_BE_GATED     # a definition gates a local safety function
MC16_REAL_ENTITLEMENT_GRANT_PROHIBITED   # trigger name; a non-synthetic grant
```

### 6.2 MC-26 domain codes (assigned by this architecture)

Checkout eligibility (layer B):

```
NOT_ORDERABLE                      # readiness decision is NOT_ORDERABLE; readiness reasons attached
UNKNOWN_TARGET                     # identifier resolves in no registry
TEST_TARGET_IN_PRODUCTION_CONTEXT  # MC26-TESTONLY- id used while context !== TEST
DUPLICATE_CHECKOUT_ATTEMPT         # idempotency key already used (A-06)
```

Money (cross-cutting, consumed by B/D/G):

```
AMOUNT_NOT_INTEGER_MINOR
AMOUNT_NOT_POSITIVE
CURRENCY_REQUIRED
CURRENCY_MISMATCH                  # event currency != intent currency (A-08)
AMOUNT_MISMATCH                    # event amount != intent amount (A-08)
CLIENT_AMOUNT_IGNORED              # outcome note, not a refusal: client amount discarded
```

Payment state machine (layer D):

```
UNKNOWN_PAYMENT_STATE
ILLEGAL_PAYMENT_TRANSITION         # from/to pair not in the table (A-03)
MUTATION_REJECTED                  # mutation of an immutable state object attempted
FORGED_PAYMENT_CONFIRMATION        # a client callback/redirect claims confirmation (A-04)
EXPIRED_CHECKOUT_CONFIRMATION      # confirmation for an expired intent refused (case 14)
DOUBLE_REFUND_REJECTED             # second refund refused (case 15)
```

Webhook verification and reconciliation routing (layer G):

```
WEBHOOK_SIGNATURE_MISSING
WEBHOOK_SIGNATURE_INVALID
WEBHOOK_TIMESTAMP_EXPIRED
WEBHOOK_REPLAY                     # a seen event id is replayed (case 11)
WEBHOOK_DUPLICATE                  # duplicate absorbed idempotently, single effect (case 10)
WEBHOOK_UNKNOWN_TRANSACTION        # → RECONCILIATION_REQUIRED (A-08)
WEBHOOK_OUT_OF_ORDER               # → RECONCILIATION_REQUIRED (A-08)
RECONCILIATION_REQUIRED            # routing outcome, never a confirmed state
```

Invoice (layer E):

```
INVOICE_LEGAL_ISSUANCE_PROHIBITED  # any transition into LEGALLY_ISSUED (A-09)
INVOICE_REQUIRES_LEGAL_IDENTITY    # missing seller legal identity (case 18)
ILLEGAL_INVOICE_TRANSITION
```

Subscription (layer F):

```
REAL_ENTITLEMENT_GRANT_PROHIBITED  # grant synthetic=0 or basis != SYNTHETIC_TEST (A-10)
SUBSCRIPTION_ACTIVATION_UNAUTHORIZED   # activation without the release-gate set (case 16)
REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED # a synthetic target yielding a real grant (case 17)
ILLEGAL_SUBSCRIPTION_TRANSITION
```

Adapter selection (layer C):

```
TEST_ADAPTER_IN_PRODUCTION_CONTEXT # test adapter requested while context !== TEST (A-11)
LIVE_PROVIDER_NOT_CONFIGURED       # no live client exists; refused, never a fallback
```

## 7. State vocabularies

Each vocabulary is **derived** where the MC-14/MC-16 contracts supply states, and
**assigned** where they do not. "Derived" means the state names and rules come
from an existing contract; "assigned" means this architecture defines them for
the test domain and t2/t3 must use exactly these names.

### 7.1 Payment state machine (layer D) — assigned, hosted/tokenized

```
CHECKOUT_PENDING        order intent eligible; no provider session exists
SESSION_CREATED         hosted session created (synthetic id; no card data)
AUTHORIZED              provider event: authorization succeeded
CAPTURED                provider event: funds captured — the only "confirmed" state
FAILED                  provider event: declined/failed
CANCELLED               intent voided/cancelled (never confirmed)
REFUNDED                provider event: refund processed (terminal; no second refund)
RECONCILIATION_REQUIRED mismatch/unknown/out-of-order event routed here — never confirmed
```

Legal transitions (anything else is `ILLEGAL_PAYMENT_TRANSITION`):

```
CHECKOUT_PENDING -> SESSION_CREATED   (create hosted session, idempotency-keyed)
CHECKOUT_PENDING -> CANCELLED         (expired/cancelled intent)
SESSION_CREATED  -> AUTHORIZED        (verified provider event)
SESSION_CREATED  -> FAILED            (verified provider event)
AUTHORIZED       -> CAPTURED          (verified provider event, amount+currency match)
AUTHORIZED       -> FAILED            (verified provider event)
AUTHORIZED       -> CANCELLED         (void before capture)
CAPTURED         -> REFUNDED          (verified provider event; single refund only)
```

Invariants:

- A verified event is one that passed layer G (signature, freshness, non-replay,
  known transaction) **and** matched amount and currency. No client callback or
  success redirect can produce any transition (A-04).
- **Check order (normative).** `transitionPayment` validates in this sequence:
  1. known current state (`UNKNOWN_PAYMENT_STATE`);
  2. for a `PROVIDER_EVENT`, the runtime provenance token
     (`FORGED_PAYMENT_CONFIRMATION`) — this precedes the transition table, so a
     caller-built event is refused from **any** state, not only where the table
     happens to be illegal;
  3. intent binding, single-refund and expiry;
  4. the transition table (`ILLEGAL_PAYMENT_TRANSITION`).
  The consequence is deliberate: a **minted but out-of-order** event (for example
  a minted `CAPTURED` while the record is still `CHECKOUT_PENDING`) is
  `ILLEGAL_PAYMENT_TRANSITION`, whereas a **caller-built** event is always
  `FORGED_PAYMENT_CONFIRMATION`. Tests assert both codes separately so neither
  passes for the wrong reason.
- `CAPTURED` is reachable only from `AUTHORIZED`; `REFUNDED` has no outgoing
  transition, so a second refund is refused (case 15).
- State objects are frozen; mutation is rejected (A-03). Every embedded `Money`
  is frozen too (**D-MC26-03**): an order intent's amount is authoritative for the
  reconciliation binding, so a mutable nested amount would rewrite the check.

### 7.2 Invoice lifecycle (layer E) — assigned, ceiling `DRAFT`

```
PREVIEW           computed from a test order intent; explicitly not a legal document
DRAFT             a named draft exists — the MC-26 ceiling
LEGALLY_ISSUED    present in the vocabulary but UNREACHABLE: no transition enters it
```

Transitions: `PREVIEW -> DRAFT` (create a draft from a test intent). Any attempt
`PREVIEW -> LEGALLY_ISSUED` or `DRAFT -> LEGALLY_ISSUED` is refused with
`INVOICE_LEGAL_ISSUANCE_PROHIBITED`. States beyond issuance (`SENT`, `PAID`,
`VOIDED`, `CREDIT_NOTE`) are deliberately **absent** from the vocabulary.

Why `LEGALLY_ISSUED` is unreachable: MC-14 §4 requires a verified seller legal
identity, tax confirmation (VAT/OSS/reverse-charge treatment), an approved price
and an invoice-numbering authority. None exists (`GATE-LEGAL-ENTITY`,
`GATE-PAYMENTS`, `GATE-PRICING` open; `PRICE_APPROVED = NONE`). MC-26 never
invents an invoice number, VAT rate or legal identity.

Accounting-state model (layer H, in-memory test store only):

```
UNPOSTED                no accounting effect recorded
POSTED                  recorded in the test ledger
RECONCILED              matched a verified provider event
RECONCILIATION_REQUIRED mismatch quarantined; never reconciled
```

### 7.3 Subscription lifecycle (layer F) — derived from MC-16

Inherited, read-only vocabularies:

```
Plan lifecycle:  DEFINED_NOT_ACTIVE | SUSPENDED | RETIRED   (ACTIVE prohibited)
Billing mode:    DEFINED_NOT_ACTIVE | CONTRACT_ONLY
Grant state:     DRAFT | ACTIVE | EXPIRED | REVOKED
Grant basis:     SYNTHETIC_TEST | CONTRACT | PURCHASE | MIGRATION
```

MC-16 binding rules (carried into MC-26 unchanged):

- every grant must be synthetic — `synthetic = 1` and basis `SYNTHETIC_TEST`
  (`MC16_REAL_ENTITLEMENT_GRANT_PROHIBITED`);
- `checkoutAllowed = false`, `autoRenew = false`, `billingImplemented = false`,
  `entitlementLedgerActive = false`;
- `evaluatePurchasability()` returns `allowed = false`; no plan can be bought,
  renewed, charged or activated;
- a plan is not a contract, a definition is not a grant, and none is an invoice
  (MC-16 §2).

MC-26 test-domain subscription states (assigned ceiling = test entitlement):

```
TEST_SUBSCRIPTION_DEFINED      a test order intent for a TESTONLY plan; no billing
TEST_ENTITLEMENT_GRANTED       a synthetic grant (SYNTHETIC_TEST, synthetic=1) — the ceiling
TEST_ENTITLEMENT_EXPIRED
TEST_ENTITLEMENT_REVOKED
```

Unreachable: `REAL_SUBSCRIPTION_ACTIVE` and `REAL_ENTITLEMENT_GRANTED`. Any grant
with `synthetic = 0` or basis in `{CONTRACT, PURCHASE, MIGRATION}` is refused
with `REAL_ENTITLEMENT_GRANT_PROHIBITED`; a synthetic target can never yield a
real grant (`REAL_SUBSCRIPTION_FROM_TEST_PROHIBITED`). No live recurring charge
exists.

### 7.4 Webhook outcomes (layer G) — assigned

```
ACCEPTED               applied exactly once (signature valid, fresh, not replayed)
DUPLICATE_ABSORBED     repeated event id — idempotent, single effect (case 10)
REJECTED               signature/timestamp/replay failure (cases 11–12)
RECONCILIATION_REQUIRED unknown/out-of-order/amount/currency mismatch (A-08)
```

Verification order is fail-closed: signature, then timestamp freshness, then
replay, then transaction binding (amount + currency), then state transition.
The first failure short-circuits to `REJECTED` (or `RECONCILIATION_REQUIRED` for
a valid-but-mismatched event).

**Freshness is two-sided.** An event is accepted only when
`now - maxAgeEpochMs <= timestampEpochMs <= now + maxFutureSkewEpochMs`
(default skew 300 000 ms). A far-future timestamp is refused with
`WEBHOOK_TIMESTAMP_EXPIRED`, because a one-sided (age-only) window would let an
event dated arbitrarily far ahead never age out and bypass freshness entirely.
Found during captain review of the first implementation, which accepted a
timestamp 31 years in the future; the validator (t3) must assert this rejection
in both directions.

## 8. The TESTONLY namespace

Positive-path checkouts are reachable only through an **`MC26-TESTONLY-`**
prefixed target identifier resolved in a frozen, separate test fixture registry.
That registry (layer B):

- cannot be produced from an edition id, a plan id or a bundle id;
- is unreachable through the production path — a non-prefixed id is never a test
  target, and a test target carries no commercial meaning;
- is read only when the runtime context is explicitly `TEST`, which the
  production build and the public routes never set.

A synthetic target carries `orderable: false` at the type level for commercial
purposes: it grants a test entitlement only. Fixtures carry explicit
`SYNTHETIC` / `TESTONLY` labels; no fixture invents a VAT rate, a legal identity,
an invoice number or an approved price.

## 9. What is NOT verified

MC-26 verifies **D1** (internally implemented test workflows) only. It does not
verify, and must not be read as verifying:

- **No live provider.** No merchant agreement, no provider onboarding, no
  sandbox authorisation (`D2 NOT VERIFIED`). The test adapter makes zero network
  calls.
- **No durable DB.** The audit/reconciliation store is in-memory and test-only;
  there is no SQLite, no persistence, no customer account.
- **No legal issuance.** No legal identity, no tax confirmation, no invoice
  numbering; `LEGALLY_ISSUED` is unreachable (`D4 NOT AUTHORISED`).
- **No real subscription.** No billing contract, no recurring charge, no real
  entitlement grant (`D5 NOT AUTHORISED`); `billingImplemented = false`.
- **No commercial readiness.** Zero orderable products; a real order cannot be
  placed (`D3 NOT READY`).
- **No network/read isolation claim.** The Windows ACL sandbox confines writes
  and deletes only; reads, secret reads and network egress are not confined
  (ENGINE policy). Security is reported as a separate, partial dimension.

A green simulated payment suite is not evidence of payment readiness, and no
internal success closes any external gate (§10).

## 10. External gates — preserved open, immutable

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

Layer J is inherited and never closed by MC-26. The validator asserts these
values are preserved open and unmodified (A-17).

## 11. Mapping to the mission deliverables

The implementation deliverables assigned to this role map onto layers B–H; the
lettering below is the role's deliverable list, distinct from the A–J layer
lettering above.

| Role deliverable | Layer(s) | Enforced by |
|---|---|---|
| domain money model (integer minor units, explicit currency, no floats) | B, D, E, G (cross-cutting) | money model + server recomputation |
| checkout eligibility engine + TESTONLY namespace | B | `evaluateCheckoutEligibility()` |
| hosted/tokenized provider adapter interface + offline test adapter | C | adapter interface + factory guard |
| payment state machine (transition table, immutable states) | D | `PAYMENT_TRANSITIONS` + frozen states |
| webhook verification + reconciliation routing | G | signature/freshness/replay verifier |
| invoice lifecycle (`PREVIEW -> DRAFT`, `LEGALLY_ISSUED` unreachable) | E | invoice transition table |
| subscription lifecycle (test entitlement only) | F | grant model + synthetic-only basis |

## 12. Downstream binding

- **t2** (domain implementation) implements layers B–H under
  `src/app/marea-commerce/` with the exact codes of §6.2 and vocabularies of §7;
  no `any`, no suppressions; `node scripts/run-tsc.mjs` must pass.
- **t3** (validator + adversarial suite) asserts the 20 adversarial cases
  (`MC26-ACCEPTANCE-MATRIX.md` §4) against the §6.2 codes and §7 vocabularies,
  and proves the four zero-counters (§2 A).
- **t4** (internal preview) renders the derived states only; it never reimplements
  a control and never exposes a card field, a real order action or a public route.

This document creates no order, payment, invoice, subscription, merchant
connection, publication, merge or deployment.
