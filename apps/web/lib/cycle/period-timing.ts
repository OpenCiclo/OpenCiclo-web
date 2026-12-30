// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import type { Messages } from "@/lib/i18n";

export function periodTimingChip(days: number | null, observed: boolean, t: Messages): string | null {
  if (days === null) return null;
  if (days < 0) {
    if (observed) return null;
    const late = -days;
    return late === 1 ? t.periodLateOne : t.periodLateMany.replace("{days}", String(late));
  }
  if (days === 0) {
    if (observed) return null;
    return t.nextPeriodToday;
  }
  return t.nextPeriodIn.replace("{days}", String(days));
}

export function nextPeriodStat(
  days: number | null,
  t: Messages,
): { value: number | string; label: string } {
  if (days === null) return { value: "—", label: t.untilNextPeriod };
  if (days < 0) return { value: -days, label: t.periodLateStat };
  return { value: days, label: t.untilNextPeriod };
}

export function initialProbabilityLabel(probability: number, t: Messages): string {
  const percent = Math.round(probability * 100);
  if (percent <= 0) return t.initialProbabilityTodayUnderOne;
  return t.initialProbabilityToday.replace("{percent}", String(percent));
}
