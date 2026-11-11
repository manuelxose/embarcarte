// Inventory tracked checkout bytes only; this does not describe deployed systems.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, readlinkSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';

export function trackedInventory(repository, manifestPath) {
  const root = resolve(repository);
  const excluded = relative(root, resolve(manifestPath)).replaceAll('\\', '/');
  try {
    execFileSync('git', ['-C', root, 'diff', '--no-ext-diff', '--quiet', '--']);
  } catch (error) {
    if (error.status === 1) throw new Error('UNSTAGED_TRACKED_CHANGES');
    throw error;
  }
  const paths = execFileSync('git', ['-C', root, 'ls-files', '--cached', '-z'], {
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
    .split('\0')
    .filter(Boolean);
  const files = [...new Set(paths)]
    .filter((path) => path !== excluded)
    .sort()
    .map((path) => {
      const absolute = resolve(root, path);
      if (!absolute.startsWith(root + sep) || isAbsolute(path))
        throw new Error('INVALID_TRACKED_PATH');
      const stat = lstatSync(absolute);
      if (stat.isSymbolicLink()) return { path, type: 'symlink', target: readlinkSync(absolute) };
      if (!stat.isFile()) throw new Error(`UNSUPPORTED_TRACKED_FILE:${path}`);
      const contents = readFileSync(absolute);
      return {
        path,
        type: 'file',
        bytes: contents.length,
        sha256: createHash('sha256').update(contents).digest('hex'),
      };
    });
  return { format: 'mc32-tracked-checkout-v1', scope: 'git-index-working-tree', files };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, repository, manifest] = process.argv;
  if (
    !['generate', 'check'].includes(mode) ||
    !repository ||
    !manifest ||
    process.argv.length !== 5
  )
    throw new Error(
      'Usage: node mc32-tracked-inventory.mjs <generate|check> <repository> <manifest>',
    );
  const current = trackedInventory(repository, manifest);
  if (mode === 'generate') process.stdout.write(`${JSON.stringify(current, null, 2)}\n`);
  else {
    const expected = JSON.parse(readFileSync(manifest, 'utf8'));
    if (JSON.stringify(current) !== JSON.stringify(expected))
      throw new Error('TRACKED_INVENTORY_MISMATCH');
    console.log(
      `Tracked checkout inventory: PASS (${current.files.length} files; excludes ignored, untracked and deployed artifacts)`,
    );
  }
}
