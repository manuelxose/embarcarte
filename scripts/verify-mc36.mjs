import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const scripts = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).scripts;
const npm = process.env.npm_execpath;
const checks = [
  'typecheck',
  'build',
  'build:landing:preview',
  'test:mc36:reset',
  'test:mc36:supervisor',
  'format:check',
  'test:mc33',
  'test:mc34',
  'test:mc35',
  'test:mc25',
  'test:mc25:unit',
  'test:mc26',
  'test:mc26:unit',
  'test:mc26:confined',
  'test:mc23:git',
  'test:mc22:unit',
  'test:commerce',
  'test:i18n',
  'test:seo',
  'test:backup',
  'test:mc33:e2e',
  'test:mc34:e2e',
  'test:mc35:e2e',
  'test:mc36:repeat',
  'test:mc22:e2e',
  'test:mc25:e2e',
  'test:mc26:e2e',
  'test:e2e',
];
const git = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' });
const results = [];
for (const name of checks) {
  if (!npm || !scripts[name]) {
    results.push({
      name,
      status: 'NOT_RUN',
      reason: !npm ? 'npm_execpath missing' : 'script missing',
    });
    continue;
  }
  console.log(`\n--- ${name} ---`);
  const result = spawnSync(process.execPath, [npm, 'run', name], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, MC20_NO_EVIDENCE: '1' },
  });
  results.push({
    name,
    status: result.status === 0 ? 'PASS' : 'FAIL',
    exitCode: result.status,
    error: result.error?.message,
  });
}
for (const [name, executable, args] of [
  ['MC-32 contracts', process.execPath, ['--test', 'scripts/mc32-*.test.mjs']],
  ['Production dependency audit', process.execPath, [npm, 'audit', '--omit=dev']],
]) {
  if (args.includes(undefined)) {
    results.push({ name, status: 'NOT_RUN', reason: 'npm_execpath missing' });
    continue;
  }
  console.log(`\n--- ${name} ---`);
  const result = spawnSync(executable, args, { cwd: root, stdio: 'inherit' });
  results.push({
    name,
    status: result.status === 0 ? 'PASS' : 'FAIL',
    exitCode: result.status,
    error: result.error?.message,
  });
}
const dir = resolve(root, '.tmp', 'mc36');
mkdirSync(dir, { recursive: true });
const report = { revision: git.status === 0 ? git.stdout.trim() : null, results };
writeFileSync(resolve(dir, 'results.json'), `${JSON.stringify(report, null, 2)}\n`);
const summary = results
  .map((r) => `${r.status}: ${r.name}${r.reason ? ` (${r.reason})` : ''}`)
  .join('\n');
writeFileSync(
  resolve(dir, 'resumen.txt'),
  `Revisión: ${report.revision ?? 'NO DISPONIBLE'}\n${summary}\n`,
);
console.log(`\n${summary}\nResultados: .tmp/mc36/`);
if (!report.revision || results.some((r) => r.status !== 'PASS')) process.exitCode = 1;
