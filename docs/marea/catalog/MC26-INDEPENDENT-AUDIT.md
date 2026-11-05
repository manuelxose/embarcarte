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
| 3 | Native DSH subagent, `deepseek-official/deepseek-v4-pro` | see §2 |

The two external attempts are recorded as failures of the environment, not as
passes. No verdict was fabricated for either.

## 2. Audit result (native reviewer)

See the findings below, which are the auditor's own, reproduced with the
captain's remediation alongside.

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
