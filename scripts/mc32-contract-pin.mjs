// Local compatibility check; it is not production authentication or a package signature.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

function files(root, directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isSymbolicLink()) throw new Error('CONTRACT_SYMLINK');
    if (entry.isDirectory()) return files(root, path);
    if (!entry.isFile()) throw new Error('CONTRACT_INVALID_FILE');
    return [relative(root, path).replaceAll('\\', '/')];
  });
}

export function contractFingerprint(repository) {
  const packageRoot = join(repository, 'marine-data-contract');
  const sources = files(repository, join(packageRoot, 'src'));
  const names = [
    ...sources,
    'marine-data-contract/package.json',
    'marine-data-contract/tsconfig.json',
    'package-lock.json',
  ].sort();
  const hash = createHash('sha256');
  const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  for (const name of names) {
    const contents = decoder.decode(readFileSync(join(repository, name))).replace(/\r\n/g, '\n');
    hash.update(JSON.stringify([name, contents]));
  }
  return hash.digest('hex');
}

export function assertContractFingerprint(repository, expected) {
  if (!/^[a-f0-9]{64}$/.test(expected) || contractFingerprint(repository) !== expected)
    throw new Error('INCOMPATIBLE_CONTRACT_FINGERPRINT');
}

export function assertContractDistribution(actual, freshlyBuilt) {
  const relevant = (root) =>
    files(root, root)
      .filter((name) => name.endsWith('.js') || name.endsWith('.d.ts'))
      .sort();
  const actualFiles = relevant(actual);
  const expectedFiles = relevant(freshlyBuilt);
  if (
    JSON.stringify(actualFiles) !== JSON.stringify(expectedFiles) ||
    expectedFiles.some(
      (name) => !readFileSync(join(actual, name)).equals(readFileSync(join(freshlyBuilt, name))),
    )
  )
    throw new Error('STALE_CONTRACT_DISTRIBUTION');
}
