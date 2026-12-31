// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * One slow clock for the pictures that breathe on the entry screens. Everything
 * moves in the same frame, about 30 times a second: half the work of a CSS
 * animation, which redraws the whole screen at the display's own rate (60 or 120),
 * and nobody can tell on a movement this slow. The browser stops the frames while
 * the page is hidden.
 */
const FRAME_MS = 32;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Gets the time in seconds, or null to draw the picture at rest (reduced motion). */
export type CalmDraw = (seconds: number | null) => void;

const pictures = new Map<CalmDraw, number>();
let frame = 0;
let last = -Infinity;
let count = 0;

function tick(now: number): void {
  frame = requestAnimationFrame(tick);
  if (now - last < FRAME_MS) return;
  last = now;
  count += 1;
  for (const [draw, every] of pictures) if (count % every === 0) draw(now / 1000);
}

function restart(): void {
  cancelAnimationFrame(frame);
  if (window.matchMedia(REDUCED_MOTION).matches) for (const draw of pictures.keys()) draw(null);
  else frame = requestAnimationFrame(tick);
}

/**
 * Draws now and on every calm frame, or one in `every`, until the returned function
 * is called.
 */
export function onCalmFrame(draw: CalmDraw, every = 1): () => void {
  pictures.set(draw, every);
  draw(calmNow());
  if (pictures.size === 1) {
    window.matchMedia(REDUCED_MOTION).addEventListener("change", restart);
    if (calmNow() !== null) restart();
  }
  return () => {
    if (!pictures.delete(draw) || pictures.size) return;
    cancelAnimationFrame(frame);
    window.matchMedia(REDUCED_MOTION).removeEventListener("change", restart);
  };
}

/** The clock's time now, for a picture that must be drawn again between frames (a new size, a new theme). */
export function calmNow(): number | null {
  return window.matchMedia(REDUCED_MOTION).matches ? null : performance.now() / 1000;
}
