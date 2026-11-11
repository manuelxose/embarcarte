import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { trackedInventory } from './mc32-tracked-inventory.mjs';

test('tracked inventory detects modified and added source and excludes itself', () => {
  const root = mkdtempSync(join(tmpdir(), 'mc32-tracked-'));
  const manifest = join(root, 'inventory.json');
  const script = resolve('scripts/mc32-tracked-inventory.mjs');
  try {
    execFileSync('git', ['init', '-q', root]);
    mkdirSync(join(root, 'firmware'));
    writeFileSync(join(root, 'firmware', 'main.c'), 'valid');
    execFileSync('git', ['-C', root, 'add', 'firmware/main.c']);
    const valid = trackedInventory(root, manifest);
    assert.equal(valid.files.length, 1);
    writeFileSync(manifest, JSON.stringify(valid));
    execFileSync('git', ['-C', root, 'add', 'inventory.json']);
    assert.equal(spawnSync(process.execPath, [script, 'check', root, manifest]).status, 0);
    writeFileSync(join(root, 'firmware', 'main.c'), 'changed');
    assert.throws(() => trackedInventory(root, manifest), /UNSTAGED_TRACKED_CHANGES/);
    assert.equal(spawnSync(process.execPath, [script, 'check', root, manifest]).status, 1);
    writeFileSync(join(root, 'firmware', 'main.c'), 'valid');
    assert.equal(spawnSync(process.execPath, [script, 'check', root, manifest]).status, 0);
    writeFileSync(join(root, 'new.bin'), 'new');
    execFileSync('git', ['-C', root, 'add', 'new.bin']);
    assert.equal(spawnSync(process.execPath, [script, 'check', root, manifest]).status, 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
