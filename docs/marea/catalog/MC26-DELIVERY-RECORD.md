# MC-26 delivery record

**Milestone:** MC-26/36 — Checkout, payments, invoices and subscription test flows (hosted/tokenized only)
**Branch:** `feature/marea-mc26-checkout-payments`
**Base:** `6e7e6a052eb59d77ba748c3d3a08fce66fdbfcac` — the verified MC-25 delivery HEAD
**Persistent worktree:** `C:\Users\Admin\Documents\workspace\wt-mc26\integration` (ENGINE-03 lifecycle id `mc26-integration`)
**Delivery HEAD:** `cab2d7cf2167d5fe7bc601e788a256236b660535`
**Commits from base:** 29
**Date:** 2026-11-05
**State:** local branch, **unpushed**, **unmerged**, draft PR not yet opened

## 1. Verdict dimensions (kept separate)

| Dimension | Result |
| --- | --- |
| D1 Internally implemented test workflows | see §6 |
| D2 Real provider sandbox verification | **NOT VERIFIED** — no merchant agreement, no sandbox authorisation |
| D3 Live commercial readiness | **NOT READY** — 0 orderable products |
| D4 Invoice issuance authorisation | **NOT AUTHORISED** — no legal entity, no tax confirmation |
| D5 Subscription activation authorisation | **NOT AUTHORISED** — no billing contract |

## 2. Commit lineage (19 commits from `6e7e6a0`)

| Commit | Content |
| --- | --- |
| `d5aa03c` | Scope contract, transaction architecture, acceptance matrix, risk register |
| `c063b4d` | Transaction domain — 10 modules under `src/app/marea-commerce/` |
| `1088c27` | Two-sided webhook freshness + defect D-MC26-01 |
| `ce1e246` | Non-forgeable provider-event provenance (D-MC26-02) |
| `c35758d` | T5 recorded as runtime-enforced |
| `de14cc3` | Immutable nested Money via `makeMoney` (D-MC26-03) |
| `ef2c090` | D-MC26-03/04 + normative payment check order |
| `e1e58f6` | MC-25 vacuous bundle assertion fixed (D-MC26-04) |
| `a52bf37` | Validator, 20-case adversarial suite, confined runner wiring |
| `f5072ac` | Internal transaction preview UI, ES/EN copy, `@mc26` E2E |
| `0e6553a` | Production-leak scan scope correction (D-MC26-05) |
| `c7c1a07` | Module-private provenance capability (D-MC26-06) |
| `45fb6cb` | Defence in depth: event amount re-checked in the state machine (F-MC26-A1) |
| `60e9dcc` | Measured test/build evidence and acceptance results |

Merge commits: `a5347cb`, `43e48fb`, `11b9d8f`, `f2d8706`.

Three contributor branches, one writer each: `feature/marea-mc26-a-domain`,
`feature/marea-mc26-b-validator`, `feature/marea-mc26-c-ui`. The captain
integrated them with fast-forward where the branch had diverged only by its own
commits and an explicit merge otherwise; no conflict was auto-resolved.

## 3. Deliverables

1. **Scope contract** — `MC26-SCOPE-CONTRACT.md`
2. **Transaction architecture and trust boundaries** — `MC26-TRANSACTION-ARCHITECTURE.md` (layers A–J, boundaries T1–T10, refusal codes, state vocabularies)
3. **Checkout eligibility engine** — `src/app/marea-commerce/checkout-eligibility.ts`
4. **Hosted/tokenized provider adapter contract** — `provider-adapter.ts` (interface only, no live client)
5. **Deterministic isolated test adapter** — `test-adapter.ts` (zero network, synthetic ids, unselectable in production)
6. **Payment lifecycle** — `payment-state-machine.ts` (8 states, 8 legal transitions, runtime provenance)
7. **Webhook signature, idempotency and reconciliation** — `webhook.ts`
8. **Invoice test lifecycle** — `invoice.ts` (ceiling `DRAFT`)
9. **Subscription test lifecycle** — `subscription.ts` (ceiling synthetic grant)
10. **Internal test interface** — `internal/catalog/payments` (ES+EN), loopback-only, noindex
11. **Security and privacy verification** — `MC26-SECURITY-AND-PRIVACY.md`
12. **Acceptance matrix** — `MC26-ACCEPTANCE-MATRIX.md`
13. **Adversarial test evidence** — `MC26-TEST-AND-BUILD-EVIDENCE.md` §8
14. **Real Angular build evidence** — same document §3–§4
15. **Independent audit and remediation** — `MC26-INDEPENDENT-AUDIT.md`
16. **Residual risk and inherited debt** — `MC26-RISK-AND-INHERITED-DEBT.md`
17. **Executive report (Spanish)** — `MC26-EXECUTIVE-REPORT-ES.md`
18. **MC-27 handoff** — `MC26-MC27-HANDOFF.md`

## 4. What remains zero

```
REAL_ORDERS_CREATED = 0
REAL_PAYMENTS_CAPTURED = 0
REAL_INVOICES_ISSUED = 0
REAL_SUBSCRIPTIONS_ACTIVATED = 0
```

## 5. External gates — unchanged, still blocking

TRADEMARK_LEGAL_CLEARANCE = NOT_GRANTED · MAREA_PUBLIC_USE = NO_GO ·
SOURCE_IP_CLEARANCE = NOT_CLEARED · LICENSING_RIGHTS_GRANTED = false ·
PRICE_APPROVED = NONE · COMMERCIAL_AVAILABILITY = NOT_FOR_SALE ·
PUBLICATION_AUTHORIZED = false · INDEXATION_AUTHORIZED = false ·
PRODUCTION_DEPLOYMENT = NOT_AUTHORIZED · GATE-PRIVACY-DPA-DPIA = BLOCKED ·
GATE-PAYMENTS = BLOCKED · PILOT_SAFETY_GATE = BLOCKED

No internal success closed any gate.

## 6. Operations NOT performed

No merge, no deploy, no publication, no indexation, no real order, no real
payment, no real invoice, no real subscription, no provider contact, no
customer account, no personal data processing, no MC-27 work.

## 7. Operational limitations

- Both external Claude Code audit attempts were denied all tool access by their
  sandbox and honestly issued no verdict; the independent audit was therefore
  performed by a native subagent.
- Windows ACL confinement bounds writes and deletes only; read, secret-read and
  network egress are not confined. Security is reported as a separate dimension.
- `test:mc25:build` must run alone; a concurrent production build contends for
  `dist/` and produces a spurious failure.
