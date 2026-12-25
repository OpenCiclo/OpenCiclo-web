// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: Apache-2.0

"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  CircleArrowUp,
  CloudOff,
  Droplet,
  PenLine,
  Sparkles,
  Thermometer,
  Trash2,
  X,
} from "lucide-react";

import {
  FLOW_LEVELS,
  MAX_BBT_CELSIUS,
  MAX_DAILY_NOTE_LENGTH,
  MIN_BBT_CELSIUS,
  MUCUS_LEVELS,
  emptyDayLog,
  isEmptyDayLog,
  type CervicalMucus,
  type CustomSymptomCategory,
  type CustomSymptomDefinition,
  type DayLog,
  type FlowLevel,
  type SymptomId,
} from "@/lib/diary";
import { useDialogFocus } from "@/lib/client/use-dialog-focus";
import { formatIsoUtc } from "@/lib/format-date";
import { PREGNANCY_CALL_COPY } from "@/lib/pregnancy/call-copy";
import type { BleedAnswer } from "@/lib/pregnancy/record";
import type { BleedContext, PregnancyDay, PregnancyTestContext } from "@/lib/pregnancy/view";
import { contentLocale, type Locale, type Messages } from "@/lib/i18n";
import {
  PREGNANCY_CATEGORY_ORDER,
  pickerCatalog,
  resolveSymptomCatalog,
  symptomLabel,
  visibleSymptomCatalog,
} from "@/lib/symptoms/catalog";
import { createCustomSymptomId, isCustomSymptomId } from "@/lib/symptoms/definitions";
import {
  pregnancyQuickCatalog,
  quickSymptomCatalog,
  removeCustomSymptom,
  toggleFavoriteSymptom,
  toggleLoggedSymptom,
} from "@/lib/symptoms/selection";
import {
  TEMPERATURE_UNITS,
  formatTemperature,
  parseTemperatureInput,
  temperatureInputText,
  unitSymbol,
  type TemperatureUnit,
} from "@/lib/temperature";
import { IS_ANDROID_APP } from "@/lib/app-target";
import { isDraftChanged } from "@/lib/client/day-draft";
import { useLatest } from "@/lib/client/hooks";
import { useSheetDrag } from "@/lib/client/use-sheet-drag";
import { lunarDayInfo } from "@/lib/lunar/phases";
import { cn } from "@/lib/utils";
import { MoonPhaseIcon, moonPhaseName, moonPhaseText } from "@/components/calendar/moon-phase-icon";
import { MoreSymptomsView } from "@/components/calendar/more-symptoms-view";
import { SymptomChip } from "@/components/calendar/symptom-chip";
import { useConfirmDialog } from "@/components/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";

const FLOW_DOTS: Record<FlowLevel, number> = {
  spotting: 1,
  light: 1,
  medium: 2,
  heavy: 3,
};

const MUCUS_HINTS: Record<CervicalMucus, keyof Messages> = {
  dry: "mucusHintDry",
  sticky: "mucusHintSticky",
  creamy: "mucusHintCreamy",
  watery: "mucusHintWatery",
  eggwhite: "mucusHintEggwhite",
};

const MUCUS_LABELS: Record<CervicalMucus, keyof Messages> = {
  dry: "mucusDry",
  sticky: "mucusSticky",
  creamy: "mucusCreamy",
  watery: "mucusWatery",
  eggwhite: "mucusEggwhite",
};

const FLOW_LABELS: Record<FlowLevel, keyof Messages> = {
  spotting: "flowSpotting",
  light: "flowLight",
  medium: "flowMedium",
  heavy: "flowHeavy",
};

function MoonPhaseLine({
  info,
  label,
}: {
  info: ReturnType<typeof lunarDayInfo>;
  label: string;
}) {
  return (
    <p className="flex items-center gap-1 text-sm text-muted-foreground">
      <MoonPhaseIcon info={info} label={label} />
      <span>{label}</span>
    </p>
  );
}

