// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

// The invite a person sends a friend: a code `v2.<S>.<F>` (S: 32 random bytes;
// F: the fingerprint of the invite's two public keys, lib/friends/crypto.ts
// hybridFingerprint; both URL-safe base64) and a link that carries it in the
// fragment, which browsers never send to a server. Either can be pasted in the
// app. The joiner accepts only an invite box whose public keys match F.
//
// `v1.<S>.<F>` is an invite with no ML-KEM key (F: keyFingerprint, shorter). A
// build from before ML-KEM still makes them, so they are still read; it does not
// know `v2` and says the code cannot be read.

import { fromBase64Url, isHybridFingerprint, SECRET_BYTES, toBase64Url } from "@/lib/friends/crypto";

const CLASSICAL_PREFIX = "v1.";
const HYBRID_PREFIX = "v2.";
const CLASSICAL_FINGERPRINT = /^[A-Za-z0-9_-]{22}$/;

/** The join page; the code goes after `#`. */
export const JOIN_PATH = "/friends/join";

export type ParsedInvite = { secret: Uint8Array; fingerprint: string };

export function inviteCode(secret: Uint8Array, fingerprint: string): string {
  const prefix = isHybridFingerprint(fingerprint) ? HYBRID_PREFIX : CLASSICAL_PREFIX;
  return `${prefix}${toBase64Url(secret)}.${fingerprint}`;
}

export function inviteLink(origin: string, secret: Uint8Array, fingerprint: string): string {
  return `${origin.replace(/\/+$/, "")}${JOIN_PATH}#${inviteCode(secret, fingerprint)}`;
}

/**
 * The secret and key fingerprint in a pasted code or link, or null when the
 * text holds none. Spaces and line breaks (a code split by a chat app) are ignored.
 */
export function parseInvite(text: string): ParsedInvite | null {
  const compact = text.replace(/\s+/g, "");
  const hash = compact.lastIndexOf("#");
  const code = hash >= 0 ? compact.slice(hash + 1) : compact;
  const hybrid = code.startsWith(HYBRID_PREFIX);
  if (!hybrid && !code.startsWith(CLASSICAL_PREFIX)) return null;
  // Both prefixes have the same length.
  const [secretText, fingerprint, ...rest] = code.slice(HYBRID_PREFIX.length).split(".");
  if (rest.length > 0 || !fingerprint) return null;
  if (!(hybrid ? isHybridFingerprint(fingerprint) : CLASSICAL_FINGERPRINT.test(fingerprint))) return null;
  const secret = fromBase64Url(secretText);
  if (!secret || secret.length !== SECRET_BYTES) return null;
  return { secret, fingerprint };
}
