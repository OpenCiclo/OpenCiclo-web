// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import { bytesToHex, hexToBytes } from "@/lib/crypto/bytes";

import { inviteCode, inviteLink, parseInvite } from "./invite";

const SECRET = hexToBytes("a5".repeat(32));
const FINGERPRINT = "AbCdEfGhIjKlMnOpQrStUv";
const HYBRID = "AbCdEfGhIjKlMnOpQrStUvWxYz0123456789-_AbCdE";

describe("invites", () => {
  it("put the secret and the key fingerprint in the link's fragment, never in its path or query", () => {
    const link = inviteLink("https://www.openciclo.com/", SECRET, FINGERPRINT);
    const url = new URL(link);
    expect(url.pathname).toBe("/friends/join");
    expect(url.search).toBe("");
    expect(url.hash).toBe(`#${inviteCode(SECRET, FINGERPRINT)}`);
  });

  it("read a pasted link or a bare code, even split by spaces or line breaks", () => {
    const code = inviteCode(SECRET, FINGERPRINT);
    for (const text of [
      code,
      ` ${code}\n`,
      inviteLink("https://example.test", SECRET, FINGERPRINT),
      `${code.slice(0, 20)}\n${code.slice(20)}`,
    ]) {
      const parsed = parseInvite(text);
      expect(bytesToHex(parsed!.secret)).toBe("a5".repeat(32));
      expect(parsed!.fingerprint).toBe(FINGERPRINT);
    }
  });

  it("say in the prefix whether the invite has an ML-KEM key, and never mix the two", () => {
    expect(inviteCode(SECRET, FINGERPRINT)).toMatch(/^v1\./);
    const code = inviteCode(SECRET, HYBRID);
    expect(code).toMatch(/^v2\./);
    expect(parseInvite(inviteLink("https://example.test", SECRET, HYBRID))).toEqual({ secret: SECRET, fingerprint: HYBRID });
    // A v2 code cut down to a v1 fingerprint, or the other way round, is no code.
    expect(parseInvite(code.replace(HYBRID, FINGERPRINT))).toBeNull();
    expect(parseInvite(code.replace("v2.", "v1."))).toBeNull();
    expect(parseInvite(inviteCode(SECRET, FINGERPRINT).replace("v1.", "v2."))).toBeNull();
  });

  it("refuse anything else, including a code without the fingerprint", () => {
    const secretOnly = inviteCode(SECRET, FINGERPRINT).split(".").slice(0, 2).join(".");
    for (const text of ["", "hello", "v2.abc", "v1.short", secretOnly, `${secretOnly}.short`, `${inviteCode(SECRET, FINGERPRINT)}.extra`]) {
      expect(parseInvite(text)).toBeNull();
    }
  });
});
