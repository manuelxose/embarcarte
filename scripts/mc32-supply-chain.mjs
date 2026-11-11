import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// This pins a baseline inventory, not a legal review or permission to distribute it.
export const INVENTORY_LOCK_SHA256 =
  'a6aa3d0d46bd7a8650ef64f41d6391975f45ca2568215cf34a828eeec3b40219';
const binaryPattern =
  /\.(?:exe|dll|so|dylib|bin|hex|elf|wasm|apk|uf2|node|a|lib|o|obj|zip|tar|gz|xz|7z|img|iso|dfu|deb|rpm)$/i;
const firmwareSourcePattern =
  /(?:^|\/)(?:firmware|pico2)\/.*\.(?:py|c|h|cpp|hpp|rs|ino|sh|ps1|mk|toml|json)$/i;

export function inventory(lock) {
  if (lock.lockfileVersion !== 3 || !lock.packages || !lock.packages['']) {
    throw new Error('INVALID_LOCKFILE');
  }
  return Object.entries(lock.packages)
    .filter(([path]) => path)
    .map(([path, pkg]) => {
      const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
      return {
        path,
        name,
        version: pkg.version,
        license: pkg.license,
        source: pkg.resolved,
        integrity: pkg.integrity,
      };
    })
    .sort((a, b) => a.path.localeCompare(b.path, 'en'));
}

export function sbom(lock) {
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.6',
    version: 1,
    metadata: { component: { type: 'application', name: lock.name, version: lock.version } },
    components: inventory(lock).map((p) => ({
      type: 'library',
      'bom-ref': p.path,
      name: p.name,
      version: p.version,
      licenses: p.license ? [{ license: { name: p.license } }] : [],
      properties: [
        { name: 'npm:lockfile:path', value: p.path },
        { name: 'npm:resolved', value: p.source || 'UNKNOWN' },
        { name: 'npm:integrity', value: p.integrity || 'UNKNOWN' },
      ],
    })),
  };
}

export function check({
  lockText,
  bom,
  files = [],
  notices = {},
  clearance = 'NOT_CLEARED',
  expectedHash = INVENTORY_LOCK_SHA256,
}) {
  const failures = [];
  const lock = JSON.parse(lockText);
  const packages = inventory(lock);
  const hash = createHash('sha256').update(lockText).digest('hex');
  if (hash !== expectedHash) failures.push('UNREVIEWED_DEPENDENCY_INVENTORY');
  if (clearance !== 'NOT_CLEARED') failures.push('INCORRECT_CLEARANCE_STATE');
  const expected = sbom(lock);
  if (JSON.stringify(bom) !== JSON.stringify(expected)) failures.push('INCONSISTENT_SBOM');
  for (const pkg of packages) {
    if (!pkg.name || !pkg.version || !pkg.license)
      failures.push(`MISSING_LICENSE_OR_IDENTITY:${pkg.path}`);
    if (!notices[pkg.path] || typeof notices[pkg.path] !== 'string' || !notices[pkg.path].trim()) {
      failures.push(`MISSING_NOTICE:${pkg.path}`);
    }
  }
  for (const file of files.filter((file) => binaryPattern.test(file)))
    failures.push(`UNREVIEWED_BINARY:${file}`);
  for (const file of files.filter((file) => firmwareSourcePattern.test(file)))
    failures.push(`UNREVIEWED_FIRMWARE_SOURCE:${file}`);
  for (const file of files.filter((file) =>
    /(?:^|\/)(?:vendor|third[-_]party|external)\//i.test(file),
  ))
    failures.push(`UNREVIEWED_VENDOR_FILE:${file}`);
  return failures;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const lockText = readFileSync('package-lock.json', 'utf8');
  const lock = JSON.parse(lockText);
  if (process.argv[2] === 'sbom') {
    process.stdout.write(`${JSON.stringify(sbom(lock), null, 2)}\n`);
  } else {
    const files = execFileSync(
      'git',
      ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
      { encoding: 'utf8' },
    )
      .split('\0')
      .filter(Boolean);
    const bom = JSON.parse(
      readFileSync(process.argv[2] || 'docs/marea/compliance/mc32-embarcarte.cdx.json', 'utf8'),
    );
    const notices = process.argv[3] ? JSON.parse(readFileSync(process.argv[3], 'utf8')) : {};
    const failures = check({ lockText, bom, files, notices });
    for (const failure of failures) console.error(failure);
    console.error(
      `${inventory(lock).length} packages; ${failures.length} gate failures; legal clearance NOT_CLEARED`,
    );
    if (failures.length) process.exitCode = 1;
  }
}
