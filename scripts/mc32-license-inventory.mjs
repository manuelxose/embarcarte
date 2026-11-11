// Evidence collection only; a verified tarball is not a legal clearance.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { TextDecoder } from 'node:util';
import { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';

const require = createRequire(import.meta.url);
let cacache, tar, ssri;
try {
  cacache = require('cacache');
  tar = require('tar');
  ssri = require('ssri');
} catch (error) {
  throw new Error(`MISSING_INVENTORY_RUNTIME_DEPENDENCY: ${error.message}`);
}
const sha256 = (value) => createHash('sha256').update(value).digest('hex');
const noticeName = /(?:^|\/)(?:licen[cs]e|copying|notice)(?:$|[._-])/i;
const decoder = new TextDecoder('utf-8', { fatal: true });
const MAX_NOTICE_BYTES = 256 * 1024;
const MAX_ARCHIVE_BYTES = 32 * 1024 * 1024;
const MAX_UNPACKED_BYTES = 32 * 1024 * 1024;
const MAX_NOTICES_BYTES = 8 * 1024 * 1024;
const MAX_ENTRIES = 20000;
const limit = () =>
  Object.assign(new Error('ARCHIVE_LIMIT_EXCEEDED'), { code: 'ARCHIVE_LIMIT_EXCEEDED' });

async function readBounded(stream, maxBytes = MAX_ARCHIVE_BYTES) {
  const chunks = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > maxBytes) throw limit();
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function fetchRegistryTarball(source, fetchImpl) {
  let url;
  try {
    url = new URL(source);
  } catch {
    throw Object.assign(new Error('Untrusted source'), { code: 'UNTRUSTED_SOURCE' });
  }
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'registry.npmjs.org' ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    !url.pathname.endsWith('.tgz')
  )
    throw Object.assign(new Error('Untrusted source'), { code: 'UNTRUSTED_SOURCE' });
  const response = await fetchImpl(url.href, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (
    !response.ok ||
    response.redirected ||
    (response.url && response.url !== url.href) ||
    !response.body
  )
    throw Object.assign(new Error('Registry request failed'), { code: 'REGISTRY_FETCH_FAILED' });
  const length = response.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_ARCHIVE_BYTES)) throw limit();
  return readBounded(response.body);
}

async function noticesInTarball(data) {
  if (data[0] !== 0x1f || data[1] !== 0x8b) throw new Error('EXPECTED_GZIP');
  data = await readBounded(Readable.from([data]).pipe(createGunzip()), MAX_UNPACKED_BYTES);
  if (data[0] === 0x1f && data[1] === 0x8b) throw new Error('NESTED_GZIP');
  if (data.length < 512 || data.subarray(257, 262).toString('ascii') !== 'ustar')
    throw new Error('EXPECTED_PLAIN_TAR');
  const notices = [];
  const problems = [];
  const pending = [];
  let archiveRoot;
  let entries = 0;
  let unpacked = 0;
  let noticeBytes = 0;
  await new Promise((resolve, reject) => {
    const parser = tar.t({
      strict: true,
      brotli: false,
      zstd: false,
      onReadEntry(entry) {
        entries++;
        unpacked += entry.size;
        if (
          entries > MAX_ENTRIES ||
          !Number.isSafeInteger(entry.size) ||
          entry.size < 0 ||
          unpacked > MAX_UNPACKED_BYTES
        ) {
          parser.abort(limit());
          return;
        }
        const parts = entry.path.split('/').filter(Boolean);
        if (!archiveRoot) {
          archiveRoot = parts[0];
          if (archiveRoot !== 'package')
            problems.push({ path: entry.path, reason: 'UNEXPECTED_ARCHIVE_ROOT' });
        }
        if (parts[0] !== archiveRoot)
          problems.push({ path: entry.path, reason: 'MULTIPLE_ARCHIVE_ROOTS' });
        if (!noticeName.test(entry.path)) return;
        if (
          entry.path.startsWith('/') ||
          /^[a-z]:/i.test(entry.path) ||
          entry.path.includes('\\') ||
          entry.path.split('/').includes('..')
        ) {
          problems.push({ path: entry.path, reason: 'INVALID_PATH' });
          return;
        }
        if (entry.type !== 'File' || entry.size > MAX_NOTICE_BYTES) {
          problems.push({
            path: entry.path,
            reason: entry.type !== 'File' ? 'NOT_A_FILE' : 'TOO_LARGE',
          });
          return;
        }
        noticeBytes += entry.size;
        if (noticeBytes > MAX_NOTICES_BYTES) {
          parser.abort(limit());
          return;
        }
        pending.push(
          new Promise((done) => {
            const chunks = [];
            entry.on('data', (chunk) => chunks.push(chunk));
            entry.on('end', () => {
              const bytes = Buffer.concat(chunks);
              try {
                const text = decoder.decode(bytes);
                if (!text.trim()) throw new Error('EMPTY');
                notices.push({
                  path: entry.path,
                  scope: parts.length === 2 && parts[0] === archiveRoot ? 'root' : 'nested',
                  sha256: sha256(bytes),
                  text,
                });
              } catch {
                problems.push({ path: entry.path, reason: 'EMPTY_OR_NON_UTF8' });
              }
              done();
            });
          }),
        );
      },
    });
    parser.on('error', reject);
    parser.on('end', resolve);
    parser.end(data);
  });
  await Promise.all(pending);
  notices.sort((a, b) => a.path.localeCompare(b.path, 'en'));
  problems.sort((a, b) => a.path.localeCompare(b.path, 'en'));
  return { notices, problems };
}

