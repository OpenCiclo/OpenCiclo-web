// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: Apache-2.0

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Filter, Moon, Plus, Sparkles } from "lucide-react";

import {
  isCurrentCalendarMonth,
  isEditableDiaryDate,
  isEstimatedBleedingDate,
  visiblePossiblePeriodStarts,
} from "@/lib/cycle/calendar-markers";
import { estimatedOvulationDates } from "@/lib/cycle/ovulation";
import {
  bleedContext,
  pastPregnancyOn,
  pregnancyCalendarMarks,
  pregnancyDay,
  pregnancyTestContext,
  type PregnancyMarks,
} from "@/lib/pregnancy/view";
import { answerBleed } from "@/lib/pregnancy/actions";
import { pregnancyStart } from "@/lib/pregnancy/dating";
import { PREGNANCY_AVAILABLE } from "@/lib/features";
import { usePregnancyFlows } from "@/components/pregnancy/pregnancy-flows";
import type { DayPregnancyInfo } from "@/components/calendar/day-sheet";
import { cycleOverview, expectedBleedDays } from "@/lib/cycle/phases";
import {
  hasNote,
  hasSymptoms,
  isIsoDate,
  monthCells,
  upsertDay,
  type CustomSymptomDefinition,
  weekdayLabels,
  type DayLog,
  type SymptomId,
} from "@/lib/diary";
import { formatIsoUtc } from "@/lib/format-date";
import type { Locale, Messages } from "@/lib/i18n";
import { useCiclo, useTodayIso } from "@/lib/client/ciclo-context";
import { AccountMismatchError, VaultTooLargeError } from "@/lib/client/api";
import { UpdateRequiredError } from "@/lib/client/http";
import { saveErrorMessage } from "@/lib/client/save-error";
import { IS_ANDROID_APP } from "@/lib/app-target";
import { useMonthSwipe } from "@/lib/client/use-month-swipe";
import { isMainPhaseDay, lunarDayInfo, nextFullOrNewMoon } from "@/lib/lunar/phases";
import { symptomColor, symptomLabel, symptomMeta } from "@/lib/symptoms/catalog";
import { matchingFilterSymptoms } from "@/lib/symptoms/filter";
import { cn } from "@/lib/utils";
import { CycleStatusCard } from "@/components/calendar/cycle-status-card";
import { DaySheet } from "@/components/calendar/day-sheet";
import { MoonPhaseIcon, moonPhaseName, moonPhaseText } from "@/components/calendar/moon-phase-icon";
import { SymptomFilterSheet } from "@/components/calendar/symptom-filter-sheet";
import { InstallPrompt } from "@/components/install-prompt";

/**
 * Today's moon under the calendar while the moons show: the phase and how much
 * of it is lit, and when the next full or new moon comes. Always about today,
 * whatever month the calendar is on.
 */
