# MC-32 tracked checkout inventory

The two `mc32-tracked-inventory.json` manifests list the exact bytes of every
Git-tracked file in each checked-out worktree. Each regular file has its byte
count and SHA-256; symbolic links are listed without following them. The manifest
itself is excluded to avoid a circular hash. The test changes a tracked source,
restores it and stages another file to verify the check rejects both changes.
Generation and checking reject unstaged modifications to tracked files, so a
partially staged file cannot make the snapshot differ silently from the commit.

From the Embarcarte worktree, with the isolated Open Marine worktree alongside it:

```powershell
node scripts/mc32-tracked-inventory.mjs check . docs/marea/compliance/mc32-tracked-inventory.json
node scripts/mc32-tracked-inventory.mjs check ../open-marine-mc32 ../open-marine-mc32/docs/mc32-tracked-inventory.json
node --test scripts/mc32-tracked-inventory.test.mjs
```

These are snapshots of tracked checkout bytes, including source, firmware and
tracked binaries. They do not inventory ignored or unstaged untracked files,
installed packages, container or OS images, deployed devices, external data or
hardware. Line-ending or other checkout differences change the hashes. This
inventory makes no claim about operational readiness, rights or physical safety.
