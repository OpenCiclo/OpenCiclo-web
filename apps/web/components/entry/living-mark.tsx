// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useEffect, useRef } from "react";

import { SEA_MARK_PATH, seaMarkPath } from "@/lib/brand/sea-mark";
import { breath } from "@/lib/client/aurora";
import { onCalmFrame } from "@/lib/client/calm-frames";
import { cn } from "@/lib/utils";

/**
 * The logo of the entry screens, with its sea moving as on the loading screen and a
 * glow behind it that breathes. Still for people who ask for less motion. `className`
 * sets its size.
 */
export function LivingMark({ className, still = false }: { className?: string; still?: boolean }) {
  const glowRef = useRef<HTMLSpanElement>(null);
  const seaRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (still) return;
    return onCalmFrame((seconds) => {
      seaRef.current?.setAttribute("d", seconds === null ? SEA_MARK_PATH : seaMarkPath(seconds));
      if (glowRef.current) glowRef.current.style.transform = `scale(${breath(seconds).toFixed(4)})`;
    });
  }, [still]);

  return (
    <span aria-hidden className={cn("relative block shrink-0", className)}>
      <span ref={glowRef} className="entry-glow absolute -inset-[65%] rounded-full will-change-transform" />
      <svg viewBox="0 0 32 32" className="relative size-full">
        <circle cx="16" cy="16" r="16" className="fill-(--mark-disc)" />
        <path ref={seaRef} d={SEA_MARK_PATH} className="fill-(--mark-sea)" />
      </svg>
    </span>
  );
}
