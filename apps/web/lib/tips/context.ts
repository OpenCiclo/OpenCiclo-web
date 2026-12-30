// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import type { Diary } from "@/lib/diary";
import { patternStats } from "@/lib/patterns/stats";
import type { TipContext } from "@/lib/tips/types";

/** `today` is the person's calendar date (`useTodayIso()`), never a UTC default. */
export function buildTipContext(diary: Diary, today: string): TipContext {
  const stats = patternStats(diary, today);
  return {
    currentPhase: stats.currentPhase?.phase ?? null,
    nextPeriodInDays: stats.nextPeriodInDays,
    avgCycleLength: stats.avgCycleLength,
    cycleLengthRange: stats.cycleLengthRange,
    completedCycleCount: stats.completedCycles.length,
    topSymptom: stats.recurringSymptoms[0] ?? null,
  };
}