/** The body of a future day's sheet: its moon phase, large. */
function FutureDayMoon({ info, t }: { info: ReturnType<typeof lunarDayInfo>; t: Messages }) {
  const name = moonPhaseName(info, t);
  return (
    <section className="flex items-center gap-4 rounded-3xl bg-muted/60 p-4 my-2">
      <MoonPhaseIcon info={info} label={moonPhaseText(info, t)} highlight className="mx-2 size-14" />
      <div className="min-w-0">
        <p className="text-xs font-bold tracking-wide text-muted-foreground uppercase">{t.moonPhaseTitle}</p>
        <p className="mt-0.5 font-serif text-xl leading-tight text-card-foreground">{name}</p>
        <p className="text-sm text-muted-foreground">
          {t.moonIllumination.replace("{percent}", String(info.percent))}
        </p>
      </div>
    </section>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** What the day sheet says and offers about a pregnancy on the day it shows (lib/pregnancy/view.ts). */
export type DayPregnancyInfo = {
  bleed: BleedContext;
  test: PregnancyTestContext;
  /** "Pregnancy · 12 Jan to 3 Mar" on a day of an ended pregnancy she kept. */
  past: { start: string; end: string } | null;
  /** The pregnancy whose days hold this one (`pregnancyDay`): the symptoms offered follow it. */
  day: PregnancyDay | null;
  onAnswerBleed: (answer: BleedAnswer) => void;
  /** Offered after a positive test (PREGNANCY_AVAILABLE); never turns anything on by itself. */
  onStartPregnancy: (() => void) | null;
};

export function DaySheet({
  open,
  iso,
  log,
  locale,
  t,
  favoriteSymptomIds,
  customSymptoms,
  saving,
  error,
  lunarPhasesEnabled,
  readOnly = false,
  readOnlyReason = "offline",
  future = false,
  onClose,
  onExited,
  onSave,
  onUpdateSymptomPreferences,
  pregnancy = null,
  temperatureUnit = "c",
  onTemperatureUnit,
}: {
  open: boolean;
  iso: string | null;
  log: DayLog | undefined;
  locale: Locale;
  t: Messages;
  favoriteSymptomIds: SymptomId[];
  customSymptoms: CustomSymptomDefinition[];
  saving: boolean;
  error: string | null;
  lunarPhasesEnabled: boolean;
  /**
   * The day shows, but nothing can be changed or saved: the offline copy is open
   * (Android), or this build must be updated to save the diary.
   */
  readOnly?: boolean;
  /** Which hint explains `readOnly`. */
  readOnlyReason?: "offline" | "update";
  /** A day after today: nothing to log yet, so the sheet shows its moon phase only. */
  future?: boolean;
  onClose: () => void;
  onExited: () => void;
  onSave: (log: DayLog) => void | Promise<void>;
  onUpdateSymptomPreferences: (
    favoriteSymptomIds: SymptomId[],
    customSymptoms: CustomSymptomDefinition[],
  ) => void | Promise<void>;
  pregnancy?: DayPregnancyInfo | null;
  /** How this device shows the day's temperature; the diary holds degrees Celsius. */
  temperatureUnit?: TemperatureUnit;
  /** The unit switch in the temperature row; without it the row shows the unit only. */
  onTemperatureUnit?: (unit: TemperatureUnit) => void;
}) {
  const titleId = useId();
  const bbtHintId = useId();
  // What is typed in the temperature field. `draft.bbt` follows it while it
  // reads as a temperature; text that does not (a slip, out of range) blocks
  // Save instead of being guessed at.
  const [bbtText, setBbtText] = useState(() => temperatureInputText(log?.bbt, temperatureUnit));
  const [draft, setDraft] = useState<DayLog>(() =>
    log ? { ...log, symptoms: { ...log.symptoms }, note: log.note } : emptyDayLog(),
  );
  const [draftForIso, setDraftForIso] = useState<string | null>(iso);
  const [draftReadOnly, setDraftReadOnly] = useState(readOnly);
  const [view, setView] = useState<"quick" | "more">("quick");
  const [callOpen, setCallOpen] = useState(false);
  const callId = useId();
  const pregnancyDay = pregnancy?.day ?? null;
  const movement = Boolean(pregnancyDay?.movement);
  const catalog = useMemo(() => resolveSymptomCatalog(customSymptoms), [customSymptoms]);
  const visibleCatalog = useMemo(() => visibleSymptomCatalog(customSymptoms), [customSymptoms]);
  // Inside a pregnancy the chips lead with its short set; elsewhere, as always.
  const quick = useMemo(
    () =>
      pregnancyDay
        ? pregnancyQuickCatalog(catalog, favoriteSymptomIds, draft.symptoms, { movement })
        : { lead: [], rest: quickSymptomCatalog(catalog, favoriteSymptomIds, draft.symptoms) },
    [catalog, draft.symptoms, favoriteSymptomIds, movement, pregnancyDay],
  );
  // What "More symptoms" offers on this day. An entry saved on it, or ticked
  // since, keeps showing until the sheet closes, so untoggling it does not
  // make it vanish under the finger.
  const moreCatalog = useMemo(
    () =>
      pickerCatalog(
        visibleCatalog,
        { ...log?.symptoms, ...draft.symptoms },
        { pregnancy: Boolean(pregnancyDay), movement, hideCycleOnly: Boolean(pregnancyDay) },
      ),
    [draft.symptoms, log?.symptoms, movement, pregnancyDay, visibleCatalog],
  );
  const callLang = contentLocale(locale);
  const callCopy = PREGNANCY_CALL_COPY[callLang];

  if (!iso && draftForIso !== null) {
    setDraftForIso(null);
    setView("quick");
    setCallOpen(false);
  }
  if (open && iso && iso !== draftForIso) {
    setDraftForIso(iso);
    setDraft(log ? { ...log, symptoms: { ...log.symptoms }, note: log.note } : emptyDayLog());
    setBbtText(temperatureInputText(log?.bbt, temperatureUnit));
    setView("quick");
    setCallOpen(false);
  }
  // Back online with the sheet open: the day may have changed on the host, so
  // editing starts from the day as loaded now, not from the old copy.
  if (readOnly !== draftReadOnly) {
    setDraftReadOnly(readOnly);
    setDraft(log ? { ...log, symptoms: { ...log.symptoms }, note: log.note } : emptyDayLog());
    setBbtText(temperatureInputText(log?.bbt, temperatureUnit));
  }

  const closing = Boolean(iso) && !open;
  const busy = saving || closing;
  // Controls that change the day. Moving around the sheet only waits for `busy`.
  const locked = busy || readOnly || future;
  const [confirm, confirmDialog] = useConfirmDialog();
  // Edits not saved yet: closing the sheet asks before dropping them.
  const bbtInvalid = parseTemperatureInput(bbtText, temperatureUnit).kind === "invalid";
  const dirty = !readOnly && !future && (isDraftChanged(draft, log) || bbtInvalid);
  // Basal temperature says nothing during a pregnancy: the row stays only for a value already there.
  const showTemperature = !pregnancyDay || log?.bbt !== undefined || draft.bbt !== undefined || bbtText !== "";

  // The close button, a tap outside, Escape, Android Back and the drag handle.
  async function requestClose() {
    if (busy) return;
    if (
      dirty &&
      !(await confirm({
        message: t.discardDraftConfirm,
        confirmLabel: t.discardDraft,
        cancelLabel: t.keepEditing,
        destructive: true,
      }))
    ) {
      return;
    }
    onClose();
  }

  // Trash: the whole day goes, once confirmed.
  async function clearDay() {
    const confirmed = await confirm({
      message: t.clearDayConfirm,
      confirmLabel: t.clearDay,
      cancelLabel: t.cancel,
      destructive: true,
    });
    if (confirmed) await onSave(emptyDayLog());
  }

  // In the Android app the sheet has a handle and closes when dragged down by
  // its top. The web keeps the plain sheet (a dialog on the desktop).
  const { sheetRef, handleProps } = useSheetDrag({
    enabled: IS_ANDROID_APP && !busy,
    onDismiss: () => {
      if (busy) return false;
      if (dirty) {
        // The sheet settles back while the question is open.
        void requestClose();
        return false;
      }
      onClose();
      return true;
    },
  });
  const requestCloseRef = useLatest(requestClose);
  useDialogFocus(sheetRef, open);

  useEffect(() => {
    if (!iso || open) return;
    if (prefersReducedMotion()) {
      onExited();
      return;
    }
    const timer = window.setTimeout(onExited, 450);
    return () => window.clearTimeout(timer);
  }, [iso, open, onExited]);

  useEffect(() => {
    if (!iso || busy) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") void requestCloseRef.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [iso, busy, requestCloseRef]);

  if (!iso) return null;

  const dateLabel = formatIsoUtc(iso, locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
  const moonInfo = lunarPhasesEnabled ? lunarDayInfo(iso) : null;
  const moonLabel = moonInfo ? moonPhaseText(moonInfo, t) : null;
  const hasData = !isEmptyDayLog(draft);
  const hadData = Boolean(log && !isEmptyDayLog(log));

  function toggleFlow(value: FlowLevel) {
    setDraft((current) => ({
      ...current,
      flow: current.flow === value ? undefined : value,
    }));
  }

  function toggleMucus(value: CervicalMucus) {
    setDraft((current) => ({
      ...current,
      cervicalMucus: current.cervicalMucus === value ? undefined : value,
    }));
  }

  /** Reads `text` as a temperature in `unit` into the draft; text that is not one leaves the draft as it was. */
  function readBbt(text: string, unit: TemperatureUnit) {
    const parsed = parseTemperatureInput(text, unit);
    if (parsed.kind === "invalid") return;
    setDraft((current) => {
      const next = { ...current };
      if (parsed.kind === "ok") next.bbt = parsed.celsius;
      else delete next.bbt;
      return next;
    });
  }

  function typeBbt(text: string) {
    setBbtText(text);
    readBbt(text, temperatureUnit);
  }

  // Only typing changes the reading. The switch shows the same reading in the
  // other unit: converting the text back and forth would move it by a rounding
  // step and mark the day as edited.
  function switchUnit(unit: TemperatureUnit) {
    if (unit === temperatureUnit) return;
    if (bbtInvalid) readBbt(bbtText, unit);
    else setBbtText(temperatureInputText(draft.bbt, unit));
    onTemperatureUnit?.(unit);
  }

  function toggleSymptom(id: SymptomId) {
    setDraft((current) => ({
      ...current,
      symptoms: toggleLoggedSymptom(current.symptoms, id, catalog),
    }));
  }

  function toggleFavorite(id: SymptomId) {
    const next = toggleFavoriteSymptom(favoriteSymptomIds, id, catalog);
    void onUpdateSymptomPreferences(next, customSymptoms);
  }

  function createCustomSymptom(
    label: string,
    emoji: string,
    category: CustomSymptomCategory,
  ) {
    const definition: CustomSymptomDefinition = {
      id: createCustomSymptomId(),
      label,
      emoji,
      category,
    };
    setDraft((current) => ({
      ...current,
      symptoms: { ...current.symptoms, [definition.id]: "present" },
    }));
    void onUpdateSymptomPreferences(favoriteSymptomIds, [...customSymptoms, definition]);
  }

  // A custom symptom is removed from every day it was logged on: confirm first.
  async function deleteCustomSymptom(id: SymptomId) {
    if (!isCustomSymptomId(id)) return;
    const item = catalog.find((entry) => entry.id === id);
    const confirmed = await confirm({
      message: t.deleteCustomSymptomConfirm.replace("{name}", item ? symptomLabel(item, t) : ""),
      confirmLabel: t.deleteAction,
      cancelLabel: t.cancel,
      destructive: true,
    });
    if (!confirmed) return;
    const next = removeCustomSymptom(id, {
      customSymptoms,
      favoriteSymptomIds,
      symptoms: draft.symptoms,
    });
    setDraft((current) => ({ ...current, symptoms: next.symptoms }));
    void onUpdateSymptomPreferences(next.favoriteSymptomIds, next.customSymptoms);
  }

  // In <body>: on the desktop the calendar sits in a sticky column, whose own
  // stacking context would keep the sheet under the Patterns column.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center desktop:items-center desktop:p-6">
      <button
        type="button"
        aria-label={t.close}
        onClick={() => void requestClose()}
        className={cn(
          "absolute inset-0 bg-foreground/30 backdrop-blur-[2px]",
          closing ? "animate-overlay-out" : "animate-overlay-in",
        )}
      />
      <div
        ref={sheetRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onAnimationEnd={(event) => {
          if (event.target !== event.currentTarget) return;
          if (closing) onExited();
        }}
        className={cn(
          "sheet-dialog relative flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-4xl bg-card shadow-2xl [scrollbar-gutter:stable] desktop:max-w-lg desktop:rounded-4xl outline-none",
          closing ? "animate-sheet-down" : "animate-sheet-up",
        )}
      >
        {/* The handle and the title row: drag them down to close the sheet (Android). */}
        <div {...handleProps} className={IS_ANDROID_APP ? "touch-none select-none" : undefined}>
          {IS_ANDROID_APP ? (
            <div aria-hidden className="mx-auto mt-2.5 h-1 w-9 rounded-full bg-muted-foreground/30" />
          ) : null}
          <div
            className={cn(
              "flex items-start justify-between gap-3 px-5 pb-3 min-[360px]:px-6",
              IS_ANDROID_APP ? "pt-2.5" : "pt-5",
            )}
          >
            <div className="flex min-w-0 items-start gap-2">
              {view === "more" ? (
                <button
                  type="button"
                  onClick={() => setView("quick")}
                  disabled={busy}
                  aria-label={t.backToQuickSymptoms}
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-transform active:scale-90"
                >
                  <ArrowLeft className="size-5" aria-hidden />
                </button>
              ) : null}
              <div className="min-w-0">
                {view === "more" ? (
                  <>
                    <p
                      id={titleId}
                      className="font-serif text-xl leading-tight text-card-foreground capitalize text-balance desktop:normal-case desktop:first-letter:uppercase"
                    >
                      {t.moreSymptoms}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm text-muted-foreground">{dateLabel}</p>
                      {moonInfo && moonLabel ? <MoonPhaseLine info={moonInfo} label={moonLabel} /> : null}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p
                        id={titleId}
                        className="font-serif text-xl leading-tight text-card-foreground capitalize text-balance desktop:normal-case desktop:first-letter:uppercase"
                      >
                        {dateLabel}
                      </p>
                      {/* A future day shows its moon large in the body instead. */}
                      {moonInfo && moonLabel && !future ? <MoonPhaseLine info={moonInfo} label={moonLabel} /> : null}
                    </div>
                    <p className="text-sm text-muted-foreground">{future ? t.futureDay : t.howFeeling}</p>
                    {pregnancy?.past ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {t.pastPregnancyRange
                          .replace("{start}", formatIsoUtc(pregnancy.past.start, locale, { day: "numeric", month: "long" }))
                          .replace("{end}", formatIsoUtc(pregnancy.past.end, locale, { day: "numeric", month: "long" }))}
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void requestClose()}
              disabled={busy}
              aria-label={t.close}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-transform active:scale-90"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-2 min-[360px]:px-6">
          {future ? (
            moonInfo ? <FutureDayMoon info={moonInfo} t={t} /> : null
          ) : view === "quick" ? (
            <>
          <Section title={t.dayNote} icon={<PenLine className="size-4 text-primary" />}>
            <Textarea
              value={draft.note ?? ""}
              maxLength={MAX_DAILY_NOTE_LENGTH}
              disabled={busy}
              readOnly={readOnly}
              placeholder={t.dayNotePlaceholder}
              aria-label={t.dayNote}
              onChange={(event) => {
                const next = event.target.value.slice(0, MAX_DAILY_NOTE_LENGTH);
                setDraft((current) => ({
                  ...current,
                  note: next || undefined,
                }));
              }}
              className="min-h-24 resize-none"
            />
            <p className="mt-1.5 text-right text-xs text-muted-foreground">
              {t.dayNoteCount.replace("{count}", String((draft.note ?? "").length))}
            </p>
          </Section>

          <Section
            title={pregnancy?.bleed.kind === "pregnancy" ? t.bleedingSectionTitle : t.flow}
            icon={<Droplet className="size-4 text-bleed" />}
          >
            <div className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-4">
              {FLOW_LEVELS.map((level) => {
                const active = draft.flow === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    disabled={locked}
                    onClick={() => toggleFlow(level)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 transition-all active:scale-95",
                      active
                        ? "border-bleed bg-bleed text-bleed-foreground shadow-sm"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    <span className="flex gap-0.5">
                      {Array.from({ length: 3 }).map((_, index) => (
                        <Droplet
                          key={index}
                          className={cn(
                            "size-3.5",
                            index < FLOW_DOTS[level]
                              ? active
                                ? "fill-bleed-foreground text-bleed-foreground"
                                : "fill-bleed text-bleed"
                              : "opacity-25",
                          )}
                        />
                      ))}
                    </span>
                    <span className="text-xs font-semibold">{t[FLOW_LABELS[level]]}</span>
                  </button>
                );
              })}
            </div>
            {pregnancy?.bleed.kind === "pregnancy" ? (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {t.bleedingDuringPregnancyHint}{" "}
                <Link href="/learn/healthy-pregnancy" className="font-semibold text-primary underline-offset-4 hover:underline">
                  {t.bleedingDuringPregnancyLink}
                </Link>
              </p>
            ) : pregnancy?.bleed.kind === "afterEnd" ? (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.bleedingAfterEndHint}</p>
            ) : (
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.flowPeriodHint}</p>
            )}
            {pregnancy?.bleed.kind === "ask" && draft.flow ? (
              <div className="mt-3 rounded-2xl bg-muted/60 p-3">
                <p className="text-sm font-semibold text-card-foreground">{t.periodBackQuestion}</p>
                <div className="mt-2 flex gap-2">
                  {(["period", "notPeriod"] as const).map((answer) => {
                    const bleed = pregnancy.bleed;
                    const current = bleed.kind === "ask" ? (bleed.answer ?? "period") : "period";
                    return (
                      <button
                        key={answer}
                        type="button"
                        aria-pressed={current === answer}
                        disabled={locked}
                        onClick={() => pregnancy.onAnswerBleed(answer)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                          current === answer ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-card-foreground",
                        )}
                      >
                        {answer === "period" ? t.periodBackYes : t.periodBackNotYet}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </Section>

          <Section title={t.cervicalMucus} icon={<Sparkles className="size-4 text-fertile" />}>
            <div className="grid grid-cols-2 gap-2">
              {MUCUS_LEVELS.map((level) => {
                const active = draft.cervicalMucus === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    disabled={locked}
                    onClick={() => toggleMucus(level)}
                    className={cn(
                      "flex flex-col items-start rounded-2xl border-2 px-3 py-2.5 text-left transition-all active:scale-95",
                      active
                        ? "border-fertile bg-fertile/15 text-fertile-foreground"
                        : "border-border bg-background text-muted-foreground",
                    )}
                  >
                    <span className="text-sm font-semibold text-card-foreground">{t[MUCUS_LABELS[level]]}</span>
                    <span className="text-xs text-muted-foreground">{t[MUCUS_HINTS[level]]}</span>
                  </button>
                );
              })}
            </div>
          </Section>

          {showTemperature ? (
            <Section title={t.temperatureSection} icon={<Thermometer className="size-4 text-primary" />}>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    enterKeyHint="done"
                    value={bbtText}
                    disabled={locked}
                    aria-label={t.temperatureFieldLabel.replace("{unit}", unitSymbol(temperatureUnit))}
                    aria-invalid={bbtInvalid}
                    aria-describedby={bbtHintId}
                    onChange={(event) => typeBbt(event.target.value)}
                    className="pr-11"
                  />
                  {bbtText && !locked ? (
                    <button
                      type="button"
                      onClick={() => typeBbt("")}
                      aria-label={t.temperatureClear}
                      className="absolute top-1/2 right-1 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  ) : null}
                </div>
                {onTemperatureUnit ? (
                  <div
                    role="group"
                    aria-label={t.temperatureUnitLabel}
                    className="flex shrink-0 rounded-2xl border-2 border-border p-0.5"
                  >
                    {TEMPERATURE_UNITS.map((unit) => (
                      <button
                        key={unit}
                        type="button"
                        aria-pressed={temperatureUnit === unit}
                        disabled={busy}
                        onClick={() => switchUnit(unit)}
                        className={cn(
                          "min-w-11 rounded-xl px-2.5 py-2 text-sm font-bold transition-colors",
                          temperatureUnit === unit ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                        )}
                      >
                        {unitSymbol(unit)}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="shrink-0 text-sm font-bold text-muted-foreground">{unitSymbol(temperatureUnit)}</span>
                )}
              </div>
              <p id={bbtHintId} className={cn("mt-1.5 text-xs", bbtInvalid ? "text-destructive" : "text-muted-foreground")}>
                {bbtInvalid
                  ? t.temperatureInvalid
                      .replace("{min}", formatTemperature(MIN_BBT_CELSIUS, temperatureUnit, locale, 1))
                      .replace("{max}", formatTemperature(MAX_BBT_CELSIUS, temperatureUnit, locale, 1))
                      .replace("{unit}", unitSymbol(temperatureUnit))
                  : t.temperatureHint}
              </p>
            </Section>
          ) : null}

          <Section title={t.symptoms}>
            {quick.lead.length > 0 ? (
              <div className="mb-3 flex flex-wrap gap-2">
                {quick.lead.map((item) => (
                  <SymptomChip
                    key={item.id}
                    item={item}
                    active={Boolean(draft.symptoms[item.id])}
                    favorite={favoriteSymptomIds.includes(item.id)}
                    disabled={locked}
                    t={t}
                    onToggle={() => toggleSymptom(item.id)}
                  />
                ))}
              </div>
            ) : null}
            {pregnancyDay?.goingOn ? (
              // One quiet line while the pregnancy goes on, never on the days of
              // one that ended. "When to call" opens in place: no page change,
              // so an unsaved day is not lost.
              <div className="mb-3 rounded-2xl bg-muted/60 px-3 py-2.5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {t.pregnancySafetyLine}{" "}
                  <button
                    type="button"
                    aria-expanded={callOpen}
                    aria-controls={callId}
                    onClick={() => setCallOpen((current) => !current)}
                    className="inline-flex items-center gap-0.5 font-semibold text-primary underline-offset-4 hover:underline"
                  >
                    {t.pregnancySafetyLink}
                    <ChevronDown className={cn("size-3.5 transition-transform", callOpen && "rotate-180")} aria-hidden />
                  </button>
                </p>
                {callOpen ? (
                  <div id={callId} className="mt-2.5 flex flex-col gap-1.5 border-t border-border pt-2.5">
                    {callLang !== locale ? (
                      <Badge className="self-start">{callLang === "es" ? t.learnSpanishOnly : t.learnEnglishOnly}</Badge>
                    ) : null}
                    <p className="text-sm font-semibold text-card-foreground">{callCopy.callLabel}</p>
                    <p className="text-sm leading-relaxed text-card-foreground text-pretty">{callCopy.callBody}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground text-pretty">{callCopy.callEmergency}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              {quick.rest.map((item) => (
                <SymptomChip
                  key={item.id}
                  item={item}
                  active={Boolean(draft.symptoms[item.id])}
                  favorite={favoriteSymptomIds.includes(item.id)}
                  disabled={locked}
                  t={t}
                  onToggle={() => toggleSymptom(item.id)}
                />
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => setView("more")}
              className="mt-3 flex w-full items-center justify-between rounded-2xl bg-muted px-4 py-3 text-sm font-semibold text-card-foreground transition-transform active:scale-[0.98]"
            >
              {t.moreSymptoms}
              <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
            </button>
            {draft.symptoms.pregnancyTestPositive && pregnancy?.test === "offer" && pregnancy.onStartPregnancy ? (
              <button
                type="button"
                onClick={pregnancy.onStartPregnancy}
                className="mt-3 text-xs font-semibold text-primary underline underline-offset-4"
              >
                {t.pregnancyOfferFromTest}
              </button>
            ) : null}
            {draft.symptoms.pregnancyTestPositive && pregnancy?.test === "recentEnd" ? (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.pregnancyTestAfterEnd}</p>
            ) : null}
          </Section>
            </>
          ) : (
            <MoreSymptomsView
              catalog={moreCatalog}
              categoryOrder={pregnancyDay ? PREGNANCY_CATEGORY_ORDER : undefined}
              selected={draft.symptoms}
              favorites={favoriteSymptomIds}
              disabled={locked}
              t={t}
              onToggle={toggleSymptom}
              onToggleFavorite={toggleFavorite}
              onCreateCustom={readOnly ? undefined : createCustomSymptom}
              onDeleteCustom={readOnly ? undefined : deleteCustomSymptom}
            />
          )}
        </div>

        <div className="flex items-center gap-3 border-t border-border bg-card px-5 py-4 min-[360px]:px-6">
          {future ? (
            <p className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
              <CalendarClock className="size-4 shrink-0" aria-hidden />
              {t.futureDayHint}
            </p>
          ) : readOnly ? (
            <p className="flex flex-1 items-center gap-2 text-sm text-muted-foreground">
              {readOnlyReason === "update" ? (
                <CircleArrowUp className="size-4 shrink-0" aria-hidden />
              ) : (
                <CloudOff className="size-4 shrink-0" aria-hidden />
              )}
              {readOnlyReason === "update" ? t.updateDayHint : t.offlineDayHint}
            </p>
          ) : (
            <>
              {hadData ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void clearDay()}
                  className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted text-muted-foreground transition-transform active:scale-90"
                  aria-label={t.clearDay}
                >
                  <Trash2 className="size-5" />
                </button>
              ) : null}
              <button
                type="button"
                disabled={busy || bbtInvalid}
                onClick={() => void onSave(hasData ? draft : emptyDayLog())}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-primary py-3.5 text-base font-semibold text-primary-foreground shadow-sm transition-transform active:scale-[0.98]"
              >
                <Check className="size-5" />
                {saving ? t.saving : t.saveEntry}
              </button>
            </>
          )}
        </div>
        {error ? <p role="alert" className="px-5 pb-4 text-sm text-destructive min-[360px]:px-6">{error}</p> : null}
      </div>
      {confirmDialog}
    </div>,
    document.body,
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="py-3">
      <div className="mb-2.5 flex items-center gap-1.5">
        {icon}
        <h3 className="text-sm font-bold tracking-wide text-card-foreground uppercase">{title}</h3>
      </div>
      {children}
    </div>
  );
}
