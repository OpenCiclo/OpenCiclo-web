// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

// The post-quantum half of a friend invite: ML-KEM-768 (FIPS 203), next to the
// ECDH P-256 exchange (lib/friends/crypto.ts). The pair key needs both secrets,
// so it stays safe as long as either one does.
//
// Loaded only when an invite is made or answered (`loadKem` in
// lib/client/friends-sync.ts): do not import it from a module every page loads.

import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { ml_kem768 } from "@noble/post-quantum/ml-kem.js";

import { utf8ToBytes } from "@/lib/crypto/bytes";
import { BadExchangeKeyError, fromBase64Url, isKemCiphertext, isKemPublicKey, toBase64Url } from "@/lib/friends/crypto";

// Part of the format, like every label in crypto.ts.
const INVITE_KEM_INFO = utf8ToBytes("ciclo-friends-invite-kem-v1");

/**
 * The ML-KEM key pair of one invite. It comes from the wallet's `friendsKemKey`
 * and the invite's random secret S, so any of the inviter's devices can make it
 * again and the friend book holds nothing new (an older build that saves the
 * book would drop a field it does not know). It is independent of the invite's
 * ECDH key: breaking that one says nothing about this one.
 */
export function inviteKemKeys(kemKey: Uint8Array, secret: Uint8Array): { publicKey: string; secretKey: Uint8Array } {
  const { publicKey, secretKey } = ml_kem768.keygen(hkdf(sha256, kemKey, secret, INVITE_KEM_INFO, 64));
  return { publicKey: toBase64Url(publicKey), secretKey };
}

/** The joiner's side: a fresh shared secret, and the ciphertext that gives it to the inviter. */
export function encapsulate(publicKey: string): { ciphertext: string; shared: Uint8Array } {
  const bytes = isKemPublicKey(publicKey) ? fromBase64Url(publicKey) : null;
  if (!bytes) throw new BadExchangeKeyError();
  try {
    const { cipherText, sharedSecret } = ml_kem768.encapsulate(bytes);
    return { ciphertext: toBase64Url(cipherText), shared: sharedSecret };
  } catch {
    // Not a valid encoding of a key (FIPS 203 modulus check).
    throw new BadExchangeKeyError();
  }
}

/**
 * The inviter's side. A ciphertext made for another key does not fail: it gives
 * a different secret (FIPS 203 implicit rejection), so the pair keys differ and
 * nothing sealed with one opens with the other.
 */
export function decapsulate(ciphertext: string, secretKey: Uint8Array): Uint8Array {
  const bytes = isKemCiphertext(ciphertext) ? fromBase64Url(ciphertext) : null;
  if (!bytes) throw new BadExchangeKeyError();
  return ml_kem768.decapsulate(bytes, secretKey);
}
