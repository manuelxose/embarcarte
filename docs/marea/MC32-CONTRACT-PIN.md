# MC-32 local shared-contract compatibility

The reviewed fingerprint in `scripts/mc32-contract-pin.json` covers every file
under Open Marine `marine-data-contract/src`, that package's `package.json` and
`tsconfig.json`, and the root `package-lock.json`. Names and contents are hashed
in sorted order, with CRLF normalized to LF. Symbolic links are rejected. Any
change to the covered inputs requires review and an explicit pin update.

With both worktrees available, from the Open Marine checkout in PowerShell:

```powershell
$env:MC32_EMBARCARTE_PATH = '../embarcarte-mc32'
npm run build:contract
npm run test:mc32:cross
```

The test compares the package fingerprint to the value committed in Embarcarte,
compiles the package into a temporary directory using the installed TypeScript
compiler, and rejects stale or unexpected JavaScript and declaration outputs in
`dist`. The cross-repository tests run only after that check succeeds. A test
mutates and restores copied inputs and output to demonstrate both failures;
line-ending differences alone do not change the fingerprint. Declaration maps
are not compared, as their source paths depend on the output directory.

This procedure needs both source checkouts and an installed toolchain. It does
not verify that the installed compiler matches the lockfile. The fingerprint is
a compatibility guard, not a package signature,
production identity, a published version or proof that installed dependencies
are trustworthy. It does not grant licensing or distribution rights.
