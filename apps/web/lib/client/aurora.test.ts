// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { AURORA_BASE, auroraLights, auroraPainter, auroraPixels, breath } from "@/lib/client/aurora";

const WEB = fileURLToPath(new URL("../..", import.meta.url));

function painted(theme: "light" | "dark", seconds: number | null, melt = 0) {
  const pixels = auroraPixels(390, 844);
  const data = new Uint8ClampedArray(pixels.width * pixels.height * 4);
  auroraPainter(390, 844, pixels, melt)(data, theme, seconds);
  return { data, pixels, at: (x: number, y: number) => [...data.slice((y * pixels.width + x) * 4, (y * pixels.width + x) * 4 + 4)] };
}

describe("the light behind the entry screens", () => {
  it("is the page colour of globals.css, so what surrounds it matches", () => {
    const css = readFileSync(join(WEB, "app/globals.css"), "utf8");
    expect([...css.matchAll(/--entry-background: (#\w{6});/g)].map((match) => match[1])).toEqual([
      AURORA_BASE.light,
      AURORA_BASE.dark,
    ]);
  });

  it("stays a tiny picture on any screen", () => {
    expect(auroraPixels(390, 844)).toEqual({ width: 49, height: 106 });
    for (const [width, height] of [
      [320, 568],
      [1280, 800],
      [3840, 2160],
    ]) {
      const pixels = auroraPixels(width, height);
      expect(pixels.width * pixels.height).toBeLessThan(21_000);
      expect(pixels.width / pixels.height).toBeCloseTo(width / height, 1);
    }
  });

  it("drifts a little around where it rests, and comes back", () => {
    const rest = auroraLights(390, 844, null);
    for (let seconds = 0; seconds < 60; seconds += 0.5) {
      auroraLights(390, 844, seconds).forEach((light, index) => {
        const { x, y, radius } = rest[index];
        expect(Math.hypot(light.x - x, light.y - y) / (radius * 2)).toBeLessThan(0.07);
        expect(light.radius / radius).toBeGreaterThan(0.93);
        expect(light.radius / radius).toBeLessThan(1.11);
      });
    }
    auroraLights(390, 844, 60).forEach((light, index) => expect(light.x).toBeCloseTo(auroraLights(390, 844, 0)[index].x));
  });

  it("breathes in for 4.2 seconds and out for 5.8", () => {
    expect(breath(null)).toBe(1);
    expect(breath(0)).toBeCloseTo(0.9);
    expect(breath(4.2)).toBeCloseTo(1.12);
    expect(breath(10)).toBeCloseTo(0.9);
  });

  it("changes no colour by a whole step from one drawing to the next (ten a second)", () => {
    for (const theme of ["light", "dark"] as const) {
      for (const seconds of [2, 7.3]) {
        const now = painted(theme, seconds).data;
        const next = painted(theme, seconds + 0.1).data;
        expect(Math.max(...now.map((value, index) => Math.abs(value - next[index])))).toBeLessThanOrEqual(1);
      }
    }
  });

  it("fills the picture, and melts into the page colour at the edges when asked", () => {
    const plain = painted("light", null);
    expect(plain.data.filter((_, index) => index % 4 === 3).every((alpha) => alpha === 255)).toBe(true);
    const base = [0xfd, 0xf1, 0xee, 255];
    const far = (color: number[]) => Math.max(...color.map((value, index) => Math.abs(value - base[index])));
    expect(far(plain.at(4, 0))).toBeGreaterThan(20);
    const melted = painted("light", null, 56);
    for (const y of [0, melted.pixels.height - 1]) expect(far(melted.at(4, y))).toBeLessThan(8);
    expect(melted.at(24, 50)).toEqual(plain.at(24, 50));
  });
});
