# MC-32: initial evidence and remaining work

## Isolated test scope clarification

The owner accepted the test-software scope on 2026-11-10. The isolated consumer
now atomically projects an authorized heading from radians to degrees and exposes
it only through a credential- and session-bound test read. The cross-repository
test checks that rejected observations leave the projection empty and an admitted
observation updates it. Injected projection failure rolls back replay and event
records; restart preserves the projection. This addresses a test-runtime effect,
not an operational vessel application or production identity chain. The earlier
auditor finding below predates this change and awaits independent re-review.

## Engineering follow-up: acceptance remains open

The isolated cross-repository test now negotiates the producer's declared version
and capabilities, rejects incompatible versions, and checks a persisted observation.
The independent preliminary auditor found that this is still a test ingestion path:
the persisted copy is not an application downstream consumer. The ten required
contract families and the full application-facing operation interface remain open.
Production ingestion remains disabled and identity provisioning remains BLOCKED.

The reusable test replay store retains durable processed-event evidence after
cleanup. Its retention, restart and failure tests are documented in
`MC32-REPLAY-RETENTION.md`. A clock finding was corrected by using one validated
instant for each admission; `node --test scripts/mc32-test-ingestion.test.mjs`
passed 9 tests. Production storage and identity remain unverified.

Open Marine's complete workspace `npm test` and `npm run lint` exited 0. The
workspace test run included two skipped HIL tests and two skipped UI tests; the
HIL tests are PHYSICAL_TEST_NOT_RUN. Lint reported 347 UI warnings. The tile
server has an HTTP/MBTiles test and its ESM startup path was corrected. MapLibre
and fast-xml-parser were upgraded; `npm audit --omit=dev` reported zero production
vulnerabilities after the update. The desktop chart Playwright cases passed 2/2
after correcting the test's stale marine-mask route. Other browser and legal
evidence remain open; the SBOM is not a redistribution clearance.

The independent audit was interrupted by the agent service usage limit, so no
final independent acceptance is claimed. The source request references original
D1-D14 dimensions but does not define their mapping in the supplied text; do not
invent that mapping. MC32_INTERNAL_IMPLEMENTATION remains PARTIAL,
MC32_VERDICT remains PARTIAL, independent acceptance remains FAIL, and MC-33
must not begin.

## Integration follow-up: acceptance remains open

The Open Marine simulation can produce a version 1.0 heading consumed by the
authenticated Embarcarte test ingestion in a cross-repository test. This path
has no production transport or identity provider and is not an operational
application integration. The SQLite replay store is factored out of the test
ingestion; it retains all records without cleanup, and its production retention,
downstream delivery and storage operations remain unverified.

Open Marine now rejects physical and HIL motor startup in the application and
blocks the included physical backend activation paths. This is a software gate,
not physical isolation or independent safety evidence. HIL PWM and timeout tests
are retained but skipped until actuation can be safely re-enabled and reviewed.
The cross-repository observation test and targeted security tests are not a
substitute for a production identity chain or command interface. The supply-chain
gates still report missing notices and incomplete licence and origin evidence.
The independent auditor has not accepted MC-32. MC-33 is not ready to start.

## Follow-up: isolated controls, still partial

`scripts/mc32-test-ingestion.mjs` is a test-only issuer and SQLite integration;
it is not a production credential provider or a supported transport. Its opaque
credentials authorize principal, device, source, kind and observation capability.
The transaction records both replay identity and a simulated consumer effect.
Two processes racing the same observation produced one admission and one duplicate;
an injected consumer failure rolled the transaction back. Reopening the database
preserved replay history. A killed process with an open transaction was rolled back
on reopening. Records are retained indefinitely in this test adapter; production
retention remains unverified.
Production `validateObservation` still returns `INGESTION_DISABLED`.

The non-actuating safety model and physical requirements are documented in
`MC32-SAFETY-SIMULATION.md`; they are not hardware evidence. The lockfile SBOM
and gate cover Embarcarte dependencies only. Notices and rights are not verified;
Open Marine's SBOM and other binary/firmware inventories remain outstanding.

Independent review closed the simulated transactional-consumer finding after
retesting, but identified major gaps in production retention, production
integration, versioned cross-domain contracts, and complete supply-chain evidence.
Neither MC-32 internal acceptance nor MC-33 readiness is claimed.

## Follow-up: negotiated test admission and Open Marine inventory

The test-only observation boundary now requires a negotiated opaque session bound
to the credential, device, source and permitted capabilities. Production identity
and transport remain unprovisioned. The Open Marine isolated simulator now has a
reusable authenticated interface; its replay protection is limited to a fresh
instance epoch, and clock rollback fails closed. It has no hardware connection.
Open Marine's npm lockfile has a separate SBOM and presence gate in its worktree;
neither notice presence nor an SBOM establishes licence rights. Non-npm sources
and real notice obligations still require evidence and review.

