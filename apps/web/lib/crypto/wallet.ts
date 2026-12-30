// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import * as ed25519 from "@noble/ed25519";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { sha512 } from "@noble/hashes/sha2.js";

import { bytesToHex, hexToBytes, utf8ToBytes } from "./bytes";

ed25519.hashes.sha512 = sha512;

const AES_INFO = utf8ToBytes("oddy-aes-v1");
const SIGN_INFO = utf8ToBytes("oddy-sign-v1");
// Seals the friend book (lib/friends/book.ts). Its own label, so it never
// equals the diary key; changing it would lock every friend book.
const FRIENDS_INFO = utf8ToBytes("ciclo-friends-v1");
// Post-quantum keys, each with its own label (never derived from a classical
// private key: breaking that one must not give this one away).
const PQ_SIGN_INFO = utf8ToBytes("ciclo-mldsa65-v1");
const FRIENDS_KEM_INFO = utf8ToBytes("ciclo-friends-mlkem768-v1");
export const AUTH_MESSAGE_PREFIX = "CICLO-AUTH-V1";
export const LEGACY_AUTH_MESSAGE_PREFIX = "ODDY-AUTH-V1";

export class InvalidPhraseError extends Error {
  constructor() {
    super("Invalid recovery phrase");
    this.name = "InvalidPhraseError";
  }
}

function challengeBytes(prefix: string, pubkeyHash: string, nonce: string): Uint8Array {
  return utf8ToBytes(`${prefix}\n${pubkeyHash}\n${nonce}`);
}

export type Wallet = {
  mnemonic: string;
  aesKey: Uint8Array;
  signSeed: Uint8Array;
  friendsKey: Uint8Array;
  /** Seed of the ML-DSA-65 key that signs in next to Ed25519 (lib/crypto/pq-sign.ts). */
  pqSignSeed: Uint8Array;
  /** Gives each friend invite its ML-KEM-768 key (lib/friends/kem.ts). */
  friendsKemKey: Uint8Array;
  publicKeyHex: string;
  pubkeyHash: string;
};

export function createMnemonic(): string {
  return generateMnemonic(wordlist, 128);
}

export function unlockWallet(mnemonic: string): Wallet {
  const normalized = mnemonic.trim().toLowerCase().replace(/\s+/g, " ");
  if (!validateMnemonic(normalized, wordlist)) {
    throw new InvalidPhraseError();
  }
  const seed = mnemonicToSeedSync(normalized);
  const aesKey = hkdf(sha256, seed, undefined, AES_INFO, 32);
  const signSeed = hkdf(sha256, seed, undefined, SIGN_INFO, 32);
  const friendsKey = hkdf(sha256, seed, undefined, FRIENDS_INFO, 32);
  const pqSignSeed = hkdf(sha256, seed, undefined, PQ_SIGN_INFO, 32);
  const friendsKemKey = hkdf(sha256, seed, undefined, FRIENDS_KEM_INFO, 32);
  const publicKey = ed25519.getPublicKey(signSeed);
  const pubkeyHash = bytesToHex(sha256(publicKey));
  return {
    mnemonic: normalized,
    aesKey,
    signSeed,
    friendsKey,
    pqSignSeed,
    friendsKemKey,
    publicKeyHex: bytesToHex(publicKey),
    pubkeyHash,
  };
}

export function createWallet(): Wallet {
  return unlockWallet(createMnemonic());
}

export function challengeMessage(pubkeyHash: string, nonce: string): Uint8Array {
  return challengeBytes(AUTH_MESSAGE_PREFIX, pubkeyHash, nonce);
}

export function signChallenge(wallet: Wallet, nonce: string): string {
  const signature = ed25519.sign(challengeMessage(wallet.pubkeyHash, nonce), wallet.signSeed);
  return bytesToHex(signature);
}

export function verifyChallenge(
  publicKeyHex: string,
  pubkeyHash: string,
  nonce: string,
  signatureHex: string,
): boolean {
  const publicKey = hexToBytes(publicKeyHex);
  const expectedHash = bytesToHex(sha256(publicKey));
  if (expectedHash !== pubkeyHash) return false;
  for (const prefix of [AUTH_MESSAGE_PREFIX, LEGACY_AUTH_MESSAGE_PREFIX]) {
    if (
      ed25519.verify(
        hexToBytes(signatureHex),
        challengeBytes(prefix, pubkeyHash, nonce),
        publicKey,
      )
    ) {
      return true;
    }
  }
  return false;
}
