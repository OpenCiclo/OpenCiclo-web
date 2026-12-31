// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useId } from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";

import { EntryPanel } from "@/components/entry/entry-shell";
import { cn } from "@/lib/utils";

/**
 * One way to start: a card that is a button all over. The title and the hint stay
 * outside the button, so they can be read, by eye and by screen readers, before
 * the consent makes it work; the button is named by the title.
 */
export function EntryOption({
  icon: Icon,
  title,
  hint,
  badge,
  primary = false,
  disabled,
  describedBy,
  onClick,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  badge?: string;
  primary?: boolean;
  disabled: boolean;
  /** What else describes the button: why it does not work yet. */
  describedBy?: string;
  onClick: () => void;
}) {
  const titleId = useId();
  const dim = cn("transition-opacity", disabled && "opacity-45");
  return (
    <EntryPanel className={cn("relative flex items-start gap-3.5 p-4.5 transition-transform", !disabled && "active:scale-[0.985]")}>
      <span
        aria-hidden
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full border",
          primary ? "border-transparent bg-primary text-primary-foreground" : "border-input",
          dim,
        )}
      >
        <Icon className="size-5" strokeWidth={1.7} />
      </span>
      <div className="min-w-0 flex-1">
        {badge ? <p className="text-xs font-bold text-primary">{badge}</p> : null}
        <h2 id={titleId} className="text-[1.0625rem] font-bold leading-snug">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-normal text-muted-foreground">{hint}</p>
      </div>
      <ChevronRight aria-hidden className={cn("size-5 shrink-0 self-center text-muted-foreground", dim)} />
      <button
        type="button"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        disabled={disabled}
        onClick={onClick}
        className="absolute inset-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring enabled:hover:bg-(--glass)/30"
      />
    </EntryPanel>
  );
}
