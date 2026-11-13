import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileAt, resolveObject } from './mc23-git-reader.mjs';

test('abbreviated packed revisions resolve and read their content', async () => {
  const root = resolve(await mkdtemp(join(tmpdir(), 'mc23-reader-')));
  assert.ok(root.startsWith(resolve(tmpdir()) + sep));
  const git = (...args) => {
    const result = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return result.stdout.trim();
  };
  try {
    git('init', '-q');
    const revisions = [];
    for (let i = 0; i < 3; i++) {
      await writeFile(
        join(root, 'sample.txt'),
        `${'shared content\n'.repeat(1000)}revision ${i}\n`,
      );
      git('add', 'sample.txt');
      git(
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.test',
        'commit',
        '-qm',
        `revision ${i}`,
      );
      revisions.push(git('rev-parse', 'HEAD'));
    }
    git('-c', 'repack.usedeltabaseoffset=false', 'repack', '-a', '-d', '-f');
    for (const [index, hash] of revisions.entries()) {
      assert.equal(resolveObject(root, hash.slice(0, 12)), hash);
      assert.equal(
        fileAt(root, hash.slice(0, 12), 'sample.txt'),
        `${'shared content\n'.repeat(1000)}revision ${index}\n`,
      );
    }
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
