# MC-26 security and privacy verification

**Branch:** `feature/marea-mc26-checkout-payments`
**Rule:** a control is only claimed where it was executed. Reachability is not
authority; every control below is enforced in business logic and refuses a direct
invocation that bypasses the UI entirely.

## 1. Trust boundaries and where each is enforced

| Boundary | Control | Enforced in | Verified by |
| --- | --- | --- | --- |
| T1 Orderability | `commercialOrderability !== 'ORDERABLE'` refuses | `checkout-eligibility.ts` → `evaluateSkuReadiness` | MC26-02/03: 26 editions + 6 bundles refused |
| T2 Catalogue vs test | `MC26-TESTONLY-` namespace, refused outside a TEST context | `evaluateCheckoutEligibility` | a-case: PRODUCTION → `TEST_TARGET_IN_PRODUCTION_CONTEXT` |
| T3 Money | integer minor units, explicit currency, frozen | `money.ts` (`parseMoney`, `makeMoney`) | a5: mutation throws, intent stays `19900 EUR` |
| T4 Card data | no card/CVV/magnetic-stripe collection or storage anywhere | no such type, field or endpoint exists | validator MC26-16: no card-data primitive in the domain |
| T5 Payment confirmation | runtime provenance token; no client path confirms | `payment-state-machine.ts` | a6: caller-built event refused from every state |
| T6 Secrets | no secret in source, bundle or logs; synthetic key marked non-secret | `webhook.ts` (`signingKeyIsSecret: false`) | validator scan; bundle scan |
| T7 Public surface | no public route, endpoint or payment link | preview only, loopback + Host allow-list | MC20-29, MC25-12/13; E2E non-loopback 403 |
| T8 Legal issuance | ceiling `DRAFT`; `LEGALLY_ISSUED` has no inbound edge | `invoice.ts` | a18 |
| T9 Persistence | in-memory test store only; no customer data, no account | `InMemoryCheckoutStore` | validator MC26-01 |
| T10 External authority | no gate closed, no provider contact, no publication | all modules | MC26-18: 12 gates intact |

## 2. What MC-26 does NOT claim

- **No PCI scope claim of any kind.** MC-26 never touches card data because it
  collects none; that is not an assessment of any payment provider.
- **No live payment or provider sandbox verification.** The only executed adapter
  is the offline deterministic test adapter.
- **No durable or crash-safe persistence.** Idempotency and reconciliation are
  exercised against an in-memory store; crash recovery is **NOT VERIFIED**.
- **No legal, fiscal or invoice-issuance compliance.**
- **No WCAG conformance.** axe reports 0 critical/serious, but manual
  screen-reader and assistive-technology testing is **NOT RUN**.

## 3. Known limitation: the webhook signature is not cryptographic

The webhook signature is a deterministic **FNV-1a** digest over a **synthetic,
non-secret** test key (`WEBHOOK_TEST_SIGNING_KEY = 'MC26-TESTONLY-WEBHOOK-KEY-NOT-A-SECRET'`),
and the module states `signatureAlgorithm: 'FNV1A_TEST_ONLY_NON_CRYPTOGRAPHIC'`,
`signingKeyIsSecret: false`.

This proves the *pipeline* — that verification runs before any state transition,
that missing/invalid/expired/replayed events are refused in the right order —
but it proves **nothing about authenticity against an adversary**. A real
integration must supply a provider HMAC secret, which does not exist. Recorded as
RES-MC26-11.

## 4. Confinement and its exact limits

The ENGINE-03 Windows ACL sandbox confines **writes and deletes only**, to the
worktree root plus a private temp directory. Reads, secret reads, environment
visibility and network egress are **not** confined. No MC-26 command performs a
network call, but that is a property of the code, not of the sandbox.

Grants leave standing ACL edits and a Low-integrity label on the root; the
worktrees are disposable and the residue is documented per ENGINE-03.

## 5. Personal data

MC-26 processes **no personal customer data and creates no customer account**.
Synthetic fixtures use clearly synthetic identities and identifiers. With
`GATE-PRIVACY-DPA-DPIA` BLOCKED and no approved privacy basis, this is the only
permitted position, and no data store was introduced that would require one.
