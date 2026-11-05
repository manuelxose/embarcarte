# MC-26 residual risk and inherited-debt register

**Milestone:** MC-26/36
**Rule:** no internal success closes an external gate. Debt is recorded, not hidden.

## 1. Residual risks introduced or carried by MC-26

| ID | Risk | Severity | Status | Mitigation / statement |
| --- | --- | --- | --- | --- |
| RES-MC26-01 | No live payment provider and no approved merchant agreement; the only executed adapter is an offline deterministic test adapter. | HIGH | **OPEN — accepted residual** | The adapter contract is real and vendor-neutral; the live client is deliberately not implemented. `GATE-PAYMENTS = BLOCKED` remains. Real provider sandbox verification is **NOT VERIFIED**, not "passed". |
| RES-MC26-02 | No durable persistence infrastructure. Webhook idempotency and reconciliation are exercised against a test-only store. | HIGH | **OPEN — accepted residual** | Crash-safe durability is **NOT VERIFIED**. In-memory tests cannot prove crash recovery. A production-grade recovery claim is withheld. |
| RES-MC26-03 | No legal entity, no fiscal identity, no approved invoice template and no numbering sequence. | HIGH | **OPEN — external** | `LEGALLY_ISSUED` is unreachable by construction. No real invoice can be issued. Requires legal and accounting approval outside engineering. |
| RES-MC26-04 | No approved VAT rates, no OSS decision, no import-VAT or Incoterms treatment. | HIGH | **OPEN — external** | Only labelled synthetic tax fixtures exist. No produced rate may be promoted to a real price. |
| RES-MC26-05 | No billing contract exists, so subscription activation cannot be authorised. | HIGH | **OPEN — external** | Subscription lifecycle terminates at a synthetic test entitlement. No live recurring charge. |
| RES-MC26-06 | Zero real orders are possible while every catalogue object is `NOT_ORDERABLE`, so the checkout happy path is only proven synthetically. | MEDIUM | **OPEN — by design** | The real path is proven to refuse; the synthetic path is confined to an `MC26-TESTONLY-` namespace. |
| RES-MC26-07 | Deposit/refund, chargeback, reserve and fraud-screening terms are not agreed. | HIGH | **OPEN — external** | Refund restrictions are modelled as refusals, not promises. Chargeback exposure `UNKNOWN`. |
| RES-MC26-08 | No approved privacy basis, DPA or DPIA for any customer data processing. | BLOCKER | **OPEN — external** | MC-26 processes no personal customer data; synthetic identities only. `GATE-PRIVACY-DPA-DPIA = BLOCKED`. |
| RES-MC26-09 | Screen-reader and assistive-technology testing not run. | MEDIUM | **OPEN** | WCAG conformance is **not claimed**. Automation (axe) is not equivalent to manual AT testing. |
| RES-MC26-10 | Professional English copy review not completed. | LOW | **OPEN** | Inherited from earlier milestones; unchanged by MC-26. |
| RES-MC26-11 | Webhook signature is a deterministic non-cryptographic FNV-1a over a synthetic test key; it proves the domain wiring, not authenticity against an adversary. | MEDIUM | **OPEN — by design** | `WEBHOOK_FACTS.signingKeyIsSecret = false`. A real integration must supply a provider HMAC secret, which does not exist. The validator asserts this limitation rather than hiding it. |

## 1a. Defects found and closed during MC-26 (captain review)

