// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import { parsePqProof, pqKeyHash, signPqChallenge, verifyPqChallenge } from "./pq-sign";
import { createWallet, unlockWallet } from "./wallet";

const NONCE = "a1b2c3d4".repeat(8);
const PHRASE = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

describe("the post-quantum sign-in signature", () => {
  it("comes from the phrase, always with the same key", () => {
    const wallet = unlockWallet(PHRASE);
    const proof = signPqChallenge(wallet.pqSignSeed, wallet.pubkeyHash, NONCE);
    expect(verifyPqChallenge(proof, wallet.pubkeyHash, NONCE)).toBe(true);
    // A fixed vector: another key would lock out every account that has this one.
    expect(pqKeyHash(proof)).toMatchInlineSnapshot(`"dff416f1cefab294748657c57677bcc4109f66239d6a89fe0b42772cc98b2d30"`);
    // Signing twice gives different signatures (hedged) and the same key.
    const again = signPqChallenge(wallet.pqSignSeed, wallet.pubkeyHash, NONCE);
    expect(again.signature).not.toBe(proof.signature);
    expect(again.publicKey).toBe(proof.publicKey);
  });

  it("is no use for another challenge, account or key", () => {
    const wallet = createWallet();
    const other = createWallet();
    const proof = signPqChallenge(wallet.pqSignSeed, wallet.pubkeyHash, NONCE);
    const theirs = signPqChallenge(other.pqSignSeed, wallet.pubkeyHash, NONCE);
    expect(verifyPqChallenge(proof, wallet.pubkeyHash, "00".repeat(32))).toBe(false);
    expect(verifyPqChallenge(proof, other.pubkeyHash, NONCE)).toBe(false);
    expect(verifyPqChallenge({ ...proof, publicKey: theirs.publicKey }, wallet.pubkeyHash, NONCE)).toBe(false);
  });

  it("is read only at its exact size, in canonical base64", () => {
    const wallet = createWallet();
    const { publicKey, signature } = signPqChallenge(wallet.pqSignSeed, wallet.pubkeyHash, NONCE);
    expect(parsePqProof(publicKey, signature)).toEqual({ publicKey, signature });
    expect(publicKey.length + signature.length).toBe(7016);
    for (const bad of [undefined, null, 5, "", signature.slice(4), `${signature}AAAA`, signature.replace(/^./, "-")]) {
      expect(parsePqProof(publicKey, bad)).toBeNull();
    }
    expect(parsePqProof(signature, publicKey)).toBeNull();
  });
});
