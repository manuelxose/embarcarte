# MC-32 contract coverage — isolated runtime

This is not production acceptance. The Open Marine workspace package
`@omi/marine-data-contract`, source `src/mc32-simulation.ts`, defines the
`org.openmarine.mc32.simulation-response` contract, version 2. The cross-repo
test resolves the actual Open Marine package and passes its validator into the
Embarcarte in-process client. No package is copied. This test arrangement is
not a published production dependency or a transport trust channel. A reviewed
local fingerprint and a fresh-build comparison detect contract or lockfile drift;
see `MC32-CONTRACT-PIN.md`.
The tested Open Marine revision is `6ac121a0828678fc91593f2209a348864dc3372c`.
Version 2 adds a recovery-denial code; consumers of version 1 reject it and
must be upgraded. Signed simulator requests and safety events remain version 1.
The expected response version is an in-process argument, not part of the signed
request. The preserved raw `execute` interface does not negotiate a response.

The owner has excluded rights and legal authorization from the project-phase
acceptance criteria. Those topics are `NOT_RUN`, not approvals or prerequisites
for this technical assessment. Separate historical checks and their outputs
are retained as evidence and are not counted as technical test failures.

| Family                              | Producer → consumer; validator and evidence                                                                                                                                                                                               | Status                                                                                          |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Application requests/responses      | Signed application request → `AuthenticatedSimulation.execute`; response v2 → `mc32-simulation-client.mjs`, validated by the Open Marine contract package and bound to action, device, epoch and configured capability ceiling.           | PARTIAL: isolated, no production transport; response authenticity relies on in-process binding. |
| Device identity/lifecycle           | Simulator generates device ID and epoch; signed request checks both, and the client checks its configured binding.                                                                                                                        | PARTIAL: synthetic identity only; no production provisioning or lifecycle.                      |
| Capabilities                        | Simulator reports the authenticated grant in observation response; application validates the known actions and configured capability ceiling.                                                                                             | PARTIAL: isolated grant, not production capability authority.                                   |
| Observation/telemetry               | Open Marine heading and speed producer → negotiated Embarcarte test ingestion → authorized projections. Strict version, source, units, time and replay validation; a shared contract validator is required by the test ingestion.         | PARTIAL: no production admission or release-pinned shared dependency.                           |
| Configuration                       | Signed request → simulator grant, bounds and simulated-stop checks → simulated world; v2 structured result → client.                                                                                                                      | PARTIAL: isolated only.                                                                         |
| Session/authorization               | Test issuer requires per-principal HMAC proof, a fresh single-use challenge, bounded expiry and revocation; simulator requests are signed and ingestion sessions are credential/device/source bound.                                      | PARTIAL: synthetic keys and in-process issuance do not establish production identity.           |
| Simulation commands                 | Signed request → simulator grant, instance, time and nonce checks → simulated stop/reset; structured result → client.                                                                                                                     | PARTIAL: no production command transport.                                                       |
| Safety events/recovery              | Authenticated simulator stop/reset → version 1 simulated-safety-event → application validates identity, action, nonce and simulated state; configuration is rejected while stopped and recovery requires simulated healthy prerequisites. | PARTIAL: the in-process stream is not production transport or physical safety evidence.         |
| Command dispatch/physical actuation | Simulator dispatch rejects unsupported actions; command HTTP API rejects writes.                                                                                                                                                          | PARTIAL: no production dispatch contract.                                                       |
| Errors                              | Simulator rejection → v2 structured error → client exact-field and error-code validation.                                                                                                                                                 | PARTIAL: isolated response contract only; no authenticated transport.                           |
| Version compatibility               | Response v2 is checked on every client request; a successful authenticated observation is required before mutating client requests. Existing telemetry negotiation checks version 1.0.                                                    | PARTIAL: no release-pinned shared package or complete version negotiation for all families.     |

Run the fingerprint and cross-repository tests from Open Marine after building
`@omi/marine-data-contract`, with `MC32_EMBARCARTE_PATH` pointing at this
worktree: `npm run test:mc32:cross`.
The simulator contract test exercises real signed requests, configuration,
stop, recovery, capability reporting, invalid signatures, replay, incompatible
responses, identity substitution and physical-actuation refusal. Fixtures and
credentials are synthetic. The existing observation test remains intact.

