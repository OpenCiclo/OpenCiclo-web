// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

// Sheets are drawn in <body>, outside the screen that opened them, so one left
// open when the app locks would stay in sight with what it says of the diary.

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return entry.name.endsWith(".tsx") ? [path] : [];
  });
}

function layers(path: string): number[] {
  return [...readFileSync(path, "utf8").matchAll(/\bfixed inset-0\b[^"]*?\bz-(?:\[(\d+)\]|(\d+))/g)].map((match) =>
    Number(match[1] ?? match[2]),
  );
}

describe("the app lock covers everything", () => {
  const gate = join("components", "device-lock-gate.tsx");
  // The opening animation shows the logo and nothing of the diary.
  const splash = join("components", "boot-splash.tsx");

  it("is drawn above every other full-screen layer", () => {
    const lock = layers(gate);
    expect(lock.length).toBeGreaterThan(0);
    const others = [...sources("components"), ...sources("app")].filter((path) => path !== gate && path !== splash).flatMap(layers);
    expect(others.length).toBeGreaterThan(5);
    expect(Math.min(...lock)).toBeGreaterThan(Math.max(...others));
  });

  it("the pregnancy sheets, kept in the root layout, only exist with a diary open", () => {
    const flows = readFileSync(join("components", "pregnancy", "pregnancy-flows.tsx"), "utf8");
    expect(flows).toMatch(/\{wallet \? \(\s*<>\s*<PregnancyStartSheet/);
    expect(flows).toContain("if (!wallet && sheet !== null) setSheet(null);");
  });
});
