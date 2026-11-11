# MC-32 supply-chain evidence

## Verified package text inventory

`node scripts/mc32-license-inventory.mjs package-lock.json <npm-cache/_cacache> --fetch-registry`
collects candidate licence and notice texts from cached tarballs or, for missing
cache entries, HTTPS registry.npmjs.org, verifying each tarball against the
lockfile integrity. It does not extract files to disk. Archive size, decompression,
entry count and notice text are limited; nested notices do not count as the
package's own notice. The command needs the installed `cacache`, `tar` and `ssri`
packages: these are currently transitive dependencies and are not independently
guaranteed by the manifest. The optional network mode is limited to 128 downloads.

For the previously assessed locks the inventory classified Embarcarte's 555 entries as 436
verified tarballs with a root notice, 107 without one and 12 requiring review.
Open Marine's earlier 840 entries comprised 687 verified tarballs with a root notice,
115 without one, 24 requiring review and 14 without integrity. Results were
written to the system temporary directory as `mc32-notices-embarcarte-verified.json`
and `mc32-notices-open-verified.json`. A verified tarball and collected text do
not establish attribution, complete obligations, ownership or legal clearance;
no notice gate has been overridden by these outputs.
Open Marine's updated lock has 852 entries; this historical notice inventory was
not rerun because notice review is outside the owner-defined acceptance scope.

Project scope: rights and legal authorization are `NOT_RUN`, excluded by the owner from phase acceptance. This is not a licence grant or legal opinion. Historical source and redistribution clearance remains unverified; the records below do not prevent technical evaluation.

| Component                                     | Version / source                                                                                                               | Ownership and evidence                                                                         | Obligations and decision                                                                                                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Embarcarte application and assets             | Git worktree and `package.json`                                                                                                | Contribution ownership and inbound assignments not established                                 | `NOT_CLEARED`: confirm authorship, assignments, asset permissions and outbound licence before distribution.                                                                  |
| Open Marine source and firmware               | Separate worktree, commit recorded in MC32 progress; see `SOFTWARE-LICENSE-INVENTORY.csv` and `INTELLECTUAL-PROPERTY-CHAIN.md` | Mixed first-party and third-party material; provenance and permissions incomplete              | `NOT_CLEARED`: product owner and counsel must resolve rights and corresponding notices.                                                                                      |
| Embarcarte npm dependency tree                | `package-lock.json`, lockfile SHA-256 `a6aa3d0d46bd7a8650ef64f41d6391975f45ca2568215cf34a828eeec3b40219`                       | Each dependency's version, resolved source, integrity and declared licence are in the lockfile | `NOT_CLEARED`: verify package licence texts and copyright notices, obligations and actual distributed scope. Lock metadata is not legal evidence of ownership or permission. |
| External data, binaries and firmware runtimes | MC-02 inventory and licence policy                                                                                             | Sources and rights vary; versions and terms require revalidation                               | `NOT_CLEARED`: record actual shipped versions, permissions, notices and obligations before release.                                                                          |

`node scripts/mc32-supply-chain.mjs sbom` emits a deterministic CycloneDX 1.6 component inventory for every package-lock entry, including transitive entries. The baseline output is `mc32-embarcarte.cdx.json`. It does not claim an installation, image, OS, firmware, external binary or complete dependency edge graph. Generate separate inventories for the other repository and actual distributable artefacts before a release.

`node scripts/mc32-supply-chain.mjs inventory-check` separately checks the pinned npm lockfile digest and persisted SBOM consistency. It does not check non-npm artifacts, notice obligations or legal rights.

`node scripts/mc32-supply-chain.mjs [sbom.json] [notices.json]` checks the baseline lockfile digest, lockfile identities/licences, persisted SBOM consistency, the clearance state, executable/firmware files visible to Git (including untracked, excluding ignored), and notice entries keyed by lockfile path. The default SBOM is `docs/marea/compliance/mc32-embarcarte.cdx.json`. The optional notices JSON maps each package path to its actual copyright and licence notice text. Missing notices fail closed. This is an omission check, not proof that provided notices are legally complete or that all binary formats are detected. The current worktree has no validated notice bundle, so the release gate must fail. Review and update the pinned digest only after dependency changes have been assessed; an unchanged digest does not establish legal approval or imply that the baseline has been reviewed.

The gate also reports source and build scripts under `firmware` or `pico2` as
`UNREVIEWED_FIRMWARE_SOURCE`. This path-and-extension scan found none in the
current Embarcarte tree and 39 in the separate Open Marine tree; it does not
establish completeness, source provenance, physical-device contents or rights.

`node --test scripts/mc32-supply-chain.test.mjs` exercises omission, inventory-change, binary and clearance-state failures using synthetic fixtures. No publication, distribution, deployment, source-IP or licensing approval follows from a passing fixture.