| ID | Defect | Found by | Fix | Evidence |
| --- | --- | --- | --- | --- |
| D-MC26-01 | The webhook freshness check was **one-sided** (age only). An event timestamped ~31 years in the future verified as `ACCEPTED`, defeating freshness entirely. | Captain, by direct probing of `verifyWebhook` (not by trusting the implementation report) | Added a two-sided window: `now - maxAgeEpochMs <= ts <= now + maxFutureSkewEpochMs` (default skew 300 000 ms); far-future timestamps are refused `WEBHOOK_TIMESTAMP_EXPIRED`. Made normative in `MC26-TRANSACTION-ARCHITECTURE.md` §7 and asserted by the adversarial suite. | Probe at `now=T`, `maxAge=300 000`: `+999 999 999 999` REJECTED, `+1 000 000` REJECTED, `0` ACCEPTED, `-60 000` ACCEPTED, `-299 000` ACCEPTED, `-301 000` REJECTED. Typecheck PASS after the fix. |
| D-MC26-02 | **BLOCKER class.** The payment state machine accepted caller-built provider events: `verified: true` was only a compile-time literal with no runtime check. From `SESSION_CREATED`, a forged event declared `verified: false`, and a forged event carrying a **wrong amount and wrong currency** (`999 999 ZZZ`), both advanced to `AUTHORIZED` and could then reach `CAPTURED`. | `test-automation` (reported against adversarial case 6); confirmed and widened by the captain's own probe | `VerifiedPaymentEvent` now carries a module-private `Symbol` provenance token. `mintVerifiedEvent` is the only minting path and is called only by `reconcileEvent`; `transitionPayment` refuses any event without provenance with `FORGED_PAYMENT_CONFIRMATION` before any other check. | Post-fix probe: forged `verified:false` REFUSED, forged `verified:true` REFUSED, forged wrong amount/currency REFUSED; legitimate path `AUTHORIZED → CAPTURED → REFUNDED`, second refund `DOUBLE_REFUND_REJECTED`. Typecheck PASS. |
| D-MC26-03 | **MAJOR.** Order intents, provider sessions and invoice records froze the record but embedded a **mutable** `Money`: a caller could rewrite an intent from `19900 EUR` to `1 ZZZ`. Because `reconcileEvent` treats the intent amount as authoritative, that mutation rewrote the payment binding. | `test-automation` (adversarial case 5); reproduced by the captain | New `makeMoney()` in `money.ts` as the single immutable construction point; the intent, test-adapter session and `createInvoicePreview` all route through it. No inline `Money` literal remains. | Post-fix: `Object.isFrozen(intent.amount) === true`; assigning `amountMinor`/`currency` throws; intent stays `19900 EUR`. Typecheck PASS. |
| D-MC26-04 | **Inherited gap.** The MC-25 `r3` "no bundle is orderable" loop read `bundle.bundleId` while the MC-08 contract keys bundles by `id`, so all six iterations evaluated an undefined subject and passed on `UNKNOWN_BUNDLE` — zero real bundles were covered. | `test-automation` during MC-26 | Fixed to read `bundle.id`, assert each bundle resolves as known, and assert exactly 6 bundles are covered. | MC-25 unit suite 58/58 with the strengthened assertion. Commit `e1e58f6`. |
| D-MC26-05 | **Control-scope defect.** After the preview UI merged, MC26-17's production-leak scan flagged the internal preview tree (`src/app/marea-catalog`) and the internal preview build (`dist/marea-landing-preview`) as public production leakage. The control conflated internal preview code with the public surface. | Captain, running the required stage on the integrated tree (`stage mc26 FAIL`) | The domain-leak scan now uses an explicit `isProductionSource` predicate that excludes only the domain and the internal preview tree, with the justification recorded; the built-output scan reads only the production application output, never a `dist/*preview*` build. Not a relaxation: the planted-leak detector still fires and the production build is still scanned. | Validator 20/20 with a real production build present: 166 production sources clean, **206 built files, 0 MC-26 payment-test symbols**; MC20-29/MC25-12/MC25-13 continue to prove production does not reach the preview tree; runner 9/9. Commit `0e6553a`. |
| D-MC26-06 | **BLOCKER class.** The D-MC26-02 fix used a `Symbol` as the provenance token. Symbols are discoverable with `Object.getOwnPropertySymbols` and are copied by spread, `Object.assign`, `structuredClone` and `Object.create`, so harvesting one token from **any** legitimate event let a caller forge a capture at an arbitrary amount and currency. The earlier fix was therefore incomplete, and the suite did not test the copy vectors. | Captain, attacking the provenance control directly after t2/t3 passed | Provenance is now module-private `WeakSet` identity: nothing on the event object proves it, so any copy is a different object and is refused. `a6` now asserts every copy vector and that a minted event leaks no symbol. | Pre-fix: `captured with harvested token, amount 1 ZZZ -> CAPTURED (BYPASS)`. Post-fix: plain literal, JSON round-trip, spread, `Object.assign`, `structuredClone` and `Object.create` all REFUSED `FORGED_PAYMENT_CONFIRMATION`; `hasVerifiedProvenance` false for every copy; legitimate ladder `AUTHORIZED → CAPTURED → REFUNDED` intact; second refund `DOUBLE_REFUND_REJECTED`. Runner 9/9, suite 24/24, typecheck PASS. Commit `c7c1a07`. |

## 2. Inherited debt — kept visible

| Item | Owner of closure | MC-26 effect |
| --- | --- | --- |
| `FINANCIAL_V18` | Finance | unchanged |
| `MC16_FINAL_02` | Commerce data | unchanged |
| MC-13 `F-05` / `F-11` / `F-14` | Financial model | unchanged |
| MC-15 `GSC-01` / `GSC-02` | SEO / Search Console | unchanged |
| AIS licensing `DEC-04` | Legal | unchanged |
| HUB hardware selection | Hardware | unchanged |
| Zero verified compatibility rows | MC-24 / hardware | unchanged |
| Professional English review | Editorial | unchanged |
| Manual WCAG / AT testing | Accessibility | unchanged |
| Six inherited unformatted MC-23 files | Engineering | preserved, not reformatted |
| Heuristic claims validation limitations | Governance | unchanged |
| No durable SKU approval backend | MC-25 successor | unchanged; MC-26 does not invent one |
| No merchant SKU registry | Commercial | unchanged; empty frozen registry preserved |
| No approved price list | Commercial | unchanged; 0 approved prices |
| No verified inventory | Operations | unchanged; 0 verified stock rows |
| No approved privacy / consumer terms | Legal | unchanged; `GATE-CONSUMER-TERMS` open |
| No payment merchant agreement | Commercial/Legal | blocks D2–D5; `GATE-PAYMENTS = BLOCKED` |

## 3. External gates — immutable in MC-26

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

## 4. Claims MC-26 explicitly does NOT make

- Live payment integration, or a verified provider sandbox run.
- PCI DSS compliance of any kind; MC-26 never touches card data because it collects none.
- Durable database recovery or crash-safe idempotency.
- Legal compliance, fiscal validity or invoice issuance authority.
- Subscription SLA, renewal obligations or customer service capability.
- Commercial readiness of any product.
- WCAG conformance.
