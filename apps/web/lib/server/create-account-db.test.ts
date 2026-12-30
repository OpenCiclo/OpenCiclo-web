// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { createWallet } from "@/lib/crypto/wallet";
import { accounts } from "@/lib/db/schema";
import { inRolledBackTransaction, testDatabaseUrl, type TestDb } from "@/lib/db/test-db";

import { createAccountIfMissing, enrollPqKey, findAccount } from "./create-account";

const KEY = "ab".repeat(32);
const OTHER = "cd".repeat(32);

async function newAccount(db: TestDb, pqPubkeyHash: string | null) {
  const wallet = createWallet();
  const created = await createAccountIfMissing(db, {
    pubkeyHash: wallet.pubkeyHash,
    pubkey: wallet.publicKeyHex,
    pqPubkeyHash,
    ciphertext: "ct",
    nonce: "n",
    schemaVersion: 9,
  });
  expect(created).toBe(true);
  return wallet.pubkeyHash;
}

describe.skipIf(!testDatabaseUrl)("the post-quantum key of an account, against Postgres", () => {
  it("is stored once, only for that account, and touches nothing else", async () => {
    await inRolledBackTransaction(async (db) => {
      // An account from before the column: no key.
      const mine = await newAccount(db, null);
      const theirs = await newAccount(db, null);
      expect(await findAccount(db, mine)).toEqual({ pqPubkeyHash: null });
      const [before] = await db.select().from(accounts).where(eq(accounts.pubkeyHash, mine));

      await enrollPqKey(db, mine, KEY);
      expect(await findAccount(db, mine)).toEqual({ pqPubkeyHash: KEY });
      expect(await findAccount(db, theirs)).toEqual({ pqPubkeyHash: null });
      const [after] = await db.select().from(accounts).where(eq(accounts.pubkeyHash, mine));
      expect(after).toEqual({ ...before, pqPubkeyHash: KEY });

      // A second key never replaces the first.
      await enrollPqKey(db, mine, OTHER);
      expect(await findAccount(db, mine)).toEqual({ pqPubkeyHash: KEY });
    });
  });

  it("comes with a new account, and an unknown account is null", async () => {
    await inRolledBackTransaction(async (db) => {
      expect(await findAccount(db, await newAccount(db, KEY))).toEqual({ pqPubkeyHash: KEY });
      expect(await findAccount(db, "00".repeat(32))).toBeNull();
    });
  });
});
