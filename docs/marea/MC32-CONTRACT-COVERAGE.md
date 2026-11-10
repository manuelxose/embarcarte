# MC-32 contract coverage — isolated runtime

This is not production acceptance. The Open Marine workspace package
`@omi/marine-data-contract`, source `src/mc32-simulation.ts`, defines the
`org.openmarine.mc32.simulation-response` contract, version 1. The cross-repo
test resolves the actual Open Marine package and passes its validator into the
Embarcarte in-process client. No package is copied. This test arrangement is
not a published, pinned production dependency or a transport trust channel.
The implementation revision tested here is Open Marine
`2b36f5174fcc90893a525d9124f96f0e5a5d982e`.

| Family                              | Producer → consumer; validator and evidence                                                                                                                                                                                     | Status                                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Application requests/responses      | Signed application request → `AuthenticatedSimulation.execute`; response v1 → `mc32-simulation-client.mjs`, validated by the Open Marine contract package and bound to action, device, epoch and configured capability ceiling. | PARTIAL: isolated, no production transport; response authenticity relies on in-process binding. |
| Device identity/lifecycle           | Simulator generates device ID and epoch; signed request checks both, and the client checks its configured binding.                                                                                                              | PARTIAL: synthetic identity only; no production provisioning or lifecycle.                      |
| Capabilities                        | Simulator reports the authenticated grant in observation response; application validates the known actions and configured capability ceiling.                                                                                   | PARTIAL: isolated grant, not production capability authority.                                   |
| Observation/telemetry               | Open Marine heading producer → negotiated Embarcarte test ingestion → heading projection. Strict version, source, units, time and replay validation in the existing ingestion path.                                             | PARTIAL: heading integration only, no production admission.                                     |
| Configuration                       | Signed request → simulator grant, bounds and simulated-stop checks → simulated world; v1 structured result → client.                                                                                                            | PARTIAL: isolated only.                                                                         |
| Session/authorization               | Synthetic principal, expiry and revocation → signed simulator request; ingestion sessions are credential/device/source bound.                                                                                                   | PARTIAL: no production identity or interoperable production session.                            |
| Simulation commands                 | Signed request → simulator grant, instance, time and nonce checks → simulated stop/reset; structured result → client.                                                                                                           | PARTIAL: no production command transport.                                                       |
| Safety events/recovery              | Authenticated simulator stop/reset → version 1 simulated-safety-event → application validates identity, action, nonce and simulated state; configuration is rejected while stopped.                                             | PARTIAL: the in-process stream is not production transport or physical safety evidence.         |
| Command dispatch/physical actuation | Simulator dispatch rejects unsupported actions; command HTTP API rejects writes.                                                                                                                                                | PARTIAL: no production dispatch contract.                                                       |
| Errors                              | Simulator rejection → v1 structured error → client exact-field and error-code validation.                                                                                                                                       | PARTIAL: isolated response contract only; no authenticated transport.                           |
| Version compatibility               | Response v1 is checked on every client request; a successful authenticated observation is required before mutating client requests. Existing telemetry negotiation checks version 1.0.                                          | PARTIAL: no release-pinned shared package or complete version negotiation for all families.     |

Run the three cross-repository tests from Open Marine after building
`@omi/marine-data-contract`, with `MC32_EMBARCARTE_PATH` pointing at this
worktree: `npx tsx --test scripts/mc32-cross-repo.test.ts scripts/mc32-simulation-contract.test.ts scripts/mc32-safety-event.test.ts`.
The simulator contract test exercises real signed requests, configuration,
stop, recovery, capability reporting, invalid signatures, replay, incompatible
responses, identity substitution and physical-actuation refusal. Fixtures and
credentials are synthetic. The existing observation test remains intact.

## D1–D14 assessment

| Dimension                             | Status         | Evidence / remaining requirement                                                                                                                   |
| ------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1 Versioned contracts                | PARTIAL        | Simulator response v1 and observation v1.0 exist; other required families are not fully specified or validated.                                    |
| D2 Application/device/data separation | PARTIAL        | Isolated in-process consumer and test ingestion; production boundaries remain unimplemented.                                                       |
| D3 Trusted identity                   | BLOCKED        | Synthetic credentials; provisioning, trust chain and operational identity remain unverified.                                                       |
| D4 Durable replay                     | PARTIAL        | SQLite test ingestion exercises durable replay, races and restart; deployed persistence is unverified. Simulator nonces are instance-epoch scoped. |
| D5 Operational software integration   | PARTIAL        | Simulated consumers execute; no production transport or operational ingestion.                                                                     |
| D6 Authenticated command interface    | PARTIAL        | HMAC, grants, expiry and replay checks in non-actuating simulator; production interface absent.                                                    |
| D7 Software safety simulation         | PARTIAL        | Stop state, versioned events, recovery and configuration inhibition exercised; complete fault coverage remains.                                    |
| D8 Physical safety                    | NOT_RUN        | Deferred to a future physical implementation and review; watchdog, physical E-stop, manual override, isolation and HIL have not been verified.     |
| D9 Ownership/licensing                | BLOCKED        | Source, third-party, firmware and redistribution rights not cleared.                                                                               |
| D10 SBOM/notices                      | BLOCKED        | npm inventories and fixture gates exist; notices, legal clearance and full non-npm inventory remain incomplete.                                    |
| D11 Vulnerability triage              | PARTIAL        | Preserve previous triage; no new dependency introduced by this change. Current complete reassessment remains outstanding.                          |
| D12 Applicable regressions            | PARTIAL        | Focused MC-32 and component checks exist; full applicable regression evidence must be recorded on final revisions.                                 |
| D13 Cross-repository compatibility    | PARTIAL        | Real shared response validator and consumer exercised locally; release pinning, producer/consumer deployment and all families remain.              |
| D14 Independent review                | WAIVED_BY_USER | Waiver is not an independent approval; physical-safety and legal authorities are not waived.                                                       |

`MC32_INTERNAL_IMPLEMENTATION = PARTIAL`; `MC32_VERDICT = PARTIAL`;
`INDEPENDENT_REVIEW = WAIVED_BY_USER`; `PILOT_SAFETY_GATE = NOT_RUN` (deferred;
physical operation is not authorized by this status);
`MC33_READY = false`.

## Verification for this increment

- Cross-repository observation, simulation response and safety-event suites: 3 tests passed. The event suite exercises unauthorized reset, replay, corrupt identity/version/state/nonce, and loss of a response after simulator execution.
- Embarcarte MC-32 observation, negotiation, ingestion, safety simulation and supply-chain fixture suites: 33 tests passed.
- Open Marine autopilot: 64 passed, 2 HIL skipped; workspace test and lint commands exited 0, with 347 UI warnings and 2 additional UI tests skipped.
- Both workspace builds passed; Embarcarte typecheck, i18n, commerce, SEO, backup, formatting and 15 browser tests passed. The performance measurement command exited 0; it is not a threshold gate.
- Supply-chain fixtures: Embarcarte 5 tests within the 33 above; Open Marine 5 tests passed. The actual notice/clearance gates failed: Embarcarte 555 failures; Open Marine 854 failures, including missing notices and licence/identity metadata. These gates do not establish legal rights.
- No dependency changes were made. Current `npm audit` reports 16 moderate findings in Embarcarte and 38 in Open Marine (25 moderate, 11 high, 2 critical); `npm audit --omit=dev` reports zero in each. Further triage of the development dependency findings remains open; production identity and hardware remain unverified.
