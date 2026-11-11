import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, checkNpmInventory, sbom } from './mc32-supply-chain.mjs';

const lock = {
  name: 'fixture',
  version: '1',
  lockfileVersion: 3,
  packages: {
    '': {},
    'node_modules/a': {
      version: '1',
      license: 'MIT',
      resolved: 'https://example.invalid/a',
      integrity: 'sha512-test',
    },
    'node_modules/a/node_modules/b': { version: '2', license: 'ISC' },
  },
};
const lockText = JSON.stringify(lock);
const baseline = {
  lockText,
  bom: sbom(lock),
  expectedHash: createHash('sha256').update(lockText).digest('hex'),
  notices: {
    'node_modules/a': 'MIT copyright and licence text',
    'node_modules/a/node_modules/b': 'ISC copyright and licence text',
  },
};

test('complete fixture passes and includes transitive packages', () => {
  assert.equal(baseline.bom.components.length, 2);
  assert.deepEqual(check(baseline), []);
});
test('npm inventory check rejects changed locks and SBOMs without asserting rights', () => {
  assert.deepEqual(checkNpmInventory(baseline), []);
  assert.ok(
    checkNpmInventory({ ...baseline, expectedHash: 'bad' }).includes(
      'UNREVIEWED_DEPENDENCY_INVENTORY',
    ),
  );
  assert.ok(
    checkNpmInventory({ ...baseline, bom: { ...baseline.bom, components: [] } }).includes(
      'INCONSISTENT_SBOM',
    ),
  );
  assert.ok(
    check({ ...baseline, notices: {} }).some((failure) => failure.startsWith('MISSING_NOTICE:')),
  );
});
test('omitted notices, components, or license metadata fail', () => {
  assert.ok(check({ ...baseline, notices: {} }).some((x) => x.startsWith('MISSING_NOTICE:')));
  assert.ok(
    check({ ...baseline, bom: { ...baseline.bom, components: [] } }).includes('INCONSISTENT_SBOM'),
  );
  const changed = structuredClone(lock);
  delete changed.packages['node_modules/a'].license;
  assert.ok(
    check({ ...baseline, lockText: JSON.stringify(changed), bom: sbom(changed) }).some((x) =>
      x.startsWith('MISSING_LICENSE_OR_IDENTITY:'),
    ),
  );
});
test('dependency changes, binaries, and false clearance fail', () => {
  assert.ok(
    check({ ...baseline, expectedHash: 'bad' }).includes('UNREVIEWED_DEPENDENCY_INVENTORY'),
  );
  assert.ok(
    check({ ...baseline, files: ['firmware/new.uf2'] }).includes(
      'UNREVIEWED_BINARY:firmware/new.uf2',
    ),
  );
  assert.ok(check({ ...baseline, clearance: 'CLEARED' }).includes('INCORRECT_CLEARANCE_STATE'));
  for (const file of ['vendor/new-firmware', 'vendor/library.c']) {
    assert.ok(check({ ...baseline, files: [file] }).includes(`UNREVIEWED_VENDOR_FILE:${file}`));
  }
  for (const file of ['native/addon.node', 'firmware/update.dfu', 'package/image.tar']) {
    assert.ok(check({ ...baseline, files: [file] }).includes(`UNREVIEWED_BINARY:${file}`));
  }
  for (const file of [
    'firmware/main.c',
    'marine-autopilot-engine/pico2/main.py',
    'scripts/pico2/hil-start.ps1',
  ]) {
    assert.ok(check({ ...baseline, files: [file] }).includes(`UNREVIEWED_FIRMWARE_SOURCE:${file}`));
  }
  assert.ok(
    !check({ ...baseline, files: ['docs/pico2/README.md'] }).some((x) =>
      x.startsWith('UNREVIEWED_FIRMWARE_SOURCE:'),
    ),
  );
});
test('persisted SBOM matches the real lockfile and a removed component fails', () => {
  const actualLockText = readFileSync('package-lock.json', 'utf8');
  const actualBom = JSON.parse(
    readFileSync('docs/marea/compliance/mc32-embarcarte.cdx.json', 'utf8'),
  );
  assert.ok(!check({ lockText: actualLockText, bom: actualBom }).includes('INCONSISTENT_SBOM'));
  actualBom.components.pop();
  assert.ok(check({ lockText: actualLockText, bom: actualBom }).includes('INCONSISTENT_SBOM'));
});
test('CLI rejects a persisted SBOM with a missing component', () => {
  const directory = mkdtempSync(join(tmpdir(), 'mc32-sbom-'));
  try {
    const bom = JSON.parse(readFileSync('docs/marea/compliance/mc32-embarcarte.cdx.json', 'utf8'));
    bom.components.pop();
    const path = join(directory, 'modified.json');
    writeFileSync(path, JSON.stringify(bom));
    const result = spawnSync(process.execPath, ['scripts/mc32-supply-chain.mjs', path], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /INCONSISTENT_SBOM/);
    const inventoryResult = spawnSync(
      process.execPath,
      ['scripts/mc32-supply-chain.mjs', 'inventory-check', path],
      { encoding: 'utf8' },
    );
    assert.equal(inventoryResult.status, 1);
    assert.match(inventoryResult.stderr, /INCONSISTENT_SBOM/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
