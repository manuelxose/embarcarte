# MC-26 → MC-27 handoff

**From:** MC-26 — checkout, payments, invoices and subscription test flows
**To:** MC-27 — customer portal: vessels, device/serial ownership, entitlements, renewals, licenses
**Branch handed over:** `feature/marea-mc26-checkout-payments`
**Base:** `6e7e6a0` (verified MC-25 head), not merged
**MC-27 started:** **NO**

## 1. What MC-26 hands over

| Surface | State | Reuse guidance |
| --- | --- | --- |
| Readiness gate | `evaluateSkuReadiness(editionId)` (`mc25-readiness/1.0.0`) | **Unchanged and authoritative.** MC-27 must not add a second orderability flag. |
| Transaction domain | `src/app/marea-commerce/` (10 modules) | Reuse the money model, the payment state machine and the webhook reconciliation. Do **not** fork them. |
| Provider adapter contract | `provider-adapter.ts` (interface only) | A real integration must implement this interface behind the same refusal rules, and must never let the test adapter become selectable. |
| Payment state machine | 8 states, 8 transitions, runtime provenance token | Any new transition (e.g. a refund reversal) requires a documented state, a test and a spec update. |
| Webhook processing | signature/freshness/replay/dedupe + reconciliation routing | Two-sided freshness is normative. The signature is **non-cryptographic** and must be replaced by a provider HMAC before real use. |
| Invoice model | ceiling `DRAFT` | MC-27 must **not** raise the ceiling; issuance needs legal identity, tax confirmation and a numbering authority that do not exist. |
| Subscription model | ceiling synthetic grant | MC-27 owns entitlements; it must keep real grants impossible until a billing contract exists. |
| Internal preview | `internal/catalog/payments` (ES/EN) | Follow the same loopback/noindex pattern for any portal preview. |
| Test harness | `scripts/check-mc26-transactions*.mjs`, `scripts/test.mjs` | Extend the same validator; keep the stages **required**, not optional. |

## 2. Things MC-27 must NOT assume are solved

1. **No merchant agreement.** `GATE-PAYMENTS` is BLOCKED; no live payment, no
   sandbox provider run, no PCI scope decision.
2. **No durable persistence.** Idempotency and reconciliation were proven against
   an in-memory test store only. Crash-safe recovery is **NOT VERIFIED**. A real
   portal with tenant isolation needs an authorized persistence contract first.
3. **No legal entity, tax configuration or invoice numbering.**
4. **No billing contract** — so no subscription can be activated, renewed or
   charged, and no renewal notice obligation can be met.
5. **No privacy basis.** `GATE-PRIVACY-DPA-DPIA` is BLOCKED; there is no
   controller/processor map, and MC-26 deliberately stored no personal data.
6. **No customer accounts.** MC-26 created none.
7. **Zero real orders.** All 26 editions and 6 bundles remain `NOT_ORDERABLE`.

## 3. MC-27's own prerequisites (not created by MC-26)

- An authorized authentication and tenant-isolation model.
- An approved data-persistence contract with export and delete.
- An audit log for ownership and entitlement changes.
- A device/serial identity model, which does not exist.
- Privacy basis for storing vessel and personal data.

## 4. Invariants MC-27 must preserve

- MC-25 readiness is the only source of orderability.
- A canonical edition is never an approved SKU; the merchant SKU registry is empty.
- `NOT_APPLICABLE` is not approval.
- Real entitlements require a billing contract; a synthetic grant is not a right.
- No public route, indexation or publication without explicit authorization.
- Every refusal names the prerequisite, the blockers and the evidence.

## 5. Reusable verification commands

```text
node scripts/run-tsc.mjs
node scripts/test.mjs
npm run test:mc26 && npm run test:mc26:unit
npm run test:mc25 && npm run test:mc25:unit
npm run test:mc26:e2e
npm run test:mc25:build        # run ALONE; a concurrent build contends for dist/
```

## 6. Explicit instruction

MC-26 does not start MC-27. Starting it requires a separate explicit
instruction. MC-26 is unmerged and unpushed; MC-27 must branch from a verified
MC-26 delivery HEAD, not from this working tree.
