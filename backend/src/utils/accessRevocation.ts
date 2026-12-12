/**
 * Access tokens stay valid until they expire (15 minutes by default). When an
 * account is closed or loses its role, tokens issued before that moment must
 * stop working at once. Kept in memory: the app runs as a single process, and
 * a restart only brings back the short expiry.
 */
const revokedAt = new Map<string, number>();

export function revokeAccessTokens(userId: string): void {
  revokedAt.set(userId, Math.floor(Date.now() / 1000));
}

/** `issuedAt` is the token's `iat` claim, in seconds. */
export function isAccessRevoked(userId: string, issuedAt = 0): boolean {
  const since = revokedAt.get(userId);
  return since !== undefined && issuedAt <= since;
}
