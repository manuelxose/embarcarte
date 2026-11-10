# MC-32 acceptance ledger (open)

Current scheduling decision: physical implementation, HIL and independent physical
safety review are deferred and recorded as `NOT_RUN`. Historical `BLOCKED`
entries below record the earlier assessment; they do not authorize operation.

The owner waived independent review and accepted an isolated test-software scope.
Production identity, physical tests and redistribution approvals are outside that
scope and do not prevent testing. They are not thereby verified or granted.
The supplied continuation refers to D1-D14 without defining their identities;
the areas below are not asserted to be that original mapping. Earlier references
to independent audit in the historical table are superseded by this decision.

## Current isolated-software checks

- PASS: the cross-repository heading test negotiates, authenticates and projects
  an admitted observation; rejection and replay do not update the projection.
- PASS: the simulator interface validates signed versioned requests and separate
  observation, configuration, simulation-control and safety-stop grants. It
  rejects physical actuation. See Open Marine `MC32-SIMULATOR-CONTRACT.md` and
  `authenticated-simulation.test.ts`.
- PASS: Open Marine workspace tests and lint exited 0; HIL is outside the agreed
  test scope, and 347 existing UI lint warnings remain.
- PARTIAL: the full set of requested contract families and adversarial cases has
  not been demonstrated. These remain software work, not external blockers.

| Historical requirement / repository / owner             | Evidence and next change at the original acceptance assessment                                                                                                                                                           | Historical status                                                                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| Versioned contracts; both; integration agent            | Observation producer negotiation tested in `scripts/mc32-cross-repo.test.ts`; ten required contract families and consuming runtimes remain incomplete.                                                                   | FAIL; independent audit required                                                          |
| Application integration; both; integration agent        | Authorized test-runtime heading projection and read now provide an observable effect; production application integration remains unimplemented. Independent re-review is required.                                       | FAIL; independent audit required                                                          |
| Production identity; Embarcarte; security agent         | Test-only synthetic credentials; production admission disabled. Implement verified provisioning and trust chain.                                                                                                         | BLOCKED; provisioning authority                                                           |
| Replay retention; Embarcarte; security agent            | `MC32-REPLAY-RETENTION.md` and 9 ingestion tests cover cleanup, restart, rollback, races and clock. Verify deployed persistence and independent audit.                                                                   | PARTIAL; deployment owner                                                                 |
| Command interface; Open Marine; security agent          | Isolated authenticated simulator exists; full operation-class contracts and production transport remain incomplete.                                                                                                      | FAIL; independent audit required                                                          |
| Safety simulation; both; integration agent              | `MC32-SAFETY-SIMULATION.md` and Open Marine `MC32-SAFETY-EVIDENCE.md` map software evidence and remaining gaps. Complete missing executable failures and independent review.                                             | PARTIAL                                                                                   |
| Physical safety; Open Marine; safety agent              | No physical evidence; HIL tests skipped.                                                                                                                                                                                 | BLOCKED; independent safety engineer and installation owner                               |
| Workspace tests; Open Marine; lead                      | `npm test` exit 0; two HIL and two UI tests skipped. Tile-server test added.                                                                                                                                             | PARTIAL; physical HIL and skipped UI cases                                                |
| Lint; Open Marine; lead                                 | `npm run lint` exit 0, 347 UI warnings.                                                                                                                                                                                  | PARTIAL; warnings remain                                                                  |
| Vulnerabilities; both; supply-chain agent               | Open Marine production audit zero after dependency updates; Embarcarte audit 16 moderate development findings. Desktop chart Playwright passed 2/2; broader migration validation and independent security review remain. | PARTIAL                                                                                   |
| npm SBOM; both; supply-chain agent                      | Lockfile SBOM checks and mutation tests pass in both. Completeness beyond npm remains open.                                                                                                                              | PARTIAL                                                                                   |
| Non-npm inventory and notices; both; supply-chain agent | Existing registers identify gaps; per-component origin, obligations and verified notices remain incomplete.                                                                                                              | BLOCKED; rights holders and legal authority                                               |
| Adversarial verification; both; all engineers           | Replay, invalid identity, version mutation and supply-chain checks exist; mandatory matrix is incomplete. Complete non-vacuous mutations and independent rerun.                                                          | FAIL                                                                                      |
| Final acceptance; both; independent auditor             | Preliminary review identified missing integration and clock issue; latter corrected and tested. Final review was interrupted by agent usage limit.                                                                       | FAIL; independent re-audit, exact final revisions and original dimension mapping required |

MC32_INTERNAL_IMPLEMENTATION = PARTIAL; MC32_VERDICT = PARTIAL;
INDEPENDENT_REVIEW = WAIVED_BY_OWNER; MC33_READY = false until the remaining
test-software implementation and verification are completed.
