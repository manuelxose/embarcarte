/**
 * MC-26 transaction guards (deterministic, read-only text scanning).
 *
 * These are copy/source heuristics, not a security scanner. They exist so the
 * validator and the adversarial suite share ONE definition of a production
 * leak and of a forbidden primitive in the transaction domain. A green scan is
 * evidence about the scanned bytes only; it is not evidence of network or read
 * isolation (the ACL sandbox confines writes and deletes only).
 */

/** The transaction domain tree: internal, test-only, never part of the app bundle. */
export const DOMAIN_ROOT = 'src/app/marea-commerce';

/** Production source inputs that must never reference the transaction domain. */
export const PRODUCTION_ROOTS = ['src/app', 'src/server'];

/** Excluded from the production scan: the internal domain itself. */
export const PRODUCTION_EXCLUSIONS = [DOMAIN_ROOT];

/**
 * Forbidden primitives in the transaction domain. Every entry is a refusal in
 * the validator; a single match fails the milestone.
 */
export const DOMAIN_SOURCE_RULES = Object.freeze([
  { id: 'NETWORK', pattern: /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource)\s*\(/u, message: 'network primitive' },
  { id: 'HTTP_IMPORT', pattern: /(?:from\s+|require\(\s*)['"](?:node:)?(?:https?|net|tls|dns)['"]/u, message: 'network module import' },
  { id: 'HTTP_CLIENT', pattern: /\bHttpClient\b/u, message: 'Angular HTTP client' },
  { id: 'BEACON', pattern: /navigator\.sendBeacon/u, message: 'beacon primitive' },
  { id: 'CLOCK', pattern: /(?:Date\.now\s*\(|new Date\s*\(|performance\.now\s*\()/u, message: 'clock read (non-deterministic)' },
  { id: 'RANDOM', pattern: /Math\.random\s*\(/u, message: 'randomness (non-deterministic)' },
  { id: 'CRYPTO', pattern: /\bcrypto\./u, message: 'crypto primitive (not authorised in the test domain)' },
  { id: 'ENV', pattern: /process\.env/u, message: 'environment/secret read' },
  { id: 'SECRET', pattern: /(?:sk_live_|sk_test_|BEGIN (?:RSA |EC )?PRIVATE KEY)/u, message: 'credential-shaped literal' },
  { id: 'CARD_DATA', pattern: /\b(?:cardNumber|card_number|pan|cvv|cvc|track1|track2)\s*[:=]/iu, message: 'card-data field' },
]);

/**
 * Production leak markers: a production source file that references the
 * transaction domain, its test-only identifiers or its internal functions.
 */
export const PRODUCTION_LEAK_RULES = Object.freeze([
  { id: 'DOMAIN_IMPORT', pattern: /marea-commerce/u, message: 'references the internal transaction domain' },
  { id: 'TESTONLY_ID', pattern: /MC26-TESTONLY-/u, message: 'carries a TESTONLY identifier' },
  { id: 'TEST_FUNCTION', pattern: /\b(?:OFFLINE_TEST_ADAPTER|confirmPaymentFromClient|WEBHOOK_TEST_SIGNING_KEY|selectProviderAdapter|createPaymentStateRecord|evaluateCheckoutEligibility)\b/u, message: 'carries transaction test code' },
]);

function problems(rules, path, text) {
  const found = [];
  for (const rule of rules) {
    if (rule.pattern.test(text)) found.push(`${path}: ${rule.message} [${rule.id}]`);
  }
  return found;
}

/** Problems in one transaction-domain source file. */
export function domainSourceProblems(path, text) {
  return problems(DOMAIN_SOURCE_RULES, path, text);
}

/** Leaks in one production source file. */
export function productionLeakProblems(path, text) {
  return problems(PRODUCTION_LEAK_RULES, path, text);
}
