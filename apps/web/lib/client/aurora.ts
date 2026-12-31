// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

// The light behind the entry screens (first screen, sign-up, sign-in, lock): four
// soft lights, one per phase of the cycle, that drift while the logo's glow breathes.
// Only the picture is here; components/entry/aurora.tsx puts it on the page.

/** The page colour under the lights. Same values as --entry-background in globals.css. */
export const AURORA_BASE = { light: "#fdf1ee", dark: "#15121c" } as const;

export type AuroraTheme = keyof typeof AURORA_BASE;

/** Menstrual, follicular, ovulation, luteal. */
const PHASES: Record<AuroraTheme, readonly string[]> = {
  light: ["#f08aa0", "#fbb878", "#7fcfd6", "#cf97d6"],
  dark: ["#b04a66", "#a8693f", "#2f8590", "#85539b"],
};
const STRENGTH: Record<AuroraTheme, number> = { light: 0.6, dark: 0.48 };

/** How a light fades from its middle (0) to its edge (1): no blur filter needed. */
const FALL_OFF = [
  [0, 1],
  [0.22, 0.86],
  [0.46, 0.55],
  [0.72, 0.2],
  [1, 0],
] as const;

// Where each light rests (shares of the screen), its diameter (shares of `reach`),
// its phase, how long one sway takes (seconds) and the two ends of that sway.
const EAST = { from: [-0.04, -0.03, 0.94], to: [0.05, 0.04, 1.1] } as const;
const WEST = { from: [0.04, 0.04, 1.08], to: [-0.05, -0.04, 0.94] } as const;
const LIGHTS = [
  { x: 0.08, y: 0.1, size: 1.25, phase: 0, period: 10, sway: EAST },
  { x: 0.98, y: 0.2, size: 1.15, phase: 1, period: 15, sway: WEST },
  { x: 0.02, y: 0.62, size: 1.15, phase: 3, period: 20, sway: EAST },
  { x: 0.98, y: 0.78, size: 1.3, phase: 2, period: 10, sway: WEST },
  { x: 0.45, y: 1.02, size: 1, phase: 0, period: 15, sway: EAST },
] as const;

/** 0 → 1 → 0 over `period`, reaching 1 at `turn` of it, gentle at both ends. */
function tide(seconds: number, period: number, turn: number): number {
  const at = (((seconds / period) % 1) + 1) % 1;
  const way = at < turn ? at / turn : (1 - at) / (1 - turn);
  return (1 - Math.cos(Math.PI * way)) / 2;
}

/** The size of the glow behind the logo: in for 4.2 s, out for 5.8 s. `null` is at rest. */
export function breath(seconds: number | null): number {
  return seconds === null ? 1 : 0.9 + 0.22 * tide(seconds, 10, 0.42);
}

/** Where the lights are at `seconds` on a screen of this size, in its own units. `null` is at rest. */
export function auroraLights(width: number, height: number, seconds: number | null) {
  const reach = Math.max(width, height * 0.9);
  return LIGHTS.map(({ x, y, size, phase, period, sway }, index) => {
    const diameter = reach * size;
    const way = seconds === null ? 0 : tide(seconds + index * 3, period, 0.45);
    const [dx, dy, scale] =
      seconds === null ? [0, 0, 1] : sway.from.map((from, axis) => from + (sway.to[axis] - from) * way);
    return { x: width * x + diameter * dx, y: height * y + diameter * dy, radius: (diameter / 2) * scale, phase };
  });
}

/**
 * Pixels to paint for a screen of this size. The lights have no detail, so a tiny
 * picture stretched over the screen looks the same as a full one and costs next to
 * nothing to draw: one pixel for every 8, and never more than 20,000 in all.
 */
export function auroraPixels(width: number, height: number): { width: number; height: number } {
  const cell = Math.max(8, Math.sqrt((width * height) / 20_000));
  return { width: Math.max(1, Math.round(width / cell)), height: Math.max(1, Math.round(height / cell)) };
}

function rgb(hex: string): [number, number, number] {
  const value = parseInt(hex.slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

/** FALL_OFF at 512 distances from the middle. */
const FADE = Float32Array.from({ length: 513 }, (_, index) => {
  const at = index / 512;
  const next = Math.max(1, FALL_OFF.findIndex(([stop]) => stop >= at));
  const [[from, a], [to, b]] = [FALL_OFF[next - 1], FALL_OFF[next]];
  return a + ((b - a) * (at - from)) / (to - from);
});

/**
 * A painter for pictures of `pixels`, stretched later over a screen of `width` by
 * `height`. It mixes the light itself instead of using canvas gradients: browsers
 * dither those, and the dither shows as a grid once the picture is stretched.
 *
 * `melt` is how many units of the top and bottom edges fade into the page colour,
 * where the phone draws bars of that one colour next to the picture (Android).
 */
export function auroraPainter(width: number, height: number, pixels: { width: number; height: number }, melt = 0) {
  const mix = new Float32Array(pixels.width * pixels.height * 3);
  const sx = pixels.width / width;
  const sy = pixels.height / height;

  /** Writes the picture at `seconds` (`null`: at rest) into RGBA `data`. */
  return (data: Uint8ClampedArray, theme: AuroraTheme, seconds: number | null): void => {
    const base = rgb(AURORA_BASE[theme]);
    for (let at = 0; at < mix.length; at += 3) mix.set(base, at);
    for (const light of auroraLights(width, height, seconds)) {
      const [r, g, b] = rgb(PHASES[theme][light.phase]);
      const left = Math.max(0, Math.floor((light.x - light.radius) * sx));
      const right = Math.min(pixels.width, Math.ceil((light.x + light.radius) * sx));
      for (let row = 0; row < pixels.height; row += 1) {
        const dy = ((row + 0.5) / sy - light.y) / light.radius;
        if (dy * dy >= 1) continue;
        for (let column = left; column < right; column += 1) {
          const dx = ((column + 0.5) / sx - light.x) / light.radius;
          const far = Math.sqrt(dx * dx + dy * dy);
          if (far >= 1) continue;
          const alpha = STRENGTH[theme] * FADE[Math.round(far * 512)];
          const at = (row * pixels.width + column) * 3;
          mix[at] += (r - mix[at]) * alpha;
          mix[at + 1] += (g - mix[at + 1]) * alpha;
          mix[at + 2] += (b - mix[at + 2]) * alpha;
        }
      }
    }
    for (let row = 0; row < pixels.height; row += 1) {
      const y = (row + 0.5) / sy;
      const light = melt ? Math.min(1, y / melt, (height - y) / melt) : 1;
      for (let column = 0; column < pixels.width; column += 1) {
        const at = row * pixels.width + column;
        for (let channel = 0; channel < 3; channel += 1) {
          data[at * 4 + channel] = base[channel] + (mix[at * 3 + channel] - base[channel]) * light;
        }
        data[at * 4 + 3] = 255;
      }
    }
  };
}