function MoonToday({ today, locale, t }: { today: string; locale: Locale; t: Messages }) {
  const info = lunarDayInfo(today);
  const next = nextFullOrNewMoon(today);
  const name = moonPhaseName(info, t);
  return (
    <div className="mx-4 mt-3 flex items-center gap-3.5 border-t border-border px-1.5 pt-3 desktop:mx-0">
      <MoonPhaseIcon info={info} label={moonPhaseText(info, t)} highlight className="size-[26px]" />
      <div className="flex min-w-0 flex-col gap-px">
        <p className="text-sm font-extrabold text-card-foreground">
          {t.moonToday
            // Mid-sentence, so lower case; German keeps its nouns' capitals.
            .replace("{phase}", locale === "de" ? name : name.toLowerCase())
            .replace("{percent}", String(info.percent))}
        </p>
        {next ? (
          <p className="text-[13px] font-bold text-muted-foreground">
            {(next.phaseId === "fullMoon" ? t.moonNextFull : t.moonNextNew).replace(
              "{date}",
              formatIsoUtc(next.iso, locale, { weekday: "long", day: "numeric" }),
            )}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function moonPhaseAccessibleLabel(iso: string, t: Messages): string {
  return moonPhaseText(lunarDayInfo(iso), t);
}

export function CalendarScreen() {
  const {
    diary,
    persistDiary,
    t,
    locale,
    visualSeasons,
    lunarPhasesEnabled,
    lunarPhasesVisible,
    setLunarPhasesVisible,
    weekStartsOn,
    temperatureUnit,
    setTemperatureUnit,
    readOnly,
    updateRequired,
  } = useCiclo();
  const router = useRouter();
  const searchParams = useSearchParams();
  const today = useTodayIso();
  const todayDate = new Date(`${today}T00:00:00Z`);
  const deepLinkDay = (() => {
    const day = searchParams.get("day");
    if (!day || !isIsoDate(day) || !isEditableDiaryDate(day, today)) return null;
    return day;
  })();
  const deepLinkDate = deepLinkDay ? new Date(`${deepLinkDay}T00:00:00Z`) : null;
  const [year, setYear] = useState(
    () => deepLinkDate?.getUTCFullYear() ?? todayDate.getUTCFullYear(),
  );
  const [month, setMonth] = useState(
    () => (deepLinkDate ? deepLinkDate.getUTCMonth() + 1 : todayDate.getUTCMonth() + 1),
  );
  // The month a swipe brought in: its days were already on display beside the
  // last one, so they do not pop in again.
  const [swipedTo, setSwipedTo] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(() => Boolean(deepLinkDay));
  const [activeIso, setActiveIso] = useState<string | null>(() => deepLinkDay);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A link to a day (a note's "Edit in calendar") can also come while the
  // calendar is on display: on the desktop it shares the page with the notes.
  const [linkedDay, setLinkedDay] = useState(deepLinkDay);
  if (deepLinkDay !== linkedDay) {
    setLinkedDay(deepLinkDay);
    if (deepLinkDay && deepLinkDate) {
      setSwipedTo(null);
      setYear(deepLinkDate.getUTCFullYear());
      setMonth(deepLinkDate.getUTCMonth() + 1);
      setError(null);
      setActiveIso(deepLinkDay);
      setSheetOpen(true);
    }
  }
  // The date moves on at midnight or when the app comes back the next day. If
  // the calendar was on the old today's month, it follows today into the new one.
  const [shownToday, setShownToday] = useState(today);
  if (today !== shownToday) {
    setShownToday(today);
    if (isCurrentCalendarMonth(year, month, shownToday) && !isCurrentCalendarMonth(year, month, today)) {
      setSwipedTo(null);
      setYear(todayDate.getUTCFullYear());
      setMonth(todayDate.getUTCMonth() + 1);
    }
  }
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterPresent, setFilterPresent] = useState(false);
  const [activeFilters, setActiveFilters] = useState<SymptomId[]>([]);
  const showMoonBand = lunarPhasesEnabled && lunarPhasesVisible;

  // The months beside this one are drawn all at once when a swipe or an arrow
  // brings them in. Their moons are worked out ahead, in a quiet moment, so
  // that frame only has to draw (lib/lunar/phases.ts keeps each day's answer).
  useEffect(() => {
    if (!showMoonBand) return;
    const timer = window.setTimeout(() => {
      for (const step of [-1, 1]) {
        const first = new Date(Date.UTC(year, month - 1 + step, 1));
        for (const iso of monthCells(first.getUTCFullYear(), first.getUTCMonth() + 1, weekStartsOn)) {
          if (iso) isMainPhaseDay(iso);
        }
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [showMoonBand, year, month, weekStartsOn]);

  const overview = useMemo(() => cycleOverview(diary, today), [diary, today]);
  const possibleStarts = useMemo(
    () =>
      visiblePossiblePeriodStarts(
        overview.forecast?.dailyProbabilities,
        today,
        overview.nextPeriodInDays,
      ),
    [overview.forecast, overview.nextPeriodInDays, today],
  );
  const mostLikelyStart = overview.forecastingEnabled ? overview.nextPeriodDate : null;
  // Once per diary or forecast change, not once per day cell (up to three months during a swipe).
  const bleedDays = expectedBleedDays(overview);
  const pregnancyMarks = useMemo(() => pregnancyCalendarMarks(diary.pregnancies ?? []), [diary.pregnancies]);
  const pregnant = overview.pregnancy.kind === "active";
  const showForecastMarks = overview.forecastingEnabled && overview.forecast !== null;
  const flows = usePregnancyFlows();
  const dayPregnancy = useMemo<DayPregnancyInfo | null>(() => {
    if (!activeIso) return null;
    const pregnancies = diary.pregnancies ?? [];
    const past = pastPregnancyOn(pregnancies, activeIso);
    return {
      bleed: bleedContext(diary, activeIso),
      test: pregnancyTestContext(diary, activeIso),
      past: past?.end ? { start: pregnancyStart(past.dueDate), end: past.end.date } : null,
      day: pregnancyDay(pregnancies, activeIso),
      onAnswerBleed: (answer) => {
        const context = bleedContext(diary, activeIso);
        if (context.kind !== "ask" || readOnly) return;
        // A failed save says so in the sheet, like a failed day save.
        persistDiary((current) => answerBleed(current, context.record.id, context.runStart, answer)).then(
          () => setError(null),
          (cause: unknown) => setError(saveErrorMessage(cause, t)),
        );
      },
      onStartPregnancy: PREGNANCY_AVAILABLE ? () => flows.openStart() : null,
    };
  }, [activeIso, diary, flows, persistDiary, readOnly, t]);
  const ovulationMarks = useMemo(
    () => estimatedOvulationDates(diary.periodStarts, overview.ovulation, bleedDays, diary.pregnancies ?? []),
    [diary.periodStarts, diary.pregnancies, overview.ovulation, bleedDays],
  );
  // Closed cycles keep their windows while her period has not come back after a pregnancy, so the legend stays too.
  const showOvulationMarks = overview.forecastingEnabled && !pregnant && ovulationMarks.window.size > 0;
  const filtersActive = activeFilters.length > 0;
  const labels = weekdayLabels(locale, weekStartsOn);
  const monthTitle = formatIsoUtc(new Date(Date.UTC(year, month - 1, 1)).toISOString().slice(0, 10), locale, {
    month: "long",
    year: "numeric",
  });
  const greetingDate = formatIsoUtc(today, locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const filterActiveLabel = t.filterSymptomsActive.replace("{count}", String(activeFilters.length));
  const filterIdleLabel = t.filterSymptoms;
  const filterLabel = filtersActive ? filterActiveLabel : filterIdleLabel;

  function shiftMonth(delta: number) {
    const next = shiftedMonth(year, month, delta);
    setSwipedTo(null);
    setYear(next.year);
    setMonth(next.month);
  }

  // In the Android app a sideways swipe on the calendar card turns the month
  // too. The web keeps the buttons only.
  const { open: monthSwipeOpen, zoneRef, viewportRef, stripRef, zoneProps } = useMonthSwipe({
    enabled: IS_ANDROID_APP,
    onTurn: (step) => {
      const next = shiftedMonth(year, month, step);
      setSwipedTo(monthKey(next.year, next.month));
      setYear(next.year);
      setMonth(next.month);
    },
  });
  const panels: MonthPanel[] = monthSwipeOpen
    ? [
        { role: "prev", ...shiftedMonth(year, month, -1) },
        { role: "current", year, month },
        { role: "next", ...shiftedMonth(year, month, 1) },
      ]
    : [{ role: "current", year, month }];

  // Today and past days open to log them. A future day opens too when moon
  // phases are on: its sheet shows the moon only.
  function canOpenDay(iso: string) {
    return isEditableDiaryDate(iso, today) || lunarPhasesEnabled;
  }

  function openDay(iso: string) {
    if (!canOpenDay(iso)) return;
    setError(null);
    setActiveIso(iso);
    setSheetOpen(true);
  }

  useEffect(() => {
    if (!searchParams.get("day")) return;
    router.replace("/app", { scroll: false });
  }, [router, searchParams]);

  const closeSheet = useCallback(() => {
    if (saving) return;
    setSheetOpen(false);
  }, [saving]);

  const handleSheetExited = useCallback(() => {
    setActiveIso(null);
    setError(null);
  }, []);

  const closeFilter = useCallback(() => {
    setFilterOpen(false);
  }, []);

  const handleFilterExited = useCallback(() => {
    setFilterPresent(false);
  }, []);

  function openFilter() {
    setFilterPresent(true);
    setFilterOpen(true);
  }

  async function saveDay(log: DayLog) {
    if (readOnly || !activeIso || !isEditableDiaryDate(activeIso, today)) return;
    try {
      setSaving(true);
      await persistDiary((current) => upsertDay(current, activeIso, log));
      setError(null);
      setSaving(false);
      setSheetOpen(false);
    } catch (cause) {
      // An update is needed: the sheet turns read-only and its hint says so.
      setError(
        cause instanceof UpdateRequiredError
          ? null
          : cause instanceof VaultTooLargeError
            ? t.vaultTooLarge
            : cause instanceof AccountMismatchError
              ? t.accountMismatch
              : t.errorGeneric,
      );
      setSaving(false);
    }
  }

  async function updateSymptomPreferences(
    favoriteSymptomIds: SymptomId[],
    customSymptoms: CustomSymptomDefinition[],
  ) {
    if (readOnly) return;
    try {
      setSaving(true);
      await persistDiary((current) => ({ ...current, favoriteSymptomIds, customSymptoms }));
      setActiveFilters((current) =>
        current.filter((id) => !id.startsWith("custom-") || customSymptoms.some((item) => item.id === id)),
      );
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof UpdateRequiredError
          ? null
          : cause instanceof VaultTooLargeError
            ? t.vaultTooLarge
            : cause instanceof AccountMismatchError
              ? t.accountMismatch
              : t.errorGeneric,
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-4 desktop:gap-4">
      <header className="animate-fade-up">
        {/* On the desktop, the page's title, level with "Forecast" in the Patterns column. */}
        <p className="text-sm font-medium text-muted-foreground capitalize desktop:font-serif desktop:text-2xl desktop:font-normal desktop:text-foreground desktop:normal-case desktop:first-letter:uppercase">
          {greetingDate}
        </p>
      </header>

      <InstallPrompt mode="calendar" />

      <CycleStatusCard
        overview={overview}
        today={today}
        locale={locale}
        t={t}
        visualSeasons={visualSeasons}
      />

      <section
        ref={zoneRef}
        {...zoneProps}
        className={cn(
          "animate-fade-up rounded-3xl bg-card p-4 shadow-sm desktop:mt-2 desktop:border desktop:border-border/70 desktop:p-6",
          // Vertical drags still scroll the page; sideways ones turn the month.
          IS_ANDROID_APP && "[touch-action:pan-y_pinch-zoom]",
        )}
        style={{ animationDelay: "120ms" }}
      >
        <div className="mb-3 flex flex-col gap-2 px-1 desktop:mb-5 desktop:flex-row desktop:items-center desktop:justify-between">
          <h2 className="whitespace-nowrap font-serif text-lg capitalize text-card-foreground desktop:text-2xl desktop:normal-case desktop:first-letter:uppercase">
            {monthTitle}
          </h2>
          <div className="flex shrink-0 justify-end gap-1">
            {lunarPhasesEnabled ? (
              <button
                type="button"
                onClick={() => setLunarPhasesVisible(!lunarPhasesVisible)}
                aria-label={lunarPhasesVisible ? t.hideLunarPhases : t.toggleLunarPhases}
                aria-pressed={lunarPhasesVisible}
                className={cn(
                  "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                  "transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  "motion-reduce:transition-none active:scale-90",
                  lunarPhasesVisible
                    ? "bg-[color-mix(in_oklch,var(--moon-lit)_18%,var(--card))] text-[var(--moon-ink)] ring-1 ring-[color-mix(in_oklch,var(--moon-ink)_45%,transparent)] ring-inset"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Moon className="size-4 shrink-0" aria-hidden />
              </button>
            ) : null}
            <button
              type="button"
              onClick={openFilter}
              aria-label={filterLabel}
              aria-pressed={filtersActive}
              className={cn(
                "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 overflow-hidden rounded-full px-3 text-sm font-semibold",
                "transition-[background-color,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                "motion-reduce:transition-none active:scale-90",
                filtersActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
              )}
            >
              <Filter className="size-4 shrink-0" aria-hidden />
              <span className="flex items-center overflow-hidden leading-none">
                <span
                  className={cn(
                    "overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    filtersActive ? "max-w-0 -translate-y-0.5 opacity-0" : "max-w-[9.5rem] translate-y-0 opacity-100",
                  )}
                  aria-hidden={filtersActive}
                >
                  <span className="block whitespace-nowrap pr-0">{filterIdleLabel}</span>
                </span>
                <span
                  className={cn(
                    "overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    filtersActive ? "max-w-[5.75rem] translate-y-0 opacity-100" : "max-w-0 translate-y-0.5 opacity-0",
                  )}
                  aria-hidden={!filtersActive}
                >
                  <span className="block whitespace-nowrap">{filterActiveLabel}</span>
                </span>
              </span>
            </button>
            <NavButton label={t.prevMonth} onClick={() => shiftMonth(-1)}>
              <ChevronLeft className="size-5" />
            </NavButton>
            <NavButton label={t.nextMonth} onClick={() => shiftMonth(1)}>
              <ChevronRight className="size-5" />
            </NavButton>
          </div>
        </div>
        <div className="mb-1 grid grid-cols-7">
          {labels.map((label, index) => (
            <div key={`${label}-${index}`} className="py-1 text-center text-xs font-semibold text-muted-foreground">
              {label}
            </div>
          ))}
        </div>
        {/* Spans the card, so the months beside slide in and out at its edges. */}
        <div ref={viewportRef} className="-mx-4 desktop:mx-0">
          <div ref={stripRef} className="relative">
            {panels.map((panel) => {
              const key = monthKey(panel.year, panel.month);
              const current = panel.role === "current";
              return (
                <div
                  key={key}
                  data-month-panel={panel.role}
                  aria-hidden={current ? undefined : true}
                  inert={!current}
                  className={cn(
                    "grid grid-cols-7 px-4 transition-[row-gap] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none desktop:px-0",
                    filtersActive || showMoonBand ? "gap-y-2" : "gap-y-1",
                    !current && "absolute inset-x-0 top-0",
                    panel.role === "prev" && "-translate-x-full",
                    panel.role === "next" && "translate-x-full",
                  )}
                >
                  {monthCells(panel.year, panel.month, weekStartsOn).map((iso, index) => {
                    if (!iso) return <div key={`empty-${index}`} />;
                    const log = diary.days[iso];
                    const editable = isEditableDiaryDate(iso, today);
                    const filterMatches = matchingFilterSymptoms(log, activeFilters);
                    return (
                      <DayCell
                        key={iso}
                        iso={iso}
                        day={Number(iso.slice(8, 10))}
                        log={log}
                        isToday={iso === today}
                        isFuture={!editable}
                        openable={canOpenDay(iso)}
                        possibleStart={overview.forecastingEnabled && possibleStarts.has(iso)}
                        mostLikelyStart={overview.forecastingEnabled && mostLikelyStart === iso}
                        ovulationWindow={overview.forecastingEnabled && !pregnant && ovulationMarks.window.has(iso)}
                        ovulationLikely={overview.forecastingEnabled && !pregnant && ovulationMarks.mostLikely.has(iso)}
                        pregnancy={pregnancyMarks}
                        estimatedBleeding={
                          overview.forecastingEnabled &&
                          isEstimatedBleedingDate(iso, overview.expectedBleedingWindow)
                        }
                        filtersActive={filtersActive}
                        filterMatches={filterMatches}
                        showMoon={showMoonBand}
                        index={index}
                        entrance={current && key !== swipedTo}
                        locale={locale}
                        t={t}
                        customSymptoms={diary.customSymptoms}
                        onClick={() => openDay(iso)}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        {showMoonBand ? <MoonToday today={today} locale={locale} t={t} /> : null}
      </section>

      <section
        className="animate-fade-up flex flex-wrap items-center gap-x-4 gap-y-2 px-1 text-xs text-muted-foreground"
        style={{ animationDelay: "180ms" }}
      >
        <LegendDot className="bg-bleed" label={t.legendBleeding} />
        {pregnant ? (
          <>
            <LegendDot className="ring-2 ring-inset ring-[var(--pregnancy-ink)]" label={t.pregnancyDueDateLabel} />
            <LegendDot className="bg-[color-mix(in_oklch,var(--pregnancy-ink)_22%,transparent)]" label={t.legendLikelyBirth} />
          </>
        ) : null}
        {pregnancyMarks.past.size > 0 ? (
          <LegendDot className="h-0.5 w-3 rounded-full bg-[var(--pregnancy-past)]" label={t.pregnancyCardLabel} />
        ) : null}
        {showForecastMarks ? (
          <LegendDot className="border-2 border-dotted border-bleed bg-bleed/10" label={t.legendEstimatedBleeding} />
        ) : null}
        <LegendDot className="bg-fertile" label={t.legendFertile} />
        {showOvulationMarks ? (
          <>
            <LegendDot className="bg-fertile/45" label={t.legendOvulationWindow} />
            <LegendDot className="bg-fertile/40 ring-2 ring-inset ring-fertile" label={t.legendOvulationLikely} />
          </>
        ) : null}
        {showForecastMarks ? (
          <>
            <LegendDot className="bg-primary" label={t.legendMostLikelyStart} />
            <LegendDot className="bg-primary/40" label={t.legendPossibleStart} />
          </>
        ) : null}
        {filtersActive
          ? activeFilters.map((id) => {
              const meta = symptomMeta(id, diary.customSymptoms);
              return (
                <LegendDot
                  key={id}
                  className="border border-transparent"
                  style={{ backgroundColor: meta.color }}
                  label={symptomLabel(meta, t)}
                />
              );
            })
          : (
            <LegendDot className="bg-secondary-foreground/50" label={t.legendSymptoms} />
          )}
        <LegendDot className="bg-primary/70" label={t.legendNote} />
        {showMoonBand ? <LegendDot className="bg-[var(--moon-lit)] ring-1 ring-[var(--moon-rim)] ring-inset" label={t.moonPhaseTitle} /> : null}
      </section>

      <p
        className="animate-fade-up flex items-center justify-center gap-1.5 text-sm text-muted-foreground"
        style={{ animationDelay: "220ms" }}
      >
        <Plus className="size-4" />
        <span className="desktop:hidden">{t.tapToLog}</span>
        <span className="hidden desktop:inline">{t.clickToLog}</span>
      </p>

      <DaySheet
        open={sheetOpen}
        iso={activeIso}
        log={activeIso ? diary.days[activeIso] : undefined}
        locale={locale}
        t={t}
        favoriteSymptomIds={diary.favoriteSymptomIds}
        customSymptoms={diary.customSymptoms}
        saving={saving}
        error={error}
        onClose={closeSheet}
        onExited={handleSheetExited}
        onSave={(log) => saveDay(log)}
        readOnly={readOnly}
        readOnlyReason={updateRequired ? "update" : "offline"}
        future={activeIso !== null && !isEditableDiaryDate(activeIso, today)}
        lunarPhasesEnabled={lunarPhasesEnabled}
        onUpdateSymptomPreferences={updateSymptomPreferences}
        pregnancy={dayPregnancy}
        temperatureUnit={temperatureUnit}
        onTemperatureUnit={setTemperatureUnit}
      />

      <SymptomFilterSheet
        open={filterOpen}
        present={filterPresent}
        selected={activeFilters}
        favoriteSymptomIds={diary.favoriteSymptomIds}
        customSymptoms={diary.customSymptoms}
        pregnancyGroup={(diary.pregnancies ?? []).length > 0}
        t={t}
        onClose={closeFilter}
        onExited={handleFilterExited}
        onApply={setActiveFilters}
        onUpdateFavorites={(favoriteSymptomIds) =>
          updateSymptomPreferences(favoriteSymptomIds, diary.customSymptoms)
        }
      />
    </div>
  );
}

function DayCell({
  iso,
  day,
  log,
  isToday,
  isFuture,
  openable,
  possibleStart,
  mostLikelyStart,
  ovulationWindow,
  ovulationLikely,
  pregnancy,
  estimatedBleeding,
  filtersActive,
  filterMatches,
  showMoon,
  index,
  entrance,
  locale,
  t,
  customSymptoms,
  onClick,
}: {
  iso: string;
  day: number;
  log: DayLog | undefined;
  isToday: boolean;
  isFuture: boolean;
  /** Opens a sheet on tap: a day to log, or a future day's moon phase. */
  openable: boolean;
  possibleStart: boolean;
  mostLikelyStart: boolean;
  /** Inside an estimated ovulation window, and the window's most likely day. */
  ovulationWindow: boolean;
  ovulationLikely: boolean;
  /** Weeks, trimesters, due date and likely window of a pregnancy that goes on; the line of ended ones. */
  pregnancy: PregnancyMarks;
  estimatedBleeding: boolean;
  filtersActive: boolean;
  filterMatches: SymptomId[];
  showMoon: boolean;
  index: number;
  /** Pops in when it appears. Not in a month that slid in already drawn. */
  entrance: boolean;
  locale: Locale;
  t: Messages;
  customSymptoms: CustomSymptomDefinition[];
  onClick: () => void;
}) {
  const bleeding = log?.flow;
  const observedFertile = log?.cervicalMucus === "eggwhite";
  const weekNumber = pregnancy.weekStarts.get(iso) ?? null;
  const trimesterStart = pregnancy.trimesterStarts.has(iso);
  const dueDay = pregnancy.dueDate === iso;
  const likelyBirth = pregnancy.likely.has(iso);
  const pastPregnancy = pregnancy.past.has(iso);
  const pregnancyEnd = pregnancy.endDays.has(iso);
  const symptoms = hasSymptoms(log);
  const note = hasNote(log);
  const showGenericSymptomDot = symptoms && !filtersActive;
  const showFilterDots = filtersActive && filterMatches.length > 0;
  const moonInfo = showMoon ? lunarDayInfo(iso) : null;
  const moonLabel = showMoon ? moonPhaseAccessibleLabel(iso, t) : null;
  const bleedFill =
    bleeding === "heavy"
      ? "bg-bleed text-bleed-foreground"
      : bleeding === "medium"
        ? "bg-bleed/80 text-bleed-foreground"
        : bleeding === "light"
          ? "bg-bleed/60 text-bleed-foreground"
          : bleeding === "spotting"
            ? "bg-bleed/40 text-bleed-foreground"
            : null;

  const probabilityFill = mostLikelyStart
    ? "bg-primary text-primary-foreground"
    : possibleStart
      ? "bg-primary/40 text-primary"
      : null;

  const markers = [
    formatIsoUtc(iso, locale, { month: "long", day: "numeric" }),
    isFuture ? (openable ? t.futureDay : t.futureDayDisabled) : null,
    moonLabel,
    bleeding ? t.legendBleeding : null,
    observedFertile ? t.legendFertile : null,
    !bleeding && mostLikelyStart ? t.legendMostLikelyStart : null,
    !bleeding && !mostLikelyStart && possibleStart ? t.legendPossibleStart : null,
    !bleeding && estimatedBleeding ? t.legendEstimatedBleeding : null,
    weekNumber !== null ? t.pregnancyWeekMark.replace("{week}", String(weekNumber)) : null,
    dueDay ? t.pregnancyDueDateLabel : null,
    likelyBirth && !dueDay ? t.legendLikelyBirth : null,
    pastPregnancy ? t.pregnancyCardLabel : null,
    !bleeding && ovulationLikely ? t.legendOvulationLikely : null,
    !bleeding && ovulationWindow && !ovulationLikely ? t.legendOvulationWindow : null,
    showGenericSymptomDot ? t.legendSymptoms : null,
    note ? t.legendNote : null,
    ...filterMatches.map((id) => symptomLabel(symptomMeta(id, customSymptoms), t)),
  ].filter(Boolean);

  return (
    <div
      className={cn(
        "flex flex-col items-center transition-[min-height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        showMoon ? "min-h-[60px] desktop:min-h-[68px]" : filtersActive ? "min-h-14 desktop:min-h-16" : "min-h-10 desktop:min-h-12",
      )}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={!openable}
        aria-disabled={!openable}
        aria-label={markers.join(", ")}
        className={cn(
          "relative flex size-10 flex-col items-center justify-center rounded-full text-sm font-medium desktop:size-12 desktop:text-base",
          entrance && "animate-pop-in",
          openable ? "transition-transform active:scale-90" : "cursor-default",
          bleedFill ??
            (observedFertile
              ? "bg-fertile text-fertile-foreground"
              : probabilityFill
                ? probabilityFill
                : estimatedBleeding
                  ? "border-[3px] border-dotted border-bleed bg-bleed/10 text-bleed"
                  : ovulationLikely
                    ? "bg-fertile/40 text-fertile-foreground ring-2 ring-inset ring-fertile"
                    : ovulationWindow
                      ? "bg-fertile/20 text-fertile-foreground"
                      : likelyBirth
                        ? "bg-[color-mix(in_oklch,var(--pregnancy-ink)_22%,transparent)]"
                    : isFuture
                      ? cn("text-muted-foreground/50", openable && "hover:bg-muted")
                      : "text-card-foreground hover:bg-muted"),
          !bleeding && estimatedBleeding && (mostLikelyStart || possibleStart)
            ? "border-[3px] border-dotted border-bleed"
            : null,
          isToday && !bleeding && "ring-2 ring-primary ring-offset-1 ring-offset-card",
          dueDay && !isToday && "ring-2 ring-inset ring-[var(--pregnancy-ink)]",
        )}
        style={{ animationDelay: `${Math.min(index * 12, 320)}ms` }}
      >
        {day}
        {weekNumber !== null ? (
          <span
            aria-hidden
            className={cn(
              "absolute -top-0.5 -right-0.5 rounded-full bg-card px-[3px] text-[8px] leading-[11px] desktop:text-[9px]",
              trimesterStart ? "font-black" : "font-bold",
            )}
            style={{ color: "var(--pregnancy-ink)" }}
          >
            {weekNumber}
          </span>
        ) : null}
        {pastPregnancy ? (
          <span aria-hidden className="absolute inset-x-1 -bottom-0.5 h-0.5 rounded-full bg-[var(--pregnancy-past)]" />
        ) : null}
        {pregnancyEnd ? (
          <span aria-hidden className="absolute -bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-[var(--pregnancy-past)]" />
        ) : null}
        <span className="absolute bottom-1 flex gap-0.5">
          {observedFertile && !bleeding ? <Sparkles className="size-2 text-fertile-foreground" /> : null}
          {showGenericSymptomDot ? (
            <span
              className={cn(
                "size-1 rounded-full",
                bleeding ? "bg-bleed-foreground/80" : "bg-secondary-foreground/60",
              )}
            />
          ) : null}
          {note ? (
            <span
              className={cn(
                "size-1 rounded-full",
                bleeding ? "bg-bleed-foreground" : "bg-primary/80",
              )}
            />
          ) : null}
        </span>
      </button>
      {/* The moon, under the day; the day a main phase falls on carries a halo. */}
      <span
        className={cn(
          "flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          showMoon ? "mt-1 h-4 translate-y-0 scale-100 opacity-100" : "mt-0 h-0 -translate-y-1 scale-90 opacity-0",
        )}
        aria-hidden={!showMoon}
      >
        {moonInfo && moonLabel ? <MoonPhaseIcon info={moonInfo} label={moonLabel} highlight={isMainPhaseDay(iso)} /> : null}
      </span>
      <span
        className={cn(
          "flex max-w-10 flex-wrap justify-center gap-0.5 overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          filtersActive
            ? "mt-0.5 max-h-3 translate-y-0 scale-100 opacity-100"
            : "mt-0 max-h-0 -translate-y-1 scale-90 opacity-0",
        )}
        aria-hidden
      >
        {showFilterDots
          ? filterMatches.slice(0, 4).map((id) => (
              <span
                key={id}
                className="size-1.5 rounded-full"
                style={{ backgroundColor: symptomColor(id, customSymptoms) }}
              />
            ))
          : (
            <span className="size-1.5 rounded-full opacity-0" />
          )}
      </span>
    </div>
  );
}

type MonthPanel = { role: "prev" | "current" | "next"; year: number; month: number };

function monthKey(year: number, month: number): string {
  return `${year}-${month}`;
}

function shiftedMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const next = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: next.getUTCFullYear(), month: next.getUTCMonth() + 1 };
}

function NavButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground transition-transform active:scale-90"
    >
      {children}
    </button>
  );
}

function LegendDot({
  className,
  label,
  style,
}: {
  className: string;
  label: string;
  style?: React.CSSProperties;
}) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("size-2.5 rounded-full", className)} style={style} />
      {label}
    </span>
  );
}
