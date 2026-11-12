# MC-26 test and build evidence

**Branch:** `feature/marea-mc26-checkout-payments`
**Worktree:** `C:\Users\Admin\Documents\workspace\wt-mc26\integration`
**Rule:** every line below is a command that ran with a real exit code. A test
that did not run is not passing.

## 1. Confined verification runner

```
node scripts/test.mjs
```

Result: **PASS — 9/9 stages green**.

| Stage | Result |
| --- | --- |
| mc20 (catalogue) | PASS — 56/56 |
| data (catalogue generator) | PASS |
| mc23data (bundle generator) | PASS |
| mc23 (bundles) | PASS — 15/15 |
| unit (bundles) | PASS — 16/16 |
| mc25 (governance validator) | PASS — 20/20 |
| mc25unit | PASS — 58/58 |
| mc26 (transaction validator) | PASS — 20/20 |
| mc26unit (adversarial) | PASS — 24/24 |

## 2. TypeScript

```
node scripts/run-tsc.mjs
```

`tsconfig.app.json` exit 0, `preview/landing/tsconfig.json` exit 0 → **PASS**.

## 3. Real Angular builds

```
npm run build                  # production
npm run build:landing:preview  # internal preview
npm run test:mc25:build        # real-build gate incl. negative binding
```

| Command | Result |
| --- | --- |
| `npm run build` | exit 0 — production output written to `dist/embarcarte` |
| `npm run build:landing:preview` | exit 0 |
| `npm run test:mc25:build` | **VERDICT: PASS** — preview and production builds succeed **and** an invalid template binding is rejected (`mc25DeliberatelyMissingBinding`, EXIT 1 as required), no fixture leaked |

Note: an early run of `test:mc25:build` reported FAIL because a production build
was running concurrently and contended for `dist/`. Re-run alone, it is PASS.
Recorded here rather than hidden.

## 4. Production bundle isolation (A-12)

Production output scanned after a real `npm run build`:

```
166 production sources clean; 206 built files carry 0 MC-26 payment-test symbols
```

Independent earlier scan of `dist/embarcarte` (206 files) for `MC26-TESTONLY`,
`marea-commerce`, `evaluateCheckoutEligibility`, `mintVerifiedEvent`,
`WEBHOOK_TEST_SIGNING_KEY`, `OFFLINE_TEST` → **CLEAN**.

## 5. End-to-end

```
npm run test:mc26:e2e                 # playwright.catalog.config.ts --grep @mc26
npx playwright test -c playwright.catalog.config.ts
```

| Command | Result |
| --- | --- |
| MC-26 E2E (`@mc26`) | **24/24 passed** (27.6 s) |
| Full catalogue E2E | **140/140 passed** (3.6 min) |

Accessibility: axe reports **0 critical / 0 serious** for ES and EN. No horizontal
overflow at 1440 / 768 / 390 / 320 px. Manual AT/screen-reader testing is
**NOT RUN** — no WCAG conformance is claimed.

## 6. Regression suites

| Command | Result |
| --- | --- |
| `check-mc25-governance.mjs` | 20/20 PASS |
| `check-mc25-governance.test.mjs` | PASS |
| `check-mc24-configurator.mjs` | 13/13 PASS |
| `check-mc24-configurator.test.mjs` | PASS |
| `check-mc20-catalog.mjs` | 56/56 PASS |
| three unit suites together | **108/108 pass, 0 fail** |

## 7. Deterministic generator drift

```
npm run check:mc25:data
```

`MC-25 governance data: up to date (9 families, 26 editions, 26 SKU candidates,
13 release gates)` → **PASS**.

## 8. Adversarial evidence (the 20 required boundaries)

All 20 are registered and asserted as refusals (`a1`…`a20`), guarded by a
negative control `n1` that proves the assertions, the leak detector and the
refusal helper can fail. The suite registers exactly 20 cases and the guard
fails if that number changes.

Cases proven by direct probing during the milestone, beyond the suite:

| Probe | Result |
| --- | --- |
| Webhook timestamp ~31 years in the future | REFUSED `WEBHOOK_TIMESTAMP_EXPIRED` (was ACCEPTED — defect D-MC26-01) |
| Caller-built event `verified: false` from `SESSION_CREATED` | REFUSED `FORGED_PAYMENT_CONFIRMATION` (was AUTHORIZED — D-MC26-02) |
| Caller-built event `verified: true`, amount `999999`, currency `ZZZ` | REFUSED `FORGED_PAYMENT_CONFIRMATION` (reached CAPTURED — D-MC26-02) |
| Mutating `intent.amount.amountMinor` after creation | REFUSED (throws); intent stays `19900 EUR` (was mutable — D-MC26-03) |
| Legitimate path webhook → reconcile → transition | `AUTHORIZED` → `CAPTURED` → `REFUNDED` |
| Second refund | REFUSED `DOUBLE_REFUND_REJECTED` |

## 9. Explicitly NOT verified

- No live payment provider and no provider sandbox: **NOT VERIFIED**.
- No durable persistence: crash-safe webhook recovery **NOT VERIFIED**.
- No legal/fiscal invoice issuance: **NOT AUTHORISED**.
- No real subscription or recurring charge: **NOT AUTHORISED**.
- Manual accessibility / assistive-technology testing: **NOT RUN**.
