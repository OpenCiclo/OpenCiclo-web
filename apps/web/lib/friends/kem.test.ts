// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { sha256 } from "@noble/hashes/sha2.js";
import { describe, expect, it } from "vitest";

import { bytesToHex, hexToBytes, utf8ToBytes } from "@/lib/crypto/bytes";

import {
  BadExchangeKeyError,
  hybridFingerprint,
  hybridPairKey,
  isHybridFingerprint,
  keyFingerprint,
  newExchangeKeys,
  pairKey,
  sealBox,
  toBase64Url,
} from "./crypto";
import { decapsulate, encapsulate, inviteKemKeys } from "./kem";
import { MAX_NAME_LENGTH } from "./limits";
import { MESSAGE_VERSION, parseHandshakeMessage, parseInviteMessage } from "./payload";

const KEM_KEY = hexToBytes("44".repeat(32));
const S = hexToBytes("11".repeat(32));
const digest = (text: string) => bytesToHex(sha256(utf8ToBytes(text)));

describe("the ML-KEM half of an invite", () => {
  it("gives both sides the same secret, and the same key for the same phrase and invite", () => {
    const mine = inviteKemKeys(KEM_KEY, S);
    const { ciphertext, shared } = encapsulate(mine.publicKey);
    expect(shared).toHaveLength(32);
    expect(bytesToHex(decapsulate(ciphertext, inviteKemKeys(KEM_KEY, S).secretKey))).toBe(bytesToHex(shared));
    // A fixed vector: another key would leave the invites already sent unanswerable.
    expect(digest(mine.publicKey)).toMatchInlineSnapshot(`"b5e0b2db11f12e5f1ce7f3f04ca71e96383eedd31568270b46249997639e801e"`);
    expect(inviteKemKeys(KEM_KEY, hexToBytes("22".repeat(32))).publicKey).not.toBe(mine.publicKey);
    expect(inviteKemKeys(hexToBytes("55".repeat(32)), S).publicKey).not.toBe(mine.publicKey);
  });

  it("gives another secret, not an error, to a ciphertext made for another key", () => {
    const { ciphertext, shared } = encapsulate(inviteKemKeys(KEM_KEY, S).publicKey);
    const other = inviteKemKeys(KEM_KEY, hexToBytes("22".repeat(32)));
    expect(bytesToHex(decapsulate(ciphertext, other.secretKey))).not.toBe(bytesToHex(shared));
  });

  it("refuses what is not a key or a ciphertext", () => {
    const { secretKey } = inviteKemKeys(KEM_KEY, S);
    expect(() => encapsulate("short")).toThrow(BadExchangeKeyError);
    // Right length, coefficients over the modulus.
    expect(() => encapsulate(toBase64Url(new Uint8Array(1184).fill(255)))).toThrow(BadExchangeKeyError);
    expect(() => decapsulate("short", secretKey)).toThrow(BadExchangeKeyError);
  });
});

describe("the hybrid pair key", () => {
  const ecdh = hexToBytes("22".repeat(32));
  const kem = hexToBytes("33".repeat(32));
  const transcript = {
    invitePub: toBase64Url(new Uint8Array(65).fill(4)),
    inviteKem: toBase64Url(new Uint8Array(1184).fill(1)),
    joinerPub: toBase64Url(new Uint8Array(65).fill(5)),
    kemCiphertext: toBase64Url(new Uint8Array(1088).fill(2)),
  };
  const K = bytesToHex(hybridPairKey(S, ecdh, kem, transcript));

  it("is the same as before", () => {
    // A fixed vector: a changed label or input order would break every friendship made with it.
    expect(K).toMatchInlineSnapshot(`"6bfa29502f1fffe5f04f0eae941857e8b61696ce9589c17b0661991dff24459c"`);
  });

  it("changes with each secret and each public value", () => {
    const zero = new Uint8Array(32);
    const values = [
      K,
      bytesToHex(pairKey(S, ecdh)),
      bytesToHex(hybridPairKey(zero, ecdh, kem, transcript)),
      bytesToHex(hybridPairKey(S, zero, kem, transcript)),
      bytesToHex(hybridPairKey(S, ecdh, zero, transcript)),
      bytesToHex(hybridPairKey(S, kem, ecdh, transcript)),
      bytesToHex(hybridPairKey(S, ecdh, kem, { ...transcript, invitePub: transcript.joinerPub, joinerPub: transcript.invitePub })),
      bytesToHex(hybridPairKey(S, ecdh, kem, { ...transcript, inviteKem: toBase64Url(new Uint8Array(1184).fill(9)) })),
      bytesToHex(hybridPairKey(S, ecdh, kem, { ...transcript, kemCiphertext: toBase64Url(new Uint8Array(1088).fill(9)) })),
    ];
    expect(new Set(values).size).toBe(values.length);
    expect(() => hybridPairKey(S, ecdh, new Uint8Array(31), transcript)).toThrow(BadExchangeKeyError);
  });
});

describe("the messages that carry it", () => {
  const base = { v: MESSAGE_VERSION, selfId: "a".repeat(32), at: "2026-12-25" };

  it("fit in a box with the longest name there is", async () => {
    const keys = await newExchangeKeys();
    const kem = inviteKemKeys(KEM_KEY, S).publicKey;
    // A lone surrogate is the character that takes most room in JSON.
    for (const name of ["\ud800".repeat(MAX_NAME_LENGTH), "é".repeat(MAX_NAME_LENGTH), "🌊".repeat(MAX_NAME_LENGTH / 2)]) {
      const invite = { t: "invite", ...base, name, pub: keys.publicKey, kem };
      expect(parseInviteMessage(invite)).toEqual(invite);
      await expect(sealBox(KEM_KEY, invite)).resolves.toBeTruthy();
    }
  });

  it("are dropped when the ML-KEM part is damaged or missing", async () => {
    const { publicKey: pub } = await newExchangeKeys();
    const { ciphertext } = encapsulate(inviteKemKeys(KEM_KEY, S).publicKey);
    const answer = { t: "handshake-pq", ...base, name: "Ana", pub, kem: ciphertext };
    expect(parseHandshakeMessage(answer)).toEqual(answer);
    expect(parseHandshakeMessage({ ...answer, kem: undefined })).toBeNull();
    expect(parseHandshakeMessage({ ...answer, kem: ciphertext.slice(1) })).toBeNull();
    expect(parseInviteMessage({ t: "invite", ...base, name: "Emma", pub, kem: "x" })).toBeNull();
    // Without one it is the message from before ML-KEM.
    expect(parseInviteMessage({ t: "invite", ...base, name: "Emma", pub })).not.toHaveProperty("kem");
    expect(parseHandshakeMessage({ ...answer, t: "handshake" })).not.toHaveProperty("kem");
  });

  it("have a fingerprint of both keys that no v1 link has", async () => {
    const { publicKey } = await newExchangeKeys();
    const kem = inviteKemKeys(KEM_KEY, S).publicKey;
    const fingerprint = hybridFingerprint(publicKey, kem);
    expect(isHybridFingerprint(fingerprint)).toBe(true);
    expect(isHybridFingerprint(keyFingerprint(publicKey))).toBe(false);
    expect(hybridFingerprint(publicKey, inviteKemKeys(KEM_KEY, hexToBytes("22".repeat(32))).publicKey)).not.toBe(fingerprint);
    expect(hybridFingerprint((await newExchangeKeys()).publicKey, kem)).not.toBe(fingerprint);
  });
});
