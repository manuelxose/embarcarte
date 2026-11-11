# MC-32 contract coverage — isolated runtime

This is not production acceptance. The Open Marine workspace package
`@omi/marine-data-contract`, source `src/mc32-simulation.ts`, defines the
`org.openmarine.mc32.simulation-response` contract, version 2. The cross-repo
test resolves the actual Open Marine package and passes its validator into the
Embarcarte in-process client. No package is copied. This test arrangement is
not a published production dependency or a transport trust channel. A reviewed
local fingerprint and a fresh-build comparison detect contract or lockfile drift;
see `MC32-CONTRACT-PIN.md`.
The tested Open Marine revision is `7b52f7bd1f7946515bed04f95f5ddec70dab07b7`.
Version 2 adds a recovery-denial code; consumers of version 1 reject it and
must be upgraded. Signed simulator requests and safety events remain version 1.
The expected response version is an in-process argument, not part of the signed
request. The preserved raw `execute` interface does not negotiate a response.
`safetyState()` is the last validated observation or event, not a live feed: it
can become stale when another client changes the simulator. The simulator itself
still checks stop state before configuration; a stop rejection updates the
client snapshot. No physical safety or real-time monitoring is inferred.
Simulated health is checked at authenticated request boundaries. Missing or
unhealthy simulated input latches stop, and recovery requires both restored
simulated health and a separate recovery condition. The callbacks are test
inputs and do not implement a continuous watchdog or verify hardware.
The shared package also defines `org.openmarine.mc32.simulation-request` v1;
its validator is used by the simulator after signature verification. Its
authenticated request path was compared with the former implementation over
257 mutations during targeted independent review.

The owner has excluded rights and legal authorization from the project-phase
acceptance criteria. Those topics are `NOT_RUN`, not approvals or prerequisites
for this technical assessment. Separate historical checks and their outputs
are retained as evidence and are not counted as technical test failures.
The family table records broader limitations as well as test evidence; its
production limitations are not prerequisites for the isolated test assessment.
Exact isolated producer, consumer and test names are listed in
`MC32-ISOLATED-CONTRACT-MATRIX.md`.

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

| Dimension                             | Status         | Evidence / remaining requirement                                                                                                                                                                                     |
| ------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 Versioned contracts                | PARTIAL        | Request v1, response v2, observations and safety events are validated. Exhaustive adversarial coverage across every required family is not established; the legacy raw interface also does not negotiate a response. |
| D2 Application/device/data separation | PASS           | Within the isolated environment, application consumers, simulator and observation store have distinct exercised boundaries. Production is not assessed.                                                              |
| D3 Trusted identity                   | PASS           | In the isolated environment, synthetic per-principal keys, challenge-response, expiry and revocation are tested; production provisioning is not assessed.                                                            |
| D4 Durable replay                     | PASS           | SQLite test ingestion exercises durable replay, races and restart; simulator nonces are instance-epoch scoped. Deployed persistence is not assessed.                                                                 |
| D5 Operational software integration   | PASS           | In-process simulator commands and heading/speed observations reach actual isolated consumers; no production transport is claimed.                                                                                    |
| D6 Authenticated command interface    | PASS           | The non-actuating simulator tests HMAC, separate grants, expiry, versions, recovery and replay; no production interface is claimed.                                                                                  |
| D7 Software safety simulation         | PASS           | Injected simulated health faults latch stop at authenticated request boundaries; configuration and recovery inhibition are exercised end to end. No continuous or physical watchdog is claimed.                      |
| D8 Physical safety                    | NOT_RUN        | Deferred to a future physical implementation and review; watchdog, physical E-stop, manual override, isolation and HIL have not been verified.                                                                       |
| D9 Ownership/licensing                | NOT_RUN        | Excluded from project-phase acceptance by the owner; no legal clearance is asserted.                                                                                                                                 |
| D10 SBOM/notices                      | PASS           | Pinned npm SBOMs and tracked checkout inventories are verified for both test worktrees. External deployed artifacts and legal notices are outside this assessment.                                                   |
| D11 Vulnerability triage              | PARTIAL        | Remaining moderate development-tool findings are documented; npm proposes incompatible major changes and reachability remains unconfirmed.                                                                           |
| D12 Applicable regressions            | PASS           | Applicable software builds, tests and lint were run; physical HIL is deferred and recorded as NOT_RUN.                                                                                                               |
| D13 Cross-repository compatibility    | PASS           | In the isolated environment, shared contract pin, rebuilt distribution and actual producer/consumer paths pass; production distribution is not assessed.                                                             |
| D14 Independent review                | WAIVED_BY_USER | Targeted independent software review was performed; it is not final acceptance, physical-safety review or legal approval.                                                                                            |

`MC32_INTERNAL_IMPLEMENTATION = PARTIAL`; `MC32_VERDICT = PARTIAL`;
`INDEPENDENT_REVIEW = WAIVED_BY_USER`; `PILOT_SAFETY_GATE = NOT_RUN` (deferred;
physical operation is not authorized by this status);
`MC33_READY = false`.

## Verification for this increment

- Contract fingerprint test passed 1/1; cross-repository observation, simulation response and safety-event suites passed 3/3. The event suite exercises unauthorized reset, replay, corrupt identity/version/state/nonce, and loss of a response after simulator execution.
- Observation negotiation rejects malformed or duplicate declared versions, including when a supported version is also present; the valid declaration is accepted again after each mutation.
- Embarcarte MC-32 identity, observation, negotiation, ingestion, safety simulation, supply-chain and notice inventory tests: 48 passed.
- Open Marine workspace tests and lint exited 0, with 347 UI warnings and 2 additional UI tests skipped. The final autopilot suite passed 73 tests, with 2 HIL tests skipped.
- Both workspace builds passed; Embarcarte typecheck, i18n, commerce, SEO, backup, formatting and 15 browser tests passed. The performance measurement command exited 0; it is not a threshold gate.
- `node scripts/mc32-supply-chain.mjs inventory-check` passes in both repositories for the pinned npm lockfile and matching SBOM; it does not assess non-npm artifacts or rights. The separate release-oriented checks remain recorded outside this test-phase verdict.
- Open Marine received targeted Angular 21, Vitest and transitive dependency updates; its npm SBOM and reviewed lock digest were regenerated. Current `npm audit` reports 16 moderate findings in Embarcarte and 21 moderate findings in Open Marine, with no high or critical findings; `npm audit --omit=dev` reports zero in each. Remaining development dependency findings require further triage; production identity and hardware are outside the simulated environment.
