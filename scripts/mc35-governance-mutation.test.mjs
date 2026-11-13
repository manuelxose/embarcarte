import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, writeFile, unlink } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

test('removing family isolation makes the governed-line assertion fail', async () => {
  const source = resolve('preview/landing/mc35-governance.ts');
  const mutant = resolve(`preview/landing/.mc35-governance-mutant-${process.pid}.ts`);
  const original = await readFile(source, 'utf8');
  const guard = "identity.kind === 'UNKNOWN_IDENTITY' || identity.familyId !== line.family";
  assert.ok(original.includes(guard), 'mutation target must exist');
  const check = (path) =>
    spawnSync(
      process.execPath,
      [
        '--import',
        './scripts/marea-landing-ts-register.mjs',
        '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
        '--input-type=module',
        '-e',
        `import assert from 'node:assert/strict'; import { governLine } from ${JSON.stringify(pathToFileURL(path).href)};
     const configuration = { bundleId: 'START', outcome: 'INSUFFICIENT_INFORMATION', unresolvedQuestionIds: ['GQ-01'] };
     assert.equal(governLine({ family: 'NAV', candidateId: 'SKU-CAND-HUB-STANDARD', syntheticUnits: 1 }, configuration), null);`,
      ],
      { encoding: 'utf8' },
    );
  try {
    assert.equal(check(source).status, 0, 'original must reject the foreign-family candidate');
    await writeFile(mutant, original.replace(guard, "identity.kind === 'UNKNOWN_IDENTITY'"), {
      flag: 'wx',
    });
    const result = check(mutant);
    assert.notEqual(result.status, 0, 'the same assertion must detect the removed guard');
    assert.match(result.stderr, /AssertionError/);
  } finally {
    await unlink(mutant).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
  }
});
