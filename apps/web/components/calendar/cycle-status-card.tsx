// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useCallback, useRef, useState } from "react";
import { Info } from "lucide-react";

import { ForecastInfoDialog } from "@/components/calendar/forecast-info-dialog";
import { CycleDayCard, dueCardModel, PhaseCard, phaseCardModel } from "@/components/calendar/phase-card";
import { DueDetails, PhaseDetails, PhaseDetailsWide } from "@/components/calendar/phase-details";
import { SeasonGuideOverlay, type SeasonOriginRect } from "@/components/calendar/season-guide-overlay";
import { SeasonDecor } from "@/components/calendar/season-scene";
import { PregnancyCard } from "@/components/pregnancy/pregnancy-card";
import { usePregnancyFlows } from "@/components/pregnancy/pregnancy-flows";
import { ResumingCard } from "@/components/pregnancy/resuming-card";
import { PREGNANCY_AVAILABLE } from "@/lib/features";
import {
  isPeriodDueOrOverdue,
  phaseBody,
  phaseLabel,
  phaseSeason,
  type CycleOverview,
  type CyclePhase,
  type CycleSeason,
} from "@/lib/cycle/phases";
import { initialProbabilityLabel, periodTimingChip } from "@/lib/cycle/period-timing";
import { showsPeriodDue } from "@/lib/cycle/phase-timeline";
import type { Locale, Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const SEASON_LABELS: Record<CycleSeason, keyof Messages> = {
  winter: "seasonWinter",
  spring: "seasonSpring",
  summer: "seasonSummer",
  fall: "seasonFall",
};

export function CycleStatusCard({
  overview,
  today,
  locale,
  t,
  visualSeasons,
}: {
  overview: CycleOverview;
  today: string;
  locale: Locale;
  t: Messages;
  visualSeasons: boolean;
}) {
  const phase = overview.currentPhase;
  const flows = usePregnancyFlows();

  // A pregnancy comes first: its own card instead of any phase or expected period.
  const pregnancy = overview.pregnancy;
  if (pregnancy.kind === "active") {
    return (
      <PregnancyCard
        record={pregnancy.record}
        today={today}
        locale={locale}
        t={t}
        onChangeDates={() => flows.openChange(pregnancy.record.id)}
        onEnd={() => flows.openEnd(pregnancy.record.id)}
      />
    );
  }
  // After it ended and until her period comes back: a quiet card, never "late".
  if (pregnancy.kind === "resuming" && pregnancy.record.end) {
    return <ResumingCard outcome={pregnancy.record.end.outcome} t={t} />;
  }

  // The hidden inner-seasons look keeps its own card and guide (VISUAL_SEASONS_AVAILABLE).
  if (phase && visualSeasons) {
    const observed = phase.source === "observed";
    const initialProbability =
      !observed &&
      overview.nextPeriodInDays !== null &&
      overview.nextPeriodInDays <= 0 &&
      overview.initialStartProbability !== null
        ? initialProbabilityLabel(overview.initialStartProbability, t)
        : null;
    return (
      <PhaseStatusCard
        cycleDay={phase.cycleDay}
        initialProbability={initialProbability}
        locale={locale}
        nextChip={periodTimingChip(overview.nextPeriodInDays, observed, t)}
        phaseName={phase.phase}
        season={phaseSeason(phase.phase)}
        sourceEstimated={!observed}
        t={t}
        visualSeasons={visualSeasons}
      />
    );
  }

  // The expected period, once its most likely day has come (before any phase).
  const dueModel = showsPeriodDue(overview) || isPeriodDueOrOverdue(overview) ? dueCardModel(overview, t) : null;
  if (dueModel) {
    return (
      <PhaseCard
        model={dueModel}
        t={t}
        details={(howEstimated) => (
          <DueDetails
            overview={overview}
            timeline={dueModel.timeline}
            day={dueModel.day}
            today={today}
            locale={locale}
            t={t}
            onHowEstimated={howEstimated}
            onPregnant={PREGNANCY_AVAILABLE ? flows.openStart : undefined}
          />
        )}
      />
    );
  }

  const phaseModel = phaseCardModel(overview, t);
  if (phaseModel) {
    return (
      <PhaseCard
        model={phaseModel}
        t={t}
        details={(howEstimated) => (
          <PhaseDetails
            overview={overview}
            timeline={phaseModel.timeline}
            phase={phaseModel.phase}
            day={phaseModel.day}
            locale={locale}
            t={t}
            onHowEstimated={howEstimated}
          />
        )}
        wideDetails={(howEstimated, header) => (
          <PhaseDetailsWide
            header={header}
            overview={overview}
            timeline={phaseModel.timeline}
            phase={phaseModel.phase}
            day={phaseModel.day}
            locale={locale}
            t={t}
            onHowEstimated={howEstimated}
          />
        )}
      />
    );
  }

  if (overview.currentCycleDay === null) return null;
  return <CycleDayCard day={overview.currentCycleDay} t={t} />;
}

function PhaseStatusCard({
  cycleDay,
  initialProbability,
  locale,
  nextChip,
  phaseName,
  season,
  sourceEstimated,
  t,
  visualSeasons,
}: {
  cycleDay: number;
  initialProbability: string | null;
  locale: Locale;
  nextChip: string | null;
  phaseName: CyclePhase;
  season: CycleSeason;
  sourceEstimated: boolean;
  t: Messages;
  visualSeasons: boolean;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const infoButtonRef = useRef<HTMLButtonElement>(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [origin, setOrigin] = useState<SeasonOriginRect | null>(null);
  const seasonName = String(t[SEASON_LABELS[season]]);
  const overlayVisible = visualSeasons && origin !== null && (guideOpen || closing);

  const closeGuide = useCallback(() => {
    if (!guideOpen || closing) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setGuideOpen(false);
      setClosing(false);
      setOrigin(null);
      openButtonRef.current?.focus();
      return;
    }
    setClosing(true);
  }, [closing, guideOpen]);

  const closeInfo = useCallback(() => {
    setInfoOpen(false);
    infoButtonRef.current?.focus();
  }, []);

  function openGuide() {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    setOrigin({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
    setClosing(false);
    setGuideOpen(true);
  }

  return (
    <>
      <section
        ref={cardRef}
        className={cn(
          "animate-fade-up relative isolate overflow-hidden rounded-3xl p-5 text-primary-foreground shadow-sm",
          visualSeasons ? `cycle-season-card season-${season}` : "bg-primary",
          overlayVisible ? "invisible" : null,
        )}
        style={{ animationDelay: "60ms" }}
      >
        {visualSeasons ? <SeasonDecor season={season} /> : <StatusDecor />}
        <div className="relative z-10">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium opacity-90">
              {t.cycleDay.replace("{day}", String(cycleDay))}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                ref={infoButtonRef}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setInfoOpen(true);
                }}
                aria-expanded={infoOpen}
                aria-haspopup="dialog"
                aria-label={t.forecastInfoOpen}
                className="flex size-7 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm transition-transform active:scale-90"
              >
                <Info className="size-3.5" aria-hidden />
              </button>
              {visualSeasons ? (
                <button
                  ref={openButtonRef}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    openGuide();
                  }}
                  aria-expanded={guideOpen}
                  aria-haspopup="dialog"
                  aria-label={t.seasonGuideOpen.replace("{season}", seasonName)}
                  className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm transition-transform active:scale-90"
                >
                  {seasonName}
                </button>
              ) : null}
            </div>
          </div>
          <p className="mt-1 font-serif text-2xl">
            {phaseLabel(phaseName, t)}
            {sourceEstimated ? (
              <span className="ml-2 align-middle font-sans text-sm font-medium opacity-80">
                · {t.phaseEstimated}
              </span>
            ) : null}
          </p>
          <p className="mt-1.5 max-w-[18rem] text-sm leading-relaxed text-pretty opacity-90">
            {phaseBody(phaseName, t)}
          </p>
          {nextChip ? (
            <p className="mt-3 inline-flex items-center rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold">
              {nextChip}
            </p>
          ) : null}
          {initialProbability ? (
            <p className="mt-2 max-w-[18rem] text-sm leading-relaxed text-pretty opacity-90">
              {initialProbability}
            </p>
          ) : null}
        </div>
      </section>
      {infoOpen ? <ForecastInfoDialog t={t} onClose={closeInfo} /> : null}
      {overlayVisible && origin ? (
        <SeasonGuideOverlay
          origin={origin}
          closing={closing}
          season={season}
          phase={phaseName}
          sourceEstimated={sourceEstimated}
          cycleDay={cycleDay}
          nextChip={nextChip}
          initialProbability={initialProbability}
          locale={locale}
          t={t}
          onClose={closeGuide}
          onClosed={() => {
            setGuideOpen(false);
            setClosing(false);
            setOrigin(null);
            openButtonRef.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

function StatusDecor() {
  return (
    <>
      <div className="absolute -right-8 -top-10 size-36 rounded-full bg-primary-foreground/10" />
      <div className="absolute -right-2 top-12 size-20 rounded-full bg-primary-foreground/10" />
    </>
  );
}
