// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// The store texts live in docs/ and are pasted into the consoles by hand. Each
// block says how long it is: the count must be right and within the store's limit.

const LISTINGS: Record<string, Record<string, number>> = {
  "docs/play/listing.md": { "App name": 30, "Short description": 80, "Full description": 4000 },
  "docs/app-store/listing.md": { Name: 30, Subtitle: 30, "Promotional text": 170, Keywords: 100, Description: 4000 },
};

describe.each(Object.entries(LISTINGS))("%s", (path, limits) => {
  const text = readFileSync(fileURLToPath(new URL(`../../../${path}`, import.meta.url)), "utf8").replaceAll("\r\n", "\n");
  const blocks = [...text.matchAll(/^([A-Z][A-Za-z ]+) \((\d+)\):\n\n```text\n([\s\S]*?)\n```/gm)];

  it("has every field in both languages, each with its real length and within the limit", () => {
    expect(blocks.map((block) => block[1])).toEqual([...Object.keys(limits), ...Object.keys(limits)]);
    for (const [, field, count, body] of blocks) {
      expect(body.length, field).toBe(Number(count));
      expect(body.length, field).toBeLessThanOrEqual(limits[field]);
    }
  });

  it("keeps the disclaimer in both languages", () => {
    const full = blocks.map((block) => block[3]).join("\n");
    expect(full).toContain("is not a medical device");
    expect(full).toContain("no es un dispositivo médico");
    expect(full).toContain("not a contraceptive method");
    expect(full).toContain("No es un método anticonceptivo");
  });
});
