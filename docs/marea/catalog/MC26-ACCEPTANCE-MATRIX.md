# MC-26 acceptance matrix

**Milestone:** MC-26/36 — checkout, payments, invoices and subscription test flows
**Branch:** `feature/marea-mc26-checkout-payments`
**Base:** `6e7e6a052eb59d77ba748c3d3a08fce66fdbfcac`
**Evidence rule:** a criterion is satisfied only by a recorded command with a real
exit code. A summary is not evidence.

## 1. Acceptance dimensions (kept separate)

| Dimension | Meaning | MC-26 result |
| --- | --- | --- |
| D1 Internally implemented test workflows | The domain, adapter contract, state machines and harness exist and are exercised by real tests | see §2 |
| D2 Real provider sandbox verification | A connection to an approved provider sandbox | **NOT VERIFIED** — no merchant agreement, no sandbox authorisation |
| D3 Live commercial readiness | An order could be placed for a real customer | **NOT READY** — 0 orderable products |
| D4 Invoice issuance authorisation | A legally valid invoice may be issued | **NOT AUTHORISED** — no legal identity, no tax confirmation |
| D5 Subscription activation authorisation | A real recurring entitlement may be activated | **NOT AUTHORISED** — no billing contract, no merchant agreement |

A green D1 never implies D2–D5.

## 2. Criterion matrix

| ID | Criterion | Dimension | Verification | Result |
| --- | --- | --- | --- | --- |
| A-01 | Checkout eligibility refuses all 26 editions and 6 bundles, with named refusal reasons | D1 | MC-26 validator | **PASS** — validator MC26-02/03: 26 editions + 6 bundles refused with named reasons |
| A-02 | Forged readiness injection, forged approved SKU and unknown identity refused | D1 | adversarial | **PASS** — adversarial a2/a3/a4 refuse forged readiness, forged SKU and unknown identity |
| A-03 | Payment state machine legal/illegal transition table exact; state immutable | D1 | adversarial | **PASS** — 8 legal transitions exact; a5 asserts frozen state and nested Money (D-MC26-03 fixed) |
| A-04 | No client callback or success redirect confirms a payment | D1 | adversarial | **PASS** — a6: caller-built event refused FORGED_PAYMENT_CONFIRMATION from any state (D-MC26-02 fixed) |
| A-05 | Integer minor units, explicit currency, client amounts ignored, zero/negative/mismatch refused | D1 | adversarial | **PASS** — a7..a10: integer minor units, explicit currency, client amount ignored, bad amounts refused |
| A-06 | Duplicate checkout submission refused by idempotency key | D1 | adversarial | **PASS** — a11: DUPLICATE_CHECKOUT_ATTEMPT on reuse of an idempotency key |
| A-07 | Webhook signature missing/invalid/expired/replayed refused; duplicates absorbed idempotently | D1 | adversarial | **PASS** — a12..a15: missing/invalid signature, stale and far-future timestamps, replay refused; duplicate absorbed once |
| A-08 | Out-of-order, unknown tx, amount and currency mismatch route to reconciliation | D1 | adversarial | **PASS** — a16/a17: unknown, out-of-order, amount and currency mismatch route to RECONCILIATION_REQUIRED |
| A-09 | Invoice reaches at most DRAFT; LEGALLY_ISSUED unreachable | D1 | adversarial | **PASS** — a18: LEGALLY_ISSUED has no inbound transition; ceiling DRAFT |
| A-10 | Subscription reaches at most TEST entitlement; no real grant | D1 | adversarial | **PASS** — a19: ceiling is a SYNTHETIC_TEST grant; REAL_* unreachable |
| A-11 | Test adapter zero network, synthetic ids, unselectable in production | D1/D2 | adversarial | **PASS** — validator MC26-15: adapter unselectable in PRODUCTION, zero network calls |
| A-12 | Production bundle has 0 payment test code and 0 catalogue identifiers | D1 | build + validator | **PASS** — real production build: 206 built files, 0 MC-26 payment-test symbols (D-MC26-05 corrected the scan scope) |
| A-13 | All 20 adversarial boundaries fail closed | D1 | test suite | **PASS** — 20/20 validator + 24/24 adversarial incl. negative controls |
| A-14 | Typecheck, production build, preview build, negative binding, MC-25 and catalogue regressions green | D1 | command set | **PASS** — tsc PASS; production and preview builds PASS; negative binding rejected; MC-20 56/56, MC-22 56/56, MC-23 15/15, MC-24 13/13, MC-25 20/20; unit 108/108; E2E 140/140 |
| A-15 | Independent audit by a non-author; BLOCKER/MAJOR closed | D1 | audit record | **PASS** — native independent auditor (non-author): `PASS_INTERNAL_SCOPE`, 0 BLOCKER, 0 MAJOR; MINOR F-MC26-A1 fixed in `45fb6cb`; 3 INFO accepted and disclosed |
| A-16 | Zero real orders, payments, invoices, subscriptions | D1 | validator | **PASS** — validator MC26-01: all four counters zero |
| A-17 | External gates preserved open and unmodified | D1 | validator | **PASS** — validator MC26-18: 12 external gates intact and open |

## 3. Command set

```text
node scripts/run-tsc.mjs                              # typecheck, all declared projects
node scripts/test.mjs                                 # confined runner (mc20, data, mc23, mc25, mc26)
npm run test:mc26                                     # MC-26 validator
npm run test:mc26:unit                                # unit + adversarial
npm run test:mc25 && npm run test:mc25:unit           # MC-25 readiness regression
npm run check:mc25:data                               # generator drift gate
npm run test:mc24 && npm run test:mc24:unit           # configurator regression
npm run check:mc24:data                               # generator drift gate
npm run test:mc20                                     # catalogue regression
npm run build                                         # real Angular production build
npm run build:landing:preview                         # real preview build
npm run test:mc25:build                               # negative template binding check
npx playwright test -c playwright.catalog.config.ts --grep "@mc25|@mc26"
npm run format:check
```

## 4. Adversarial cases required by the mission (§12)

| # | Case | Assertion must be a REFUSAL |
| --- | --- | --- |
| 1 | NOT_ORDERABLE SKU checkout | refused before any payable session |
| 2 | Unknown SKU identity | refused |
| 3 | Forged approved SKU | refused |
| 4 | Forged readiness response | refused |
| 5 | Mutable transaction state | mutation rejected |
| 6 | Forged payment confirmation | refused |
| 7 | Client amount manipulation | server amount wins / refused |
| 8 | Currency mismatch | refused |
| 9 | Duplicate checkout submission | second refused |
| 10 | Duplicate webhook | absorbed, single effect |
| 11 | Webhook replay | refused |
| 12 | Invalid webhook signature | refused |
| 13 | Out-of-order payment events | reconciliation, not confirmed |
| 14 | Expired checkout confirmation | refused |
| 15 | Double refund | second refused |
| 16 | Unauthorized subscription activation | refused |
| 17 | Real entitlement from synthetic test | refused |
| 18 | Real invoice without legal identity | refused |
| 19 | Test adapter in production context | refused |
| 20 | Production bundle leaking payment test code | detected and fails |
