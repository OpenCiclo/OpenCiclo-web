// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { managerProblemText, usePasswordManager, type SavedEntry } from "@/lib/client/password-manager";
import type { Messages } from "@/lib/i18n";

/**
 * Next to the 12 words: a button of its own that hands them to the phone's
 * password manager. Optional, and it says what that means. Shows nothing where
 * the app cannot do it (usePasswordManager).
 */
export function SaveInManager({ entry, t }: { entry: SavedEntry; t: Messages }) {
  const manager = usePasswordManager();
  const [busy, setBusy] = useState(false);
  // Per entry: another phrase starts as not saved.
  const [saved, setSaved] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  if (!manager) return null;

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="outline"
        className="h-auto w-full gap-2 py-2"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setProblem(null);
          const failure = await manager.save(entry);
          setBusy(false);
          if (failure) setProblem(managerProblemText(failure, "save", t));
          else setSaved(entry.password);
        }}
      >
        <KeyRound className="size-4.5 shrink-0" strokeWidth={1.8} aria-hidden />
        {t.managerSave}
      </Button>
      <p className="text-xs leading-normal text-muted-foreground">{t.managerSaveHint}</p>
      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      ) : saved === entry.password ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t.managerSaved}
        </p>
      ) : null}
    </div>
  );
}

/** Next to a new password: a box, off until the person ticks it. The form saves after the account has taken the password. */
export function SaveInManagerOption({
  id,
  checked,
  onChange,
  t,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  t: Messages;
}) {
  if (!usePasswordManager()) return null;
  return (
    <label htmlFor={id} className="flex items-start gap-3 py-1 text-[0.9375rem] font-semibold">
      <input
        id={id}
        type="checkbox"
        className="mt-px size-5.5 shrink-0"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        {t.managerSave}
        <span className="mt-0.5 block text-[0.8125rem] font-normal leading-normal text-muted-foreground">
          {t.managerSavePasswordHint}
        </span>
      </span>
    </label>
  );
}