## D1–D14 assessment

| Dimension                             | Status         | Evidence / remaining requirement                                                                                                                   |
| ------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 Versioned contracts                | PARTIAL        | Simulator response v2 and observation v1.0 exist; other required families are not fully specified or validated.                                    |
| D2 Application/device/data separation | PARTIAL        | Isolated in-process consumer and test ingestion; production boundaries remain unimplemented.                                                       |
| D3 Trusted identity                   | PARTIAL        | Synthetic credentials and challenge-response are tested. Production provisioning is not run and is not needed for the isolated test environment.    |
| D4 Durable replay                     | PARTIAL        | SQLite test ingestion exercises durable replay, races and restart; deployed persistence is unverified. Simulator nonces are instance-epoch scoped. |
| D5 Operational software integration   | PARTIAL        | Simulated consumers execute; no production transport or operational ingestion.                                                                     |
| D6 Authenticated command interface    | PARTIAL        | HMAC, grants, expiry and replay checks in non-actuating simulator; production interface absent.                                                    |
| D7 Software safety simulation         | PARTIAL        | Stop state, versioned events, recovery and configuration inhibition exercised; complete fault coverage remains.                                    |
| D8 Physical safety                    | NOT_RUN        | Deferred to a future physical implementation and review; watchdog, physical E-stop, manual override, isolation and HIL have not been verified.     |
| D9 Ownership/licensing                | NOT_RUN        | Excluded from project-phase acceptance by the owner; no legal clearance is asserted.                                                               |
| D10 SBOM/notices                      | PARTIAL        | Both pinned npm inventories match their SBOMs; coverage of non-npm artifacts remains incomplete. Legal notices are outside this assessment.        |
| D11 Vulnerability triage              | PARTIAL        | Preserve previous triage; no new dependency introduced by this change. Current complete reassessment remains outstanding.                          |
| D12 Applicable regressions            | PASS           | Applicable software builds, tests and lint were run; physical HIL is deferred and recorded as NOT_RUN.                                              |
| D13 Cross-repository compatibility    | PARTIAL        | Real shared response validator and consumer exercised locally; release pinning, producer/consumer deployment and all families remain.              |
| D14 Independent review                | WAIVED_BY_USER | Targeted independent software review was performed; it is not final acceptance, physical-safety review or legal approval.                          |

`MC32_INTERNAL_IMPLEMENTATION = PARTIAL`; `MC32_VERDICT = PARTIAL`;
`INDEPENDENT_REVIEW = WAIVED_BY_USER`; `PILOT_SAFETY_GATE = NOT_RUN` (deferred;
physical operation is not authorized by this status);
`MC33_READY = false`.

## Verification for this increment

- Contract fingerprint test passed 1/1; cross-repository observation, simulation response and safety-event suites passed 3/3. The event suite exercises unauthorized reset, replay, corrupt identity/version/state/nonce, and loss of a response after simulator execution.
- Embarcarte MC-32 identity, observation, negotiation, ingestion, safety simulation, supply-chain and notice inventory tests: 43 passed.
- Open Marine autopilot: 68 passed, 2 HIL skipped; workspace test and lint commands exited 0, with 347 UI warnings and 2 additional UI tests skipped.
- Both workspace builds passed; Embarcarte typecheck, i18n, commerce, SEO, backup, formatting and 15 browser tests passed. The performance measurement command exited 0; it is not a threshold gate.
- `node scripts/mc32-supply-chain.mjs inventory-check` passes in both repositories for the pinned npm lockfile and matching SBOM; it does not assess non-npm artifacts or rights. The separate release-oriented checks remain recorded outside this test-phase verdict.
- No dependency changes were made. Current `npm audit` reports 16 moderate findings in Embarcarte and 38 in Open Marine (25 moderate, 11 high, 2 critical); `npm audit --omit=dev` reports zero in each. Further triage of the development dependency findings remains open; production identity and hardware remain unverified.
