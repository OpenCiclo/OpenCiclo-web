// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Until this day an account that already has a post-quantum key may still sign
 * in with Ed25519 alone. Only builds from before ML-DSA-65 do that (an Android
 * app not updated yet, a tab left open), and they get time to update. From then
 * on both signatures are required: without this end date anyone who could forge
 * Ed25519 would just claim to be an old build. Accounts with no post-quantum
 * key yet get theirs at their next sign-in, whatever the date.
 */
export const CLASSICAL_SIGN_IN_ENDS = Date.UTC(2027, 3, 1);

export type PqSignInVerdict =
  /** Signed with the account's post-quantum key, or neither side has one. */
  | "ok"
  /** First sign-in with a post-quantum key: store it. */
  | "enroll"
  /** The account has a key and this old build did not use it; still allowed. */
  | "classical"
  /** The same, past CLASSICAL_SIGN_IN_ENDS: the app must be updated. */
  | "outdated"
  /** A post-quantum key that is not the account's. */
  | "refused";

/**
 * What to do with a sign-in whose signatures already verified. `stored`: the
 * account's key hash, null when it has none. `offered`: the hash of the key
 * that signed this challenge, null when the build sent none.
 */
export function pqSignInVerdict(stored: string | null, offered: string | null, now = Date.now()): PqSignInVerdict {
  if (offered === null) {
    if (stored === null) return "ok";
    return now < CLASSICAL_SIGN_IN_ENDS ? "classical" : "outdated";
  }
  if (stored === null) return "enroll";
  return stored === offered ? "ok" : "refused";
}
