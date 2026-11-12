# MC-26 independent audit and remediation record

**Milestone:** MC-26/36
**Branch:** `feature/marea-mc26-checkout-payments`
**Auditor:** a reviewer who did not author any MC-26 code
**Rule:** an audit that did not run is not an audit. This record states exactly
what was executed and what was not.

## 1. Attempts made

| Attempt | Reviewer | Outcome |
| --- | --- | --- |
| 1 | Claude Code (external) | **DENIED ALL TOOLS.** The sandbox refused pwsh, Glob and Read on the worktree path, so the auditor could not run `git log` or any command. It issued **no verdict** and explicitly refused to invent one. |
| 2 | Claude Code (external, retry with narrower permissions) | **DENIED AGAIN.** Bash denied in "don't ask" mode and Read denied for the worktree. Again issued **no verdict**, correctly, and did not attempt to bypass the denial. |
| 3 | Native DSH subagent, `deepseek-official/deepseek-v4-pro`, time-boxed | **COMPLETED** — `PASS_INTERNAL_SCOPE`, 0 BLOCKER, 0 MAJOR. See §2. |

A fourth (preceding) native attempt ran ~22 minutes without reporting and was
interrupted with **no findings**; that is recorded as an unsuccessful attempt, not
as a pass, and it was replaced by the time-boxed attempt above.

The two external attempts are recorded as failures of the environment, not as
passes. No verdict was fabricated for either.

## 2. Audit result (native reviewer)

**Reviewer:** a native DSH subagent (`deepseek-official/deepseek-v4-pro`) that did
not author any MC-26 code. Procedure mutation-tested in a throwaway copy.

### Verdict

```
VERDICT: PASS_INTERNAL_SCOPE
BLOCKER: 0    MAJOR: 0    MINOR: 1    INFO: 3
```

Scope limit stated by the auditor itself: `PASS_INTERNAL_SCOPE` covers internally
verifiable test workflows only; it says nothing about D2–D5.

### Commands executed by the auditor

| Command | Result |
| --- | --- |
| MC-26 validator | 20/20 PASS, exit 0 |
| MC-26 unit + adversarial | 24/24, exit 0 |
| `node scripts/run-tsc.mjs` | both projects exit 0 |

### Attacks performed (38 probes)

The auditor reported its own two initial probe failures as **its own wrong
function signatures**, not domain defects, and re-ran them correctly — flagged
rather than quietly reported as 38/38.

- **Payment forgery:** copies of a genuine minted event via spread, `Object.assign`,
  `structuredClone`, JSON round-trip, `Object.create`, `Reflect.ownKeys` clone,
  prototype clone and a hand-built `verified: true` — **all refused**
  `FORGED_PAYMENT_CONFIRMATION`, while the genuine event is accepted (no
  over-blocking). Frozen-record mutation no-ops; a genuine `CAPTURED` minted for a
  different intent → `ILLEGAL_PAYMENT_TRANSITION`.
- **Orderability:** real editions/bundles refused in both `PRODUCTION` and `TEST`;
  `MC26-TESTONLY-` refused in `PRODUCTION`; env-var bypasses (`NODE_ENV=test`,
  `MC26_CONTEXT`, `MC26_TEST`, `MODE`) did not flip eligibility; malformed targets
  refused; no second orderability flag found.
- **Money:** floats, zero, negative, lowercase/over-long/empty currency, numeric
  strings, `NaN`, `Infinity` all refused by `parseMoney`; every embedded `Money`
  frozen and authoritative.
- **Webhook:** all eleven outcomes observed as specified, including far-future
  rejection, `DUPLICATE_ABSORBED` for identical content versus `WEBHOOK_REPLAY`
  for the same id with different content.
- **Ceilings:** exhaustive sweep over every invoice state, including hand-forged
  `LEGALLY_ISSUED` records with attacker-supplied legal identity → **0** reaches;
  `INVOICE_TRANSITIONS` has no inbound edge; real subscription activation refused
  on both branches for all 8 flag combinations.
