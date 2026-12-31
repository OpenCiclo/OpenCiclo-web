// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import type { ComponentProps } from "react";

import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCiclo } from "@/lib/client/ciclo-context";
import { cn } from "@/lib/utils";

type Named = { id: string; label: string };

/** A labelled field of an entry form, a little larger than the app's. `hideLabel`: the step's title already says it. */
export function EntryInput({
  id,
  label,
  hideLabel = false,
  ...props
}: Named & { hideLabel?: boolean } & Omit<ComponentProps<typeof Input>, "id" | "className">) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className={cn("font-bold", hideLabel && "sr-only")}>
        {label}
      </Label>
      <Input id={id} className="min-h-13 px-4 md:text-base" {...props} />
    </div>
  );
}

/** The same for a password or the 12-word phrase, with its show/hide button and, if it needs one, a few words under it. */
export function EntryPassword({
  id,
  label,
  hint,
  ...props
}: Named & { hint?: string } & Omit<ComponentProps<typeof PasswordInput>, "id" | "className" | "showLabel" | "hideLabel">) {
  const { t } = useCiclo();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="font-bold">
        {label}
      </Label>
      <PasswordInput
        id={id}
        className="min-h-13 pr-12 pl-4 md:text-base"
        showLabel={t.showPassword}
        hideLabel={t.hidePassword}
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-[0.8125rem] leading-normal text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
