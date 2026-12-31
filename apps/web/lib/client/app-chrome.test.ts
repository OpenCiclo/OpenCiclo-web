// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import { hidesAppChrome, isEntryScreen } from "@/lib/client/app-chrome";

describe("hidesAppChrome", () => {
  it("hides the tab bar and the desktop header on pages with chrome of their own", () => {
    for (const path of ["/", "/contact", "/help", "/help/hosting", "/console", "/console/learn", "/dev-seasons"]) {
      expect(hidesAppChrome(path)).toBe(true);
    }
  });

  it("shows them on the app's pages", () => {
    for (const path of ["/app", "/patterns", "/learn", "/learn/cycle-basics", "/settings", "/diary", "/privacy"]) {
      expect(hidesAppChrome(path)).toBe(false);
    }
  });
});

describe("isEntryScreen", () => {
  it("is the first screen, sign-up and sign-in, and not the calendar", () => {
    expect(isEntryScreen("/app", false)).toBe(true);
    expect(isEntryScreen("/app", true)).toBe(false);
    for (const path of ["/onboarding", "/unlock"]) expect(isEntryScreen(path, false)).toBe(true);
    for (const path of ["/settings", "/learn", "/privacy", "/friends"]) expect(isEntryScreen(path, false)).toBe(false);
  });
});
