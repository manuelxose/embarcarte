// Fixed keys are test fixtures only and are never production credentials.
import { createHmac } from 'node:crypto';

export const fixtureIdentityKeys = new Map([
  ['p1', Buffer.alloc(32, 1)],
  ['p', Buffer.alloc(32, 2)],
  ['sim', Buffer.alloc(32, 3)],
]);

export function issueFixtureCredential(service, principal, expiresAt) {
  const challenge = service.challenge(principal);
  const key = fixtureIdentityKeys.get(principal);
  if (!challenge || !key) return null;
  const signature = createHmac('sha256', key)
    .update('mc32-issue-v1\0')
    .update(principal)
    .update('\0')
    .update(challenge)
    .update('\0')
    .update(String(expiresAt))
    .digest();
  return service.issue(principal, expiresAt, challenge, signature);
}
