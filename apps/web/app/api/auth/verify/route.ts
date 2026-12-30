// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { after } from "next/server";

import { NO_ACCOUNT_CODE, UPGRADE_REQUIRED_CODE } from "@/lib/auth-codes";
import { parsePqProof, pqKeyHash, verifyPqChallenge, type PqProof } from "@/lib/crypto/pq-sign";
import { verifyChallenge } from "@/lib/crypto/wallet";
import { getDb } from "@/lib/db";
import { consumeChallenge } from "@/lib/server/auth-challenges";
import { createAccountIfMissing, enrollPqKey, findAccount } from "@/lib/server/create-account";
import { jsonError } from "@/lib/server/env";
import { apiRoute, readJson } from "@/lib/server/http";
import { pqSignInVerdict } from "@/lib/server/pq-sign-in";
import { sourceKey, takeRateLimit, takeRateLimits, tooManyRequests, watchRateLimit } from "@/lib/server/rate-limit";
import {
  isValidSchemaVersion,
  MAX_INITIAL_VAULT_CIPHERTEXT_LENGTH,
  MAX_VAULT_NONCE_LENGTH,
  PQ_PROOF_BYTES,
  VAULT_BODY_OVERHEAD_BYTES,
} from "@/lib/server/vault-limits";
import { setSessionCookie } from "@/lib/server/session";
import { recordAccountOpen } from "@/lib/server/account-activity";
import { rejectOutdatedClient } from "@/lib/server/client-version";

function hexField(value: unknown): string {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// MIN_ANDROID_VERSION_CODE never refuses a plain sign-in: it writes no diary
// data, and its session is what lets an outdated build still delete the account.
// Only creating an account refuses an outdated build (below). The one other 426
// is for a build that knows only Ed25519, on an account with a post-quantum key,
// from CLASSICAL_SIGN_IN_ENDS on: letting it in would undo that key.
export const POST = apiRoute(async (request: Request) => {
  const parsed = await readJson(
    request,
    MAX_INITIAL_VAULT_CIPHERTEXT_LENGTH + VAULT_BODY_OVERHEAD_BYTES + PQ_PROOF_BYTES,
  );
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;
  const pubkeyHash = hexField(body.pubkeyHash);
  const pubkey = hexField(body.pubkey);
  const nonce = typeof body.nonce === "string" ? body.nonce.trim() : "";
  const signature = hexField(body.signature);
  if (
    !/^[0-9a-f]{64}$/.test(pubkeyHash) ||
    !/^[0-9a-f]{64}$/.test(pubkey) ||
    // Challenge nonces are 64 hex characters; the cap keeps hashing cheap.
    nonce.length === 0 ||
    nonce.length > 128 ||
    // An Ed25519 signature is 64 bytes.
    !/^[0-9a-f]{128}$/.test(signature)
  ) {
    return jsonError("Invalid authentication payload", 400);
  }
  // The post-quantum half (ML-DSA-65). Builds from before it send neither field.
  let pqProof: PqProof | null = null;
  if (body.pqPubkey !== undefined || body.pqSignature !== undefined) {
    pqProof = parsePqProof(body.pqPubkey, body.pqSignature);
    if (!pqProof) return jsonError("Invalid authentication payload", 400);
  }

  const initialCiphertext = body.ciphertext ?? "";
  const initialNonce = body.nonceVault ?? "";
  const schemaVersion = body.schemaVersion ?? 1;
  if (
    typeof initialCiphertext !== "string" ||
    typeof initialNonce !== "string" ||
    initialNonce.length > MAX_VAULT_NONCE_LENGTH ||
    !isValidSchemaVersion(schemaVersion)
  ) {
    return jsonError("Invalid authentication payload", 400);
  }
  if (initialCiphertext.length > MAX_INITIAL_VAULT_CIPHERTEXT_LENGTH) {
    return jsonError("Vault too large", 413);
  }

  // Before any signature check: up to three verifications per request (two
  // Ed25519, one ML-DSA) are the costliest thing an unauthenticated caller can ask for.
  const db = getDb();
  if (!(await takeRateLimit(db, "auth-verify", sourceKey(request)))) {
    return tooManyRequests();
  }
  if (!verifyChallenge(pubkey, pubkeyHash, nonce, signature)) {
    return jsonError("Signature rejected", 401);
  }
  if (pqProof && !verifyPqChallenge(pqProof, pubkeyHash, nonce)) {
    return jsonError("Signature rejected", 401);
  }
  if (!(await consumeChallenge(db, pubkeyHash, nonce))) {
    return jsonError("Challenge expired", 401);
  }

  const pqHash = pqProof ? pqKeyHash(pqProof) : null;
  let created = false;
  const account = await findAccount(db, pubkeyHash);
  if (account) {
    const verdict = pqSignInVerdict(account.pqPubkeyHash, pqHash);
    if (verdict === "refused") return jsonError("Signature rejected", 401);
    if (verdict === "outdated") {
      return Response.json(
        { error: "This version of Ciclo is too old. Update it to continue.", code: UPGRADE_REQUIRED_CODE },
        { status: 426 },
      );
    }
    if (verdict === "enroll" && pqHash) await enrollPqKey(db, pubkeyHash, pqHash);
  } else {
    // Only a sign-up brings a first diary (create account, move an Android
    // diary to the host). Without one, this is someone signing in with a
    // phrase that has no account, often a typo: never hand them a new empty
    // diary that looks like theirs.
    if (initialCiphertext === "") {
      return Response.json({ error: "No account for this key", code: NO_ACCOUNT_CODE }, { status: 404 });
    }
    // A build the host no longer serves could not use the new account anyway.
    const outdated = rejectOutdatedClient(request);
    if (outdated) return outdated;
    // Only new accounts count: signing in again is never limited here.
    const source = sourceKey(request);
    const allowed = await takeRateLimits(db, [
      { bucket: "account-create", keyHash: source },
      { bucket: "account-create-burst", keyHash: source },
    ]);
    if (!allowed) {
      return tooManyRequests();
    }
    created = await createAccountIfMissing(db, {
      pubkeyHash,
      pubkey,
      pqPubkeyHash: pqHash,
      ciphertext: initialCiphertext,
      nonce: initialNonce,
      schemaVersion,
    });
    after(() => watchRateLimit(db, "account-create-global"));
  }
  await setSessionCookie(pubkeyHash, body.persist !== false);
  after(() => recordAccountOpen(db, pubkeyHash));
  return Response.json({ ok: true, created });
});
