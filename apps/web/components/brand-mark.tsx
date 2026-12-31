// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { SEA_MARK_PATH } from "@/lib/brand/sea-mark";

/** The small still logo, in the theme's colours; the entry screens have a pair of their own (`--mark-*`). */
export function BrandMark() {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className="size-8 shrink-0">
      <circle cx="16" cy="16" r="16" className="fill-[var(--mark-disc,var(--primary))]" />
      <path d={SEA_MARK_PATH} className="fill-[var(--mark-sea,var(--primary-foreground))]" />
    </svg>
  );
}
