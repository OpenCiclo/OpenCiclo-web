// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { getTableConfig } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import * as schema from "@/lib/db/schema";
import { inRolledBackTransaction, testDatabaseUrl } from "@/lib/db/test-db";
import { countMailFailure, mailFailuresSince } from "@/lib/server/mail-failures";

describe("mail_failure_days", () => {
  it("holds a day and a total, nothing about whom the email was for", () => {
    expect(getTableConfig(schema.mailFailureDays).columns.map((column) => column.name)).toEqual(["day", "failures"]);
  });
});

describe.skipIf(!testDatabaseUrl)("mail failure totals", () => {
  it("adds up one total per UTC day and reads them from a day on", async () => {
    await inRolledBackTransaction(async (db) => {
      await db.delete(schema.mailFailureDays);
      await countMailFailure(db, new Date("2030-06-14T23:59:59Z"));
      await countMailFailure(db, new Date("2030-06-15T00:00:00Z"));
      await countMailFailure(db, new Date("2030-06-15T18:00:00Z"));

      const all = await mailFailuresSince(db, "2030-06-01");
      expect(all.sort((a, b) => a.day.localeCompare(b.day))).toEqual([
        { day: "2030-06-14", count: 1 },
        { day: "2030-06-15", count: 2 },
      ]);
      expect(await mailFailuresSince(db, "2030-06-15")).toEqual([{ day: "2030-06-15", count: 2 }]);
    });
  });

  it("refuses a total that is not positive", async () => {
    await inRolledBackTransaction(async (db) => {
      await expect(
        db.execute(sql`INSERT INTO mail_failure_days (day, failures) VALUES ('2030-06-15', 0)`),
      ).rejects.toThrow();
    });
  });
});