export async function collectLicenseInventory(lockText, cachePath, options = {}) {
  const maxDownloads = options.fetchRegistry ? (options.maxDownloads ?? 128) : 0;
  if (!Number.isInteger(maxDownloads) || maxDownloads < 0 || maxDownloads > 128)
    throw new Error('INVALID_DOWNLOAD_LIMIT');
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const lock = JSON.parse(lockText);
  if (lock.lockfileVersion !== 3 || !lock.packages?.['']) throw new Error('INVALID_LOCKFILE');
  const entries = Object.entries(lock.packages)
    .filter(([path]) => path)
    .sort(([a], [b]) => a.localeCompare(b, 'en'));
  const packages = [];
  let downloads = 0;
  for (const [path, record] of entries) {
    const item = {
      path,
      version: record.version ?? null,
      source: record.resolved ?? null,
      integrity: record.integrity ?? null,
      retrievedFrom: null,
      status: 'NO_INTEGRITY',
      notices: [],
      problems: [],
    };
    if (record.integrity) {
      try {
        let data;
        try {
          data = await readBounded(cacache.get.stream.byDigest(cachePath, record.integrity));
          item.retrievedFrom = 'npm-cache';
        } catch (error) {
          if (error?.code !== 'ENOENT' || !options.fetchRegistry) throw error;
          if (downloads >= maxDownloads)
            throw Object.assign(new Error('Download limit'), { code: 'DOWNLOAD_LIMIT_REACHED' });
          downloads++;
          try {
            data = await fetchRegistryTarball(record.resolved, fetchImpl);
          } catch (error) {
            if (error?.code) throw error;
            throw Object.assign(new Error('Registry request failed'), {
              code: 'REGISTRY_FETCH_FAILED',
            });
          }
          item.retrievedFrom = 'registry.npmjs.org';
        }
        ssri.checkData(data, record.integrity, { error: true });
        const found = await noticesInTarball(data);
        item.notices = found.notices;
        item.problems = found.problems;
        item.status = found.problems.length
          ? 'NOTICE_REVIEW_REQUIRED'
          : found.notices.some((notice) => notice.scope === 'root')
            ? 'VERIFIED_TARBALL'
            : 'NO_ROOT_NOTICE_FILE';
      } catch (error) {
        item.status = [
          'ENOENT',
          'ARCHIVE_LIMIT_EXCEEDED',
          'DOWNLOAD_LIMIT_REACHED',
          'UNTRUSTED_SOURCE',
          'REGISTRY_FETCH_FAILED',
          'EINTEGRITY',
        ].includes(error?.code)
          ? error.code === 'ENOENT'
            ? 'CACHE_MISSING'
            : error.code
          : 'INVALID_OR_UNREADABLE_TARBALL';
      }
    }
    packages.push(item);
  }
  return {
    format: 'mc32-tarball-notices-v1',
    lockSha256: sha256(lockText),
    source: options.fetchRegistry ? 'npm-cache-and-registry' : 'npm-cache-only',
    downloads,
    legalClearance: 'NOT_CLEARED',
    packages,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (
    process.argv.length < 4 ||
    process.argv.length > 5 ||
    (process.argv[4] && process.argv[4] !== '--fetch-registry')
  )
    throw new Error(
      'Usage: node mc32-license-inventory.mjs <package-lock.json> <npm-cache/_cacache> [--fetch-registry]',
    );
  const result = await collectLicenseInventory(
    readFileSync(process.argv[2], 'utf8'),
    process.argv[3],
    { fetchRegistry: process.argv[4] === '--fetch-registry' },
  );
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
