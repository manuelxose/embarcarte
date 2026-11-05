/**
 * Deterministic, non-cryptographic FNV-1a hex digest (32-bit).
 *
 * Used for synthetic test identifiers and webhook signatures in the MC-26 test
 * domain. It is NOT a security primitive and is NOT a secret: it is deterministic
 * and collision-prone by design, exactly like the MC-25 readiness engine's
 * fingerprint. A real provider integration would replace the webhook signature
 * with a cryptographic HMAC over a provider secret; MC-26 has no live provider
 * and no secret, so a synthetic deterministic digest suffices.
 */

export function fnv1aHex(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}
