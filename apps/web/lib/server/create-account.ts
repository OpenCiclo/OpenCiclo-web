// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { and, eq, isNull } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import type * as schema from "@/lib/db/schema";
import { accounts } from "@/lib/db/schema";

type Db = PostgresJsDatabase<typeof schema>;

/** The account for a key, with the hash of its post-quantum key (null until it has one), or null. */
export async function findAccount(db: Db, pubkeyHash: string): Promise<{ pqPubkeyHash: string | null } | null> {
  const rows = await db
    .select({ pqPubkeyHash: accounts.pqPubkeyHash })
    .from(accounts)
    .where(eq(accounts.pubkeyHash, pubkeyHash))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Stores the account's post-quantum key, once: a key already there is never
 * replaced. Two devices signing in at once send the same key (it comes from the
 * phrase), so whichever is second changes nothing.
 */
export async function enrollPqKey(db: Db, pubkeyHash: string, pqPubkeyHash: string): Promise<void> {
  await db
    .update(accounts)
    .set({ pqPubkeyHash })
    .where(and(eq(accounts.pubkeyHash, pubkeyHash), isNull(accounts.pqPubkeyHash)));
}

/**
 * Creates the account on first sign-in, in one statement. Two sign-ins for a
 * new key at once (two tabs, or StrictMode's double effect) used to both see
 * "no account" and then both insert; the second hit the unique constraint
 * and returned 500. ON CONFLICT DO NOTHING makes the loser a no-op.
 * Returns true only for the request that actually created the row.
 */
export async function createAccountIfMissing(
  db: Db,
  values: {
    pubkeyHash: string;
    pubkey: string;
    pqPubkeyHash: string | null;
    ciphertext: string;
    nonce: string;
    schemaVersion: number;
  },
): Promise<boolean> {
  const inserted = await db
    .insert(accounts)
    .values(values)
    .onConflictDoNothing({ target: accounts.pubkeyHash })
    .returning({ id: accounts.id });
  return inserted.length > 0;
}
