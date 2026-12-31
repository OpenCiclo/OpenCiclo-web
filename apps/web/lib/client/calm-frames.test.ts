// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { onCalmFrame } from "@/lib/client/calm-frames";

let frames = new Map<number, (now: number) => void>();
let reduced = false;
let changed: (() => void) | null = null;
let id = 0;

/** Plays `ms` of a screen that draws `hertz` times a second. */
function play(ms: number, hertz: number, from = 0): void {
  for (let now = from; now < from + ms; now += 1000 / hertz) {
    const due = [...frames.values()];
    frames = new Map();
    for (const frame of due) frame(now);
  }
}

beforeEach(() => {
  frames = new Map();
  reduced = false;
  changed = null;
  vi.stubGlobal("requestAnimationFrame", (frame: (now: number) => void) => {
    id += 1;
    frames.set(id, frame);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (old: number) => frames.delete(old));
  vi.stubGlobal("window", {
    matchMedia: () => ({
      get matches() {
        return reduced;
      },
      addEventListener: (_: string, listener: () => void) => (changed = listener),
      removeEventListener: () => (changed = null),
    }),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("onCalmFrame", () => {
  it("draws about 30 times a second on any display, or one in `every`", () => {
    [60, 90, 120].forEach((hertz, index) => {
      const sea = vi.fn();
      const light = vi.fn();
      const stops = [onCalmFrame(sea), onCalmFrame(light, 3)];
      play(1000, hertz, 10_000 * (index + 1));
      expect(sea.mock.calls.length, `${hertz} Hz`).toBeGreaterThan(27);
      expect(sea.mock.calls.length, `${hertz} Hz`).toBeLessThan(33);
      expect(light.mock.calls.length, `${hertz} Hz`).toBeLessThan(13);
      stops.forEach((stop) => stop());
    });
  });

  it("asks for no more frames once nothing is drawn", () => {
    const stop = onCalmFrame(vi.fn());
    expect(frames.size).toBe(1);
    stop();
    expect(frames.size).toBe(0);
    expect(changed).toBeNull();
  });

  it("draws once, at rest, for people who ask for less motion, and follows the setting", () => {
    reduced = true;
    const draw = vi.fn();
    const stop = onCalmFrame(draw);
    expect(draw.mock.calls).toEqual([[null]]);
    expect(frames.size).toBe(0);
    reduced = false;
    changed?.();
    expect(frames.size).toBe(1);
    reduced = true;
    changed?.();
    expect(frames.size).toBe(0);
    expect(draw).toHaveBeenLastCalledWith(null);
    stop();
  });
});
