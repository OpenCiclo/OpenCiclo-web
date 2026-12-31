// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { gte, sql } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import type * as schema from "@/lib/db/schema";
import { mailFailureDays } from "@/lib/db/schema";

// Code emails that could not be sent, one total per UTC day (0012), so the
// console shows them after the host's logs are gone. Never store who the email
// was for, not even as a hash. A bounce after the provider took the email is
// not counted: the app never hears of it.

type Db = PostgresJsDatabase<typeof schema>;

/** Adds one to today's total. Throws while 0012 is missing: the caller logs it. */
export async function countMailFailure(db: Db, now = new Date()): Promise<void> {
  await db
    .insert(mailFailureDays)
    .values({ day: now.toISOString().slice(0, 10), failures: 1 })
    .onConflictDoUpdate({
      target: mailFailureDays.day,
      set: { failures: sql`${mailFailureDays.failures} + 1` },
    });
}

/** Totals from `sinceDay` (YYYY-MM-DD, UTC) on; days with no failure have no row. */
export async function mailFailuresSince(db: Db, sinceDay: string): Promise<{ day: string; count: number }[]> {
  return db
    .select({ day: mailFailureDays.day, count: mailFailureDays.failures })
    .from(mailFailureDays)
    .where(gte(mailFailureDays.day, sinceDay));
}
