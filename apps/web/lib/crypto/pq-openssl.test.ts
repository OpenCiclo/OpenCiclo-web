// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import * as nodeCrypto from "node:crypto";

import { describe, expect, it } from "vitest";

import { decapsulate, inviteKemKeys } from "@/lib/friends/kem";
import { fromBase64Url, toBase64Url } from "@/lib/friends/crypto";

import { base64ToBytes, bytesToHex, utf8ToBytes } from "./bytes";
import { signPqChallenge } from "./pq-sign";
import { unlockWallet } from "./wallet";

// Checks our keys, signatures and secrets against another implementation:
// OpenSSL 3.5 has both algorithms, and Node reaches it from 24.7. Older Node
// skips this file.
const encapsulateWithOpenSsl = (
  nodeCrypto as unknown as {
    encapsulate?: (key: nodeCrypto.KeyObject) => { sharedKey: Buffer; ciphertext: Buffer };
  }
).encapsulate;
const PHRASE = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

/** A raw public key as X.509 SubjectPublicKeyInfo, the form OpenSSL reads. */
function spki(oid: string, raw: Uint8Array): Buffer {
  const algorithm = Buffer.from(oid, "hex");
  const id = Buffer.concat([Buffer.from([0x30, algorithm.length]), algorithm]);
  const bits = Buffer.concat([Buffer.from([0x03, 0x82, (raw.length + 1) >> 8, (raw.length + 1) & 255, 0]), raw]);
  const length = id.length + bits.length;
  return Buffer.concat([Buffer.from([0x30, 0x82, length >> 8, length & 255]), id, bits]);
}
const ML_DSA_65 = "0609608648016503040312";
const ML_KEM_768 = "0609608648016503040402";
const publicKeyOf = (der: Buffer) => nodeCrypto.createPublicKey({ key: der, format: "der", type: "spki" });

describe.skipIf(!encapsulateWithOpenSsl)("against OpenSSL", () => {
  it("derives the keys the way HKDF-SHA-256 over the BIP39 seed says", () => {
    const wallet = unlockWallet(PHRASE);
    const seed = nodeCrypto.pbkdf2Sync(PHRASE, "mnemonic", 2048, 64, "sha512");
    const key = (label: string) => Buffer.from(nodeCrypto.hkdfSync("sha256", seed, "", label, 32)).toString("hex");
    expect(bytesToHex(wallet.aesKey)).toBe(key("oddy-aes-v1"));
    // An Ed25519 private key as PKCS#8, to get its public half from OpenSSL.
    const pkcs8 = Buffer.from(`302e020100300506032b657004220420${key("oddy-sign-v1")}`, "hex");
    const jwk = nodeCrypto.createPublicKey(nodeCrypto.createPrivateKey({ key: pkcs8, format: "der", type: "pkcs8" })).export({ format: "jwk" });
    expect(wallet.publicKeyHex).toBe(Buffer.from(jwk.x!, "base64url").toString("hex"));
    expect(wallet.pubkeyHash).toBe(nodeCrypto.createHash("sha256").update(Buffer.from(jwk.x!, "base64url")).digest("hex"));
    expect(bytesToHex(wallet.pqSignSeed)).toBe(key("ciclo-mldsa65-v1"));
    expect(bytesToHex(wallet.friendsKemKey)).toBe(key("ciclo-friends-mlkem768-v1"));
    expect(bytesToHex(wallet.friendsKey)).toBe(key("ciclo-friends-v1"));
  });

  it("verifies our sign-in signature with ML-DSA-65", () => {
    const wallet = unlockWallet(PHRASE);
    const nonce = "a1b2c3d4".repeat(8);
    const proof = signPqChallenge(wallet.pqSignSeed, wallet.pubkeyHash, nonce);
    const key = publicKeyOf(spki(ML_DSA_65, base64ToBytes(proof.publicKey)));
    const message = utf8ToBytes(`CICLO-AUTH-PQ-V1\n${wallet.pubkeyHash}\n${nonce}`);
    const verify = (context: string) =>
      nodeCrypto.verify(null, message, { key, context: utf8ToBytes(context) } as nodeCrypto.VerifyKeyObjectInput, base64ToBytes(proof.signature));
    expect(verify("ciclo-auth-mldsa65-v1")).toBe(true);
    expect(verify("another")).toBe(false);
  });

  it("opens with our ML-KEM-768 key what OpenSSL encapsulated to it", () => {
    const { publicKey, secretKey } = inviteKemKeys(new Uint8Array(32).fill(7), new Uint8Array(32).fill(8));
    const key = publicKeyOf(spki(ML_KEM_768, fromBase64Url(publicKey)!));
    const { sharedKey, ciphertext } = encapsulateWithOpenSsl!(key);
    expect(bytesToHex(decapsulate(toBase64Url(new Uint8Array(ciphertext)), secretKey))).toBe(sharedKey.toString("hex"));
  });
});
