// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useEffect, useLayoutEffect } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { ChevronLeft } from "lucide-react";

import { IS_IOS_APP } from "@/lib/app-target";
import { useCiclo } from "@/lib/client/ciclo-context";
import { showEntryLook } from "@/lib/client/entry-look";
import { Aurora } from "@/components/entry/aurora";
import { LivingMark } from "@/components/entry/living-mark";
import { cn } from "@/lib/utils";

/** Colours the phone's and the browser's own bars for an entry screen while one is up. */
export function useEntryChrome(): void {
  useLayoutEffect(() => showEntryLook(), []);
}

/**
 * iOS: at rest the light reaches the top of the screen, behind the clock. Once
 * something is scrolled up there, the strip of globals.css keeps it off the clock.
 */
function useScrolledStrip(): void {
  useEffect(() => {
    if (!IS_IOS_APP) return;
    const root = document.documentElement;
    const view = window.visualViewport;
    const follow = () => root.toggleAttribute("data-entry-scrolled", window.scrollY + (view?.offsetTop ?? 0) > 4);
    follow();
    window.addEventListener("scroll", follow, { passive: true });
    view?.addEventListener("scroll", follow);
    view?.addEventListener("resize", follow);
    return () => {
      window.removeEventListener("scroll", follow);
      view?.removeEventListener("scroll", follow);
      view?.removeEventListener("resize", follow);
      root.removeAttribute("data-entry-scrolled");
    };
  }, []);
}

/**
 * The page of the screens before a diary is open: the drifting light over the whole
 * window, one centred column, and the disclaimer at the end. The first screen draws
 * its own top; EntryStep adds the one of the others.
 */
export function EntryShell({
  children,
  className,
  still,
}: {
  children: ReactNode;
  className?: string;
  still?: boolean;
}) {
  const { t, wallet } = useCiclo();
  useEntryChrome();
  useScrolledStrip();
  return (
    <div className="entry-theme relative flex min-h-dvh w-full flex-col overflow-x-clip bg-background pt-(--safe-top) text-foreground desktop:min-h-[calc(100dvh-4rem)]">
      <Aurora still={still} />
      <main id="main-content" className={cn("relative mx-auto flex w-full max-w-md flex-1 flex-col px-5", className)}>
        {children}
      </main>
      <p
        className={cn(
          "relative mx-auto w-full max-w-md px-6 pt-6 text-center text-xs leading-normal text-pretty text-muted-foreground desktop:max-w-3xl",
          // The tab bar is up for the moment between signing in and the calendar.
          wallet ? "pb-28" : "pb-[calc(1rem+env(safe-area-inset-bottom))] desktop:pb-6",
        )}
      >
        {t.disclaimer}
      </p>
    </div>
  );
}

/**
 * A step of signing up or in: Back, the small logo, a title and what goes under it.
 * `stepKey` names the step, so the next one fades in instead of replacing it at once.
 */
export function EntryStep({
  title,
  body,
  stepKey,
  onBack,
  children,
}: {
  title: string;
  body?: ReactNode;
  stepKey?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  const { t } = useCiclo();
  return (
    <EntryShell className="px-4">
      <button
        type="button"
        onClick={onBack}
        className="absolute left-2 top-1.5 z-10 inline-flex min-h-11 items-center gap-0.5 rounded-full pl-1.5 pr-3 text-[0.9375rem] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ChevronLeft className="size-5" aria-hidden />
        {t.back}
      </button>
      <LivingMark className="mx-auto mt-7 size-20 desktop:mt-10 desktop:size-24" />
      <div key={stepKey} className="mt-14 flex animate-fade-up flex-col gap-5">
        <div className="flex flex-col gap-2 px-2 text-center">
          <h1 className="font-serif text-[2rem] leading-tight text-balance hyphens-auto">{title}</h1>
          {body ? <p className="text-[0.9375rem] leading-normal text-pretty text-muted-foreground">{body}</p> : null}
        </div>
        {children}
      </div>
    </EntryShell>
  );
}

/** A sheet of glass over the light, for forms and notices. */
export function EntryPanel({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("rounded-2xl border border-(--glass-edge) bg-card p-5 text-card-foreground", className)}
      {...props}
    />
  );
}
