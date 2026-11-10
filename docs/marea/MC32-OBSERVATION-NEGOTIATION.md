# MC-32 observation negotiation — test integration only

Status: **TEST_ONLY**. This contract is exercised by the isolated SQLite test
consumer. The Open Marine simulation producer supplies the version and capability
declaration used by the cross-repository test. No production transport, issuer,
or provisioning implements it. Declarations are untrusted and are not authentication.
The test service requires an opaque, server-issued negotiation session for every
admission. Each session is bound to the credential that requested it; revocation
and expiration are checked again for every admission. Sessions are process-local
and are lost on restart, so peers must negotiate again.

## Version 1.0

Only an exact `1.0` match is supported. Unknown future minor versions are not
assumed compatible. A peer must explicitly offer `1.0`; an incompatible version
fails before observation admission. The caller may retry with a supported version;
negotiation does not mutate state or silently downgrade.

- Application request: exactly `version` (string) and `capabilities` (non-empty,
  unique array of supported observation kinds).
- Device declaration: exactly `deviceId`, `sourceId` (non-empty strings, at most
  128 characters), `versions` (non-empty array of strings), and `capabilities`
  (same rules as the application request). Identifiers are assertions only.
- Observation schema, units, identifiers, freshness rules, and detailed
  rejection codes are defined by `scripts/mc32-observation.mjs`. Supported
  observation kinds are derived from its `OBSERVATION_UNITS`, not a second list.
- Negotiation rejects malformed declarations, unsupported versions, unknown or
  duplicate capabilities, and a missing capability intersection. The observation
  must use an intersecting capability and repeat the declared device and source.
  The consumer independently authenticates and authorizes those identities, binds
  them to a session, validates each observation and records it transactionally.

The only transitions are unnegotiated → rejected or unnegotiated → session
eligible for admission. The session permits only the intersection of declared
capabilities and the principal's grants; declarations cannot override the credential
resolver or SQLite admission. Failures return
explicit codes and have no observation effect. No safety-state, configuration,
command, provenance or telemetry protocol is represented by this contract. The
existing Open Marine `marine-data-contract/src/types.ts` remains authoritative
for its separate application types and is not asserted to implement this protocol.
The cross-repository test verifies that an admitted simulated heading is recorded
in `processed_observations`, while rejected versions and duplicate deliveries do
not add an effect. This is a persisted test-runtime effect, not vessel integration.
