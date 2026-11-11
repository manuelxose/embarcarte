import { strict as assert } from 'node:assert';
import { createRequire } from 'node:module';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { brotliCompressSync, createGzip, gzipSync } from 'node:zlib';
import { Readable } from 'node:stream';
import { collectLicenseInventory } from './mc32-license-inventory.mjs';

const require = createRequire(import.meta.url);
const cacache = require('cacache');
const tar = require('tar');

test('collects verified actual license text, reports absent cache content, and never asserts legal clearance', async () => {
  const root = mkdtempSync(join(tmpdir(), 'mc32-license-'));
  try {
    const folder = join(root, 'package');
    mkdirSync(folder);
    writeFileSync(join(folder, 'LICENSE'), 'Fixture license and copyright.\n');
    writeFileSync(join(folder, 'NOTICE'), 'Fixture attribution.\n');
    const chunks = [];
    for await (const chunk of tar.c({ cwd: root, gzip: true }, ['package'])) chunks.push(chunk);
    const cache = join(root, 'cache');
    const integrity = await cacache.put(cache, 'valid', Buffer.concat(chunks));
    const missingIntegrity = await cacache.put(cache, 'other', Buffer.from('not present'));
    await cacache.rm.content(cache, missingIntegrity);
    const invalidArchive = await cacache.put(cache, 'invalid', Buffer.from('not a tar archive'));
    const lock = JSON.stringify({
      lockfileVersion: 3,
      packages: {
        '': { name: 'fixture' },
        'node_modules/valid': { version: '1', integrity },
        'node_modules/missing': { version: '1', integrity: missingIntegrity },
        'node_modules/unpinned': { version: '1' },
        'node_modules/invalid': { version: '1', integrity: invalidArchive },
      },
    });
    const result = await collectLicenseInventory(lock, cache);
    const byPath = Object.fromEntries(result.packages.map((item) => [item.path, item]));
    assert.equal(result.legalClearance, 'NOT_CLEARED');
    assert.equal(byPath['node_modules/valid'].status, 'VERIFIED_TARBALL');
    assert.equal(byPath['node_modules/valid'].notices[0].text, 'Fixture license and copyright.\n');
    assert.equal(byPath['node_modules/valid'].notices[1].text, 'Fixture attribution.\n');
    assert.equal(byPath['node_modules/valid'].notices[0].scope, 'root');
    assert.equal(byPath['node_modules/missing'].status, 'CACHE_MISSING');
    assert.equal(byPath['node_modules/unpinned'].status, 'NO_INTEGRITY');
    assert.equal(byPath['node_modules/invalid'].status, 'INVALID_OR_UNREADABLE_TARBALL');
    assert.deepEqual(readdirSync(root).sort(), ['cache', 'package']);
    assert.equal(readFileSync(join(folder, 'LICENSE'), 'utf8'), 'Fixture license and copyright.\n');
    assert.deepEqual(await collectLicenseInventory(lock, cache), result);
    const digest = Buffer.from(String(integrity).split('-')[1], 'base64').toString('hex');
    writeFileSync(
      join(cache, 'content-v2', 'sha512', digest.slice(0, 2), digest.slice(2, 4), digest.slice(4)),
      'tampered',
    );
    const corrupt = await collectLicenseInventory(lock, cache);
    assert.equal(
      corrupt.packages.find((item) => item.path === 'node_modules/valid').status,
      'EINTEGRITY',
    );
    assert.deepEqual(
      corrupt.packages.find((item) => item.path === 'node_modules/valid').notices,
      [],
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('nested dependency license does not attest to the package and archive limits fail closed', async () => {
  const root = mkdtempSync(join(tmpdir(), 'mc32-license-limits-'));
  try {
    mkdirSync(join(root, 'package', 'node_modules', 'nested'), { recursive: true });
    writeFileSync(join(root, 'package', 'node_modules', 'nested', 'LICENSE'), 'Nested only');
    const chunks = [];
    for await (const chunk of tar.c({ cwd: root, gzip: true }, ['package'])) chunks.push(chunk);
    const cache = join(root, 'cache');
    const nested = await cacache.put(cache, 'nested', Buffer.concat(chunks));
    const header = new tar.Header({
      path: 'package/large',
      size: 32 * 1024 * 1024 + 1,
      type: 'File',
      mode: 420,
    });
    header.encode();
    const oversized = await cacache.put(
      cache,
      'oversized',
      gzipSync(Buffer.concat([header.block, Buffer.alloc(1024)])),
    );
    async function* largeExpansion() {
      const chunk = Buffer.alloc(1024 * 1024);
      for (let i = 0; i < 33; i++) yield chunk;
    }
    const compressedChunks = [];
    for await (const chunk of Readable.from(largeExpansion()).pipe(createGzip()))
      compressedChunks.push(chunk);
    const gzipBomb = await cacache.put(cache, 'gzip-bomb', Buffer.concat(compressedChunks));
    const doubleGzip = await cacache.put(
      cache,
      'double-gzip',
      gzipSync(gzipSync(Buffer.concat(chunks))),
    );
    const innerGzip = gzipSync(Buffer.concat(chunks));
    const innerHeader = Buffer.from(innerGzip.subarray(0, 10));
    innerHeader[3] |= 0x10;
    const disguisedGzip = Buffer.concat([
      innerHeader,
      Buffer.alloc(247, 65),
      Buffer.from('ustar\0'),
      innerGzip.subarray(10),
    ]);
    const disguised = await cacache.put(cache, 'disguised-gzip', gzipSync(disguisedGzip));
    const nestedBrotli = await cacache.put(
      cache,
      'nested-brotli',
      gzipSync(brotliCompressSync(Buffer.concat(chunks))),
    );
    const nestedZstd = await cacache.put(
      cache,
      'nested-zstd',
      gzipSync(Buffer.from([0x28, 0xb5, 0x2f, 0xfd, 0, 0, 0, 0])),
    );
    mkdirSync(join(root, 'unexpected'));
    writeFileSync(join(root, 'unexpected', 'LICENSE'), 'Nonstandard root');
    const unusualChunks = [];
    for await (const chunk of tar.c({ cwd: root, gzip: true }, ['unexpected']))
      unusualChunks.push(chunk);
    const unusualRoot = await cacache.put(cache, 'unusual-root', Buffer.concat(unusualChunks));
    const lock = JSON.stringify({
      lockfileVersion: 3,
      packages: {
        '': { name: 'fixture' },
        'node_modules/nested': { integrity: nested },
        'node_modules/oversized': { integrity: oversized },
        'node_modules/gzip-bomb': { integrity: gzipBomb },
        'node_modules/double-gzip': { integrity: doubleGzip },
        'node_modules/disguised-gzip': { integrity: disguised },
        'node_modules/nested-brotli': { integrity: nestedBrotli },
        'node_modules/nested-zstd': { integrity: nestedZstd },
        'node_modules/unusual-root': { integrity: unusualRoot },
      },
    });
    const result = await collectLicenseInventory(lock, cache);
    const byPath = Object.fromEntries(result.packages.map((item) => [item.path, item]));
    assert.equal(byPath['node_modules/nested'].status, 'NO_ROOT_NOTICE_FILE');
    assert.equal(byPath['node_modules/nested'].notices[0].scope, 'nested');
    assert.equal(byPath['node_modules/oversized'].status, 'ARCHIVE_LIMIT_EXCEEDED');
    assert.deepEqual(byPath['node_modules/oversized'].notices, []);
    assert.equal(byPath['node_modules/gzip-bomb'].status, 'ARCHIVE_LIMIT_EXCEEDED');
    assert.deepEqual(byPath['node_modules/gzip-bomb'].notices, []);
    for (const name of ['double-gzip', 'disguised-gzip', 'nested-brotli', 'nested-zstd']) {
      assert.equal(byPath[`node_modules/${name}`].status, 'INVALID_OR_UNREADABLE_TARBALL');
      assert.deepEqual(byPath[`node_modules/${name}`].notices, []);
    }
    assert.equal(byPath['node_modules/unusual-root'].status, 'NOTICE_REVIEW_REQUIRED');
    assert.equal(byPath['node_modules/unusual-root'].problems[0].reason, 'UNEXPECTED_ARCHIVE_ROOT');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('optional registry retrieval is bounded to trusted sources and verifies integrity', async () => {
  const root = mkdtempSync(join(tmpdir(), 'mc32-license-fetch-'));
  try {
    mkdirSync(join(root, 'package'));
    writeFileSync(join(root, 'package', 'LICENSE'), 'Registry fixture');
    const chunks = [];
    for await (const chunk of tar.c({ cwd: root, gzip: true }, ['package'])) chunks.push(chunk);
    const bytes = Buffer.concat(chunks);
    const cache = join(root, 'cache');
    const integrity = await cacache.put(cache, 'fixture', bytes);
    await cacache.rm.content(cache, integrity);
    const lock = (source) =>
      JSON.stringify({
        lockfileVersion: 3,
        packages: {
          '': { name: 'fixture' },
          'node_modules/test': { version: '1', integrity, resolved: source },
        },
      });
    let calls = 0;
    const fetchImpl = async (url, options) => {
      calls++;
      assert.equal(url, 'https://registry.npmjs.org/test/-/test-1.tgz');
      assert.equal(options.redirect, 'error');
      assert.ok(options.signal);
      return new Response(bytes);
    };
    const source = 'https://registry.npmjs.org/test/-/test-1.tgz';
    const accepted = await collectLicenseInventory(lock(source), cache, {
      fetchRegistry: true,
      fetchImpl,
    });
    assert.equal(accepted.packages[0].status, 'VERIFIED_TARBALL');
    assert.equal(accepted.packages[0].retrievedFrom, 'registry.npmjs.org');
    assert.equal(calls, 1);
    const denied = await collectLicenseInventory(lock('https://evil.example/test.tgz'), cache, {
      fetchRegistry: true,
      fetchImpl,
    });
    assert.equal(denied.packages[0].status, 'UNTRUSTED_SOURCE');
    assert.equal(calls, 1);
    const rejected = await collectLicenseInventory(lock(source), cache, {
      fetchRegistry: true,
      fetchImpl: async () => new Response('wrong bytes'),
    });
    assert.equal(rejected.packages[0].status, 'EINTEGRITY');
    assert.deepEqual(rejected.packages[0].notices, []);
    const noBudget = await collectLicenseInventory(lock(source), cache, {
      fetchRegistry: true,
      maxDownloads: 0,
      fetchImpl,
    });
    assert.equal(noBudget.packages[0].status, 'DOWNLOAD_LIMIT_REACHED');
    const redirect = await collectLicenseInventory(lock(source), cache, {
      fetchRegistry: true,
      fetchImpl: async () =>
        new Response(null, { status: 302, headers: { location: 'https://evil.example/' } }),
    });
    assert.equal(redirect.packages[0].status, 'REGISTRY_FETCH_FAILED');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