- **Vacuous-test check (the most valuable step):** the auditor copied the repo to a
  temp directory and mutated the safeguards. Neutralising the provenance guard →
  **exit 1, `a6` red**. Neutralising the `isKnownEdition` refusal → **exit 1, `a1`
  red** with `refused as UNKNOWN_TARGET, expected NOT_ORDERABLE`. **Both mutants
  killed**, proving the suite discriminates rather than passing vacuously.

### Findings and disposition

| ID | Severity | Finding | Disposition |
| --- | --- | --- | --- |
| F-MC26-A1 | MINOR | `transitionPayment` did not itself re-check event amount/currency; binding lived only in `reconcileEvent`. Safe while events are non-forgeable, but lacking defence in depth. | **FIXED** — `45fb6cb`: a state record can carry the authoritative amount, which the state machine re-checks. Asserted in `a6` and mutation-tested (guard neutralised → red). |
| F-MC26-A2 | INFO | No README/module-boundary document inside `src/app/marea-commerce`; trust boundaries live in the milestone document. | **ACCEPTED** — the milestone document is the single normative source; duplicating it in-tree would create a second authority. |
| F-MC26-A3 | INFO | Webhook signature is non-cryptographic FNV-1a over a synthetic key, correctly labelled. | **ACCEPTED and disclosed** — RES-MC26-11; never presented as real HMAC. |
| F-MC26-A4 | INFO | `postInvoice()` returns `ok: true` on a `PREVIEW` invoice (`UNPOSTED → POSTED`). This is accounting state, not legal issuance, and does not change `record.state`. | **ACCEPTED** — not a ceiling breach; recorded here so `ok: true` is not misread as issuance. |

### What the auditor could NOT verify

Full catalogue E2E, `npm run build` (cited from the captain's run), Playwright/a11y,
live provider sandbox (does not exist), crash-safe durability (in-memory store
only), legal issuance authority, subscription SLA. No WCAG conformance claimed.

The captain separately ran the full catalogue E2E (**140/140**), the production
build, and the production-bundle scan (**206 files, 0 MC-26 symbols**).

## 3. Captain-run adversarial verification (independent of the implementers)

The captain did not author the domain or the suites, and attacked the delivered
code directly. This surfaced a defect the authors' own suite did not catch:

| ID | Defect | Class | Evidence |
| --- | --- | --- | --- |
| D-MC26-06 | Provenance was a copyable `Symbol`: harvesting one token from any legitimate event let a caller forge `CAPTURED` at an arbitrary amount and currency. | **BLOCKER** | `captured with harvested token, amount 1 ZZZ -> CAPTURED (BYPASS)` before the fix; all copy vectors REFUSED after (`c7c1a07`). |

## 4. Defects found across the milestone and their disposition

| ID | Class | Found by | Disposition |
| --- | --- | --- | --- |
| D-MC26-01 | MAJOR | Captain probe | FIXED — two-sided webhook freshness |
| D-MC26-02 | BLOCKER | `test-automation` | FIXED — runtime provenance check |
| D-MC26-03 | MAJOR | `test-automation` | FIXED — immutable nested `Money` |
| D-MC26-04 | inherited gap | `test-automation` | FIXED — MC-25 bundle assertion |
| D-MC26-05 | control scope | Captain | FIXED — production-leak scan scope |
| D-MC26-06 | BLOCKER | Captain attack | FIXED — module-private capability |

## 5. What remains NOT verified

- No live payment provider or provider sandbox execution.
- No durable persistence; crash-safe recovery not proven.
- No legal/fiscal invoice issuance authority.
- No real subscription activation authority.
- The webhook signature is non-cryptographic FNV-1a over a synthetic key, by
  design and disclosed; it is **not** authentication against an adversary.
- Manual assistive-technology testing not run; no WCAG conformance claimed.
