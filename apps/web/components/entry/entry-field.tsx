// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import type { ComponentProps } from "react";

import { Input, PasswordInput } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCiclo } from "@/lib/client/ciclo-context";

type Named = { id: string; label: string };

/** A labelled field of an entry form, a little larger than the app's. */
export function EntryInput({ id, label, ...props }: Named & Omit<ComponentProps<typeof Input>, "id" | "className">) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id} className="font-bold">
        {label}
      </Label>
      <Input id={id} className="min-h-13 px-4 md:text-base" {...props} />
    </div>
  );
}

/** The same for a password or the 12-word phrase, with its show/hide button. */
export function EntryPassword({
  id,
  label,
  ...props
}: Named & Omit<ComponentProps<typeof PasswordInput>, "id" | "className" | "showLabel" | "hideLabel">) {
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
        {...props}
      />
    </div>
  );
}
