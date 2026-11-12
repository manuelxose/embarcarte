# MC-32 internal demo dependency evidence

Recorded 2026-11-12 from the two MC-32 worktrees. This record applies to the
internal, non-distributed demo and does not attest to production or legal review.

| Check | Embarcarte | Open Marine |
| --- | --- | --- |
| `npm audit --omit=dev` | 0 vulnerabilities | 0 vulnerabilities |
| `npm audit` | 16 moderate, 0 high/critical | 21 moderate, 0 high/critical |
| `node scripts/mc32-supply-chain.mjs inventory-check` | PASS | PASS |
| Supply-chain and notice-inventory unit tests | 9 passed | 7 passed |

The production audit excludes development dependencies; consequently the
remaining findings are classified as development-only for this demo. Audit
results can change as advisory databases change. The npm inventory checks
compare the persisted CycloneDX inventories to the pinned lockfiles; they do
not inventory operating systems, Python, external data, firmware or binaries.
See `MC32-SUPPLY-CHAIN.md` and Open Marine's `docs/MC32-SUPPLY-CHAIN.md` for
the recorded non-npm material and limitations.

Both trees report two underlying moderate advisories: glob cancellation can
allow filesystem traversal after timeout ([GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4)),
and minimatch patterns can cause resource exhaustion ([GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249)).
The other affected entries are dependency paths to these advisories. The
reported remediation includes an Angular CLI major change; Open Marine also
reports major changes to its TypeScript ESLint packages. The previously tested
minimatch override is incompatible and was not applied.

Embarcarte affected entries: `@angular/cli`, `@npmcli/package-json`,
`@npmcli/run-script`, `@sigstore/sign`, `@sigstore/tuf`, `@tufjs/models`,
`cacache`, `glob`, `ignore-walk`, `make-fetch-happen`, `minimatch`,
`npm-packlist`, `npm-registry-fetch`, `pacote`, `sigstore`, and `tuf-js`.
Open Marine reports those 16 plus `@typescript-eslint/eslint-plugin`,
`@typescript-eslint/parser`, `@typescript-eslint/type-utils`,
`@typescript-eslint/typescript-estree`, and `@typescript-eslint/utils`.

Disposition: **ACCEPTED_FOR_DEMO** under the user's explicit MC-32 demo policy,
not remediated. Avoid untrusted glob patterns in development workflows and
reassess compatible upstream updates and the full audit before production use.
The user excluded external legal approval from demo acceptance; this does not
establish redistribution rights or waive applicable licence obligations.
