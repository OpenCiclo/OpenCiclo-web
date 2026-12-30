// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

// The post-quantum half of a sign-in: ML-DSA-65 (FIPS 204) over the same
// one-time challenge that Ed25519 signs (lib/crypto/wallet.ts). A sign-in needs
// both, so forging one means breaking both. The key pair comes from the phrase
// (`Wallet.pqSignSeed`), so every device with the 12 words has it and nothing
// new has to be stored or backed up. The host keeps a SHA-256 of the public key
// (accounts.pq_pubkey_hash, drizzle/0010).
//
// The browser loads this file only when it signs in (lib/client/api.ts): do not
// import it from a module every page loads.

import { sha256 } from "@noble/hashes/sha2.js";
import { ml_dsa65 } from "@noble/post-quantum/ml-dsa.js";

import { base64ToBytes, bytesToBase64, bytesToHex, utf8ToBytes } from "./bytes";

// Part of the format, like the labels in wallet.ts: another prefix or context
// and no signature verifies.
const PQ_AUTH_MESSAGE_PREFIX = "CICLO-AUTH-PQ-V1";
const PQ_AUTH_CONTEXT = utf8ToBytes("ciclo-auth-mldsa65-v1");

const PUBLIC_KEY_BYTES = 1952;
const SIGNATURE_BYTES = 3309;

/** What a sign-in sends besides the Ed25519 signature. Both base64. */
export type PqProof = { publicKey: string; signature: string };

function message(pubkeyHash: string, nonce: string): Uint8Array {
  return utf8ToBytes(`${PQ_AUTH_MESSAGE_PREFIX}\n${pubkeyHash}\n${nonce}`);
}

/** Signs a sign-in challenge. `pubkeyHash` (the account) is signed too: a proof is no use for another account. */
export function signPqChallenge(seed: Uint8Array, pubkeyHash: string, nonce: string): PqProof {
  const { publicKey, secretKey } = ml_dsa65.keygen(seed);
  const signature = ml_dsa65.sign(message(pubkeyHash, nonce), secretKey, { context: PQ_AUTH_CONTEXT });
  secretKey.fill(0);
  return { publicKey: bytesToBase64(publicKey), signature: bytesToBase64(signature) };
}

/** `value` as `length` bytes of canonical base64, or null. */
function exactBase64(value: unknown, length: number): Uint8Array | null {
  if (typeof value !== "string" || value.length !== Math.ceil(length / 3) * 4) return null;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  const bytes = base64ToBytes(value);
  return bytes.length === length && bytesToBase64(bytes) === value ? bytes : null;
}

/** A proof from a request body with the exact sizes ML-DSA-65 has, or null. */
export function parsePqProof(publicKey: unknown, signature: unknown): PqProof | null {
  if (!exactBase64(publicKey, PUBLIC_KEY_BYTES) || !exactBase64(signature, SIGNATURE_BYTES)) return null;
  return { publicKey: publicKey as string, signature: signature as string };
}

export function verifyPqChallenge(proof: PqProof, pubkeyHash: string, nonce: string): boolean {
  const publicKey = exactBase64(proof.publicKey, PUBLIC_KEY_BYTES);
  const signature = exactBase64(proof.signature, SIGNATURE_BYTES);
  if (!publicKey || !signature) return false;
  return ml_dsa65.verify(signature, message(pubkeyHash, nonce), publicKey, { context: PQ_AUTH_CONTEXT });
}

/** What the host stores of the public key (64 hex characters). */
export function pqKeyHash(proof: PqProof): string {
  return bytesToHex(sha256(base64ToBytes(proof.publicKey)));
}
