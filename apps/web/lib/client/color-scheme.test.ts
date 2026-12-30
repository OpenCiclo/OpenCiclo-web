// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { THEME_COLOR_DARK, THEME_COLOR_LIGHT, parseColorScheme, resolvedDark } from "./color-scheme";

const WEB = fileURLToPath(new URL("../..", import.meta.url));

describe("color scheme", () => {
  it("defaults to the system and accepts light or dark", () => {
    expect(parseColorScheme(null)).toBe("system");
    expect(parseColorScheme("nope")).toBe("system");
    expect(parseColorScheme("light")).toBe("light");
    expect(parseColorScheme("dark")).toBe("dark");
  });

  it("follows the system only when that mode is selected", () => {
    expect(resolvedDark("system", true)).toBe(true);
    expect(resolvedDark("system", false)).toBe(false);
    expect(resolvedDark("dark", false)).toBe(true);
    expect(resolvedDark("light", true)).toBe(false);
  });

  it("gives the phone's bars and the installed web app the color of the page", () => {
    const plugin = readFileSync(
      join(WEB, "../mobile/android/app/src/main/java/com/openciclo/app/DeviceVaultPlugin.java"),
      "utf8",
    );
    expect(plugin).toContain(`PAGE_LIGHT = "${THEME_COLOR_LIGHT}"`);
    expect(plugin).toContain(`PAGE_DARK = "${THEME_COLOR_DARK}"`);
    const manifest = JSON.parse(readFileSync(join(WEB, "public/manifest.json"), "utf8")) as { background_color: string };
    expect(manifest.background_color).toBe(THEME_COLOR_LIGHT);
  });
});
