// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { entropyToMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";

import { bytesToBase64, toBufferSource, utf8ToBytes } from "@/lib/crypto/bytes";
import { PBKDF2_ITERATIONS, type WrappedKit } from "@/lib/crypto/wrap";
import { requireSecret } from "@/lib/server/env";

// POST /api/recovery/fetch must not reveal whether an email has a Ciclo
// account: for a health app, that fact alone is sensitive. Unknown and
// unverified emails get a decoy kit instead of a 404.
//
// The decoy is built exactly like a real kit: a valid 12-word BIP39 phrase,
// AES-256-GCM with a 12-byte nonce, a 16-byte salt, and the same wrap
// parameters, so lengths and fields match. It is deterministic per email
// (asking twice gives the same answer) and no password opens it, so the
// client reports "wrong email or password" as for any failed sign-in.
//
// A real kit changes when its owner changes the password. If a decoy never
// did, a change seen from outside would prove there is an account. So each
// email's decoy also changes, at a pace of its own: every 6 to 24 months, at
// moments only the server's secret gives. Until its first change a decoy is
// the one served before this rule, so the release changed none of them.

const DAY_MS = 24 * 60 * 60 * 1000;
const PACE_START = Date.UTC(2026, 11, 25);

function derive(label: string, lookup: string): Uint8Array {
  const secret = requireSecret("EMAIL_LOOKUP_SECRET");
  return hmac(sha256, utf8ToBytes(secret), utf8ToBytes(`recovery-decoy:v1:${label}:${lookup}`));
}

/** How many times this email's decoy has changed by `now`. */
export function decoyEpoch(emailLookup: string, now: Date): number {
  const pace = derive("pace", emailLookup);
  const view = new DataView(pace.buffer, pace.byteOffset, pace.byteLength);
  const period = (180 + (view.getUint32(0) % 541)) * DAY_MS;
  const offset = view.getUint32(4) / 2 ** 32;
  return Math.max(0, Math.floor((now.getTime() - PACE_START) / period + offset));
}

export async function decoyKit(lookup: string, now = new Date()): Promise<WrappedKit> {
  const epoch = decoyEpoch(lookup, now);
  const emailLookup = epoch === 0 ? lookup : `${lookup}:${epoch}`;
  const phrase = entropyToMnemonic(derive("entropy", emailLookup).slice(0, 16), wordlist);
  const nonce = derive("nonce", emailLookup).slice(0, 12);
  const key = await crypto.subtle.importKey(
    "raw",
    toBufferSource(derive("key", emailLookup)),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const sealed = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: toBufferSource(nonce) },
    key,
    toBufferSource(utf8ToBytes(phrase)),
  );
  return {
    wrappedSecret: bytesToBase64(new Uint8Array(sealed)),
    wrapNonce: bytesToBase64(nonce),
    wrapSalt: bytesToBase64(derive("salt", emailLookup).slice(0, 16)),
    // Same key order as a real kit read back from the jsonb column, and the
    // count new kits are made with (every kit stored so far uses it).
    wrapParams: { kdf: "pbkdf2-sha256", hash: "SHA-256", iterations: PBKDF2_ITERATIONS },
  };
}