Status: `MC32_INTERNAL_IMPLEMENTATION = PARTIAL`; `MC32_VERDICT = PARTIAL`.
This is not milestone acceptance.

## Fail-closed interim changes

The public prototype validator now returns `INGESTION_DISABLED`, including for a forged
authentication context. The previous shape validator is retained internally but is not
an admission path and its former direct tests no longer exercise it. Authenticated source
binding, durable atomic replay protection and an integrated ingestion boundary remain open.

The separate Open Marine worktree `open-marine-mc32`, branch
`codex/mc32-command-security`, contains an interim read-only command API: non-GET
requests are rejected before body processing, and binding is restricted to loopback.
Its local commit is `54f6c941f52582cbc8b41ee030a2cee4209049a2`.
This deliberately disables simulation reset and all HTTP commands, including HTTP E-stop;
independent physical emergency stop is still required. The original Open Marine checkout
and deployed systems are not modified by that worktree. No authentication or physical
safety approval is claimed. An independent review found no HTTP mutation bypass in the
examined implementation, but did not accept MC-32; other motor paths remain outside it.

Update (M1 of the Open Marine roadmap): that branch is now merged into the Open Marine
main line and the separate `open-marine-mc32` worktree is retired; the sibling checkout
is `../open-marine`. HTTP commands are accepted again only with
`Authorization: Bearer <AP_API_TOKEN>` (no token configured rejects every command);
GET stays open. `requireSimulatedMotor` still refuses any non-simulated motor backend.
The paragraph above remains the historical record of the interim read-only API.
The API starts before the engine so a rejected host or failed bind cannot start the
motor; the reviewer verified this ordering statically, not through a full startup test.

Focused checks: `node --test scripts/mc32-observation.test.mjs` passed one test;
`node --experimental-transform-types --test marine-autopilot-engine/src/__tests__/command-api-deny.test.mjs`
passed two tests in the Open Marine worktree. The normal Open Marine test command cannot
run there without its dependencies (`tsx` absent). No full regression or milestone gate
has been completed. Graphify had no existing graph; an attempted update was interrupted
when it began initializing one, so no graph update is claimed.

The master registry row 32 identifies MC-02 and MC-11 as dependencies. Their review commits `c37b0af4d309947cbd3aa9230db1a0ad2fe870cf` and `5b47a3d51fa875a08ed6f4ad8448a3e51a0f0499` are ancestors of baseline `eb062c15392d2632b8835a116791cf16762b7e27`. The isolated branch is `codex/marea-mc32-interface-safety`. Open Marine was inspected at `403941b8860439115418b1786d8431284d2dae08`; its working tree was clean.

The standalone observation prototype in `scripts/mc32-observation.mjs` is not integrated into either application or device runtime. Its inputs and trusted context are caller-provided; it does not authenticate sources, associate devices to sources, persist event history, resolve conflicting observations, or enforce authorization. It must not be used as a navigation or safety control. Its test exercises strict units, timestamp, field, device, source, duplicate and ordering checks against a synthetic baseline.

Open Marine's `marine-autopilot-engine/src/app/command-api.ts` defaults to `0.0.0.0`, sets `Access-Control-Allow-Origin: *`, and exposes command dispatch without authentication in that handler. This requires separate remediation and independent verification before any real hardware use. The existing software watchdog and software emergency stop do not demonstrate independent hardware protection. The PILOT safety gate remains BLOCKED; no hardware has been actuated or verified.

MC-02 records no complete inbound source licence or ownership chain and unresolved third-party and marine-data rights. No rights, publication, deployment, price or trademark gate has been cleared here. MC-11 retains external hardware and conformity evidence gaps.

Still required: machine-readable full application/device/data schemas; integrated validators and feature negotiation; authenticated capability and authorization boundaries; complete provenance and fault handling; non-actuating safety-state model and fault injection; watchdog and emergency-stop physical evidence requirements and safety case; source ownership and licensing decisions; reproducible complete SBOM and notice gate; adversarial validation; regression suite; independent audit and remediation; final Spanish executive report and MC-33 handoff. None of those is claimed complete by the observation prototype.

## Independent preliminary review

- MC32-AUD-01 (MAJOR, CLOSED for the reproduced case): non-finite clock and age values allowed stale data. Added fail-closed context validation and NaN tests; independently rechecked.
- MC32-AUD-02 (MAJOR, OPEN): the pure validator does not atomically record accepted events, so repeated calls with unchanged state accept a replay. A real consumer must provide atomic state handling and tests.
- MC32-AUD-03 (MAJOR, OPEN): source and device allowlists do not establish an authenticated association. Establish that association at the trusted ingestion boundary and test it.

The independent reviewer assessed the prototype as FAIL for ingestion use; this is not final milestone acceptance. `node --test scripts/mc32-observation.test.mjs` passed one test containing controlled negative cases, but does not close the open findings.
