// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useId } from "react";
import { ChevronRight } from "lucide-react";

import { EntryPanel } from "@/components/entry/entry-shell";
import { OptionPicture } from "@/components/entry/option-picture";
import type { SignupMethod } from "@/lib/client/signup-consent";

/**
 * One way to start: a card that is a button all over, with a picture, a title
 * and a few words. The button is named by the title alone, and described by the rest.
 */
export function EntryOption({
  method,
  title,
  hint,
  badge,
  onClick,
}: {
  method: SignupMethod;
  title: string;
  hint: string;
  badge?: string;
  onClick: () => void;
}) {
  const titleId = useId();
  const hintId = useId();
  return (
    <EntryPanel className="relative flex min-h-26 items-center gap-4 py-4 pr-3 pl-4 transition-transform active:scale-[0.985]">
      <OptionPicture method={method} />
      <div className="min-w-0 flex-1">
        {badge ? <p className="text-xs font-bold text-(--ring)">{badge}</p> : null}
        <h2 id={titleId} className="text-[1.0625rem] font-bold leading-snug">
          {title}
        </h2>
        <p id={hintId} className="mt-0.5 text-sm leading-snug text-muted-foreground">
          {hint}
        </p>
      </div>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
      <button
        type="button"
        aria-labelledby={titleId}
        aria-describedby={hintId}
        onClick={onClick}
        className="absolute inset-0 rounded-2xl hover:bg-(--glass)/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    </EntryPanel>
  );
}
