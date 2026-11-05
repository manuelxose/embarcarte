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
| A-01 | Checkout eligibility refuses all 26 editions and 6 bundles, with named refusal reasons | D1 | MC-26 validator | pending |
| A-02 | Forged readiness injection, forged approved SKU and unknown identity refused | D1 | adversarial | pending |
| A-03 | Payment state machine legal/illegal transition table exact; state immutable | D1 | adversarial | **partial** — nested `Money` mutability found (D-MC26-03) and fixed via `makeMoney`; suite pending |
| A-04 | No client callback or success redirect confirms a payment | D1 | adversarial | **partial** — provenance token added (D-MC26-02); suite pending |
| A-05 | Integer minor units, explicit currency, client amounts ignored, zero/negative/mismatch refused | D1 | adversarial | pending |
| A-06 | Duplicate checkout submission refused by idempotency key | D1 | adversarial | pending |
| A-07 | Webhook signature missing/invalid/expired/replayed refused; duplicates absorbed idempotently | D1 | adversarial | pending |
| A-08 | Out-of-order, unknown tx, amount and currency mismatch route to reconciliation | D1 | adversarial | pending |
| A-09 | Invoice reaches at most DRAFT; LEGALLY_ISSUED unreachable | D1 | adversarial | pending |
| A-10 | Subscription reaches at most TEST entitlement; no real grant | D1 | adversarial | pending |
| A-11 | Test adapter zero network, synthetic ids, unselectable in production | D1/D2 | adversarial | pending |
| A-12 | Production bundle has 0 payment test code and 0 catalogue identifiers | D1 | build + validator | pending |
| A-13 | All 20 adversarial boundaries fail closed | D1 | test suite | pending |
| A-14 | Typecheck, production build, preview build, negative binding, MC-25 and catalogue regressions green | D1 | command set | pending |
| A-15 | Independent audit by a non-author; BLOCKER/MAJOR closed | D1 | audit record | pending |
| A-16 | Zero real orders, payments, invoices, subscriptions | D1 | validator | pending |
| A-17 | External gates preserved open and unmodified | D1 | validator | pending |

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
