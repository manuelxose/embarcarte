# MC-32 isolated replay retention

The SQLite test consumer atomically records an admission and its simulated
downstream effect. Identity is scoped by device, source, kind and event ID.
Conflicting reuse, duplicate delivery and non-increasing timestamps are rejected.
Separate processes serialize admissions with `BEGIN IMMEDIATE`; failed or
interrupted transactions roll back. These are test-runtime guarantees, not a
claim about a production database or a remote downstream side effect.

`cleanup(now, retentionMs)` removes only redundant admission rows strictly older
than the cutoff, with a minimum 60-second retention. It preserves the complete
processed observation indefinitely as both effect and replay evidence. After
cleanup, duplicate and conflicting IDs are checked against that preserved record;
ordering is derived from the retained effects. A malformed clock or retention
interval is rejected. Cleanup does not bound the size of the effect table: a
production lifecycle requires a verified durable tombstone, data-retention policy,
and assurance that no still-valid command can be replayed before evidence is pruned.

`node --test scripts/mc32-test-ingestion.test.mjs` exercises the cutoff, invalid
time, replay and conflict after cleanup and restart, ordering, concurrent processes,
failed effect insertion, and interrupted transaction. The test-only identity
issuer does not establish production provisioning, credential rotation, or a
trusted production clock. Production admission remains disabled.
