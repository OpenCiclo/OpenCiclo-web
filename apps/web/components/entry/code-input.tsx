// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useState } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const LENGTH = 6;

/**
 * The 6-digit code as six boxes. They are only a drawing: one real field lies
 * over them, see-through, so pasting, the keyboard's suggested code and screen
 * readers work as in any other field.
 */
export function CodeInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (code: string) => void;
}) {
  const [focused, setFocused] = useState(false);
  const next = Math.min(value.length, LENGTH - 1);
  return (
    <div>
      <Label htmlFor={id} className="sr-only">
        {label}
      </Label>
      <div className="relative">
        <div aria-hidden className="grid grid-cols-6 gap-2">
          {Array.from({ length: LENGTH }, (_, index) => (
            <span
              key={index}
              className={cn(
                "flex h-14.5 items-center justify-center rounded-xl border border-input bg-field text-2xl font-bold tabular-nums",
                focused && index === next && "outline-2 outline-ring",
              )}
            >
              {value[index]}
            </span>
          ))}
        </div>
        <input
          id={id}
          name="one-time-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          minLength={LENGTH}
          pattern="[0-9]{6}"
          value={value}
          // No maxLength: it would cut a code pasted with spaces before they are taken out.
          onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, LENGTH))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSelect={(event) => {
            // The boxes show no caret: typing always goes on at the end. A whole selection stays, to replace the code.
            const field = event.currentTarget;
            const end = field.value.length;
            if (field.selectionStart === field.selectionEnd && field.selectionStart !== end) field.setSelectionRange(end, end);
          }}
          className="absolute inset-0 size-full bg-transparent text-center text-base text-transparent caret-transparent outline-none selection:bg-transparent"
          style={{ outline: "none" }}
        />
      </div>
    </div>
  );
}
