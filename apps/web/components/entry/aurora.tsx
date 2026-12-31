// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useEffect, useRef } from "react";

import { IS_ANDROID_APP } from "@/lib/app-target";
import { auroraPainter, auroraPixels } from "@/lib/client/aurora";
import { calmNow, onCalmFrame } from "@/lib/client/calm-frames";

/** Ten pictures a second: from one to the next no colour changes by a whole step. */
const EVERY = 3;
/** Android draws its bars in the page colour, above and below this picture: its edges melt into them. */
const MELT_PX = IS_ANDROID_APP ? 56 : 0;

/**
 * The drifting light behind an entry screen: one tiny canvas stretched over the
 * whole window, behind everything. `still` stops it (something covers it).
 */
export function Aurora({ still = false }: { still?: boolean }) {
  const screenRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const screen = screenRef.current;
    const canvas = canvasRef.current;
    // No canvas: the plain page colour is there instead.
    const context = canvas?.getContext("2d", { alpha: false });
    if (!screen || !canvas || !context) return;
    const root = document.documentElement;
    let width = 0;
    let height = 0;
    let picture: { image: ImageData; paint: ReturnType<typeof auroraPainter> } | null = null;

    const draw = (seconds: number | null) => {
      if (!picture) return;
      picture.paint(picture.image.data, root.classList.contains("dark") ? "dark" : "light", seconds);
      context.putImageData(picture.image, 0, 0);
    };
    const redraw = () => draw(calmNow());

    const size = new ResizeObserver(() => {
      const { clientWidth, clientHeight } = screen;
      if (!clientWidth || !clientHeight) return;
      // Same width and less height is Android's keyboard: the picture stays as it is behind it.
      if (clientWidth === width && clientHeight <= height) return;
      width = clientWidth;
      height = clientHeight;
      canvas.style.height = `${height}px`;
      const pixels = auroraPixels(width, height);
      Object.assign(canvas, pixels);
      picture = {
        image: context.createImageData(pixels.width, pixels.height),
        paint: auroraPainter(width, height, pixels, MELT_PX),
      };
      redraw();
    });
    size.observe(screen);
    // Light or dark, also when nothing moves.
    const theme = new MutationObserver(redraw);
    theme.observe(root, { attributes: true, attributeFilter: ["class"] });
    const stop = still ? undefined : onCalmFrame(draw, EVERY);
    return () => {
      stop?.();
      size.disconnect();
      theme.disconnect();
    };
  }, [still]);

  // The large viewport, so the picture does not jump when a phone browser hides its bars.
  return (
    <div ref={screenRef} aria-hidden className="pointer-events-none fixed inset-x-0 top-0 h-lvh">
      <canvas ref={canvasRef} className="block w-full" />
    </div>
  );
}
