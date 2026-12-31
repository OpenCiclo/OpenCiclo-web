// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useState } from "react";

import { SaveInManager } from "@/components/password-manager";
import { PhraseQrCode } from "@/components/phrase-qr-code";
import type { SaveOutcome } from "@/components/save-file-dialog";
import { Button } from "@/components/ui/button";
import { phraseEntry } from "@/lib/client/password-manager";
import { copyPhrase } from "@/lib/client/phrase-clipboard";
import type { Wallet } from "@/lib/crypto/wallet";
import type { Messages } from "@/lib/i18n";

/** The name of the phrase backup file, the same wherever it is saved from. */
export const PHRASE_FILE = "ciclo-recovery-phrase.txt";

/**
 * The 12-word phrase to keep: the words in order, its QR code, and the ways to
 * take it away (copy, save as a file, and in the Android app the phone's
 * password manager). The sign-up shows it once; Settings shows it again behind
 * "Show the phrase". `kind` says what the phrase opens, for its name in the
 * password manager. `onSave` is the screen's own `useSaveFile`, so the Android
 * app asks where the file should go.
 */
export function PhraseBackup({
  wallet,
  kind,
  t,
  onSave,
}: {
  wallet: Pick<Wallet, "mnemonic" | "pubkeyHash">;
  kind: string;
  t: Messages;
  onSave: (filename: string, body: string, type: string) => Promise<SaveOutcome>;
}) {
  const { mnemonic } = wallet;
  // Per phrase: a new one starts as not copied.
  const [copiedPhrase, setCopiedPhrase] = useState<string | null>(null);
  const [saved, setSaved] = useState<"saved" | "failed" | null>(null);
  const words = mnemonic.split(" ");
  return (
    <div className="flex flex-col gap-3">
      <ol className="grid grid-cols-2 gap-2 text-sm">
        {words.map((word, index) => (
          <li key={`${word}-${index}`} className="rounded-lg bg-secondary px-3 py-2">
            <span className="text-muted-foreground">{index + 1}.</span> {word}
          </li>
        ))}
      </ol>
      <div className="flex flex-col items-center gap-2 py-1">
        <PhraseQrCode mnemonic={mnemonic} label={t.backupQrLabel} />
        <p className="text-center text-xs text-muted-foreground">{t.backupQrHint}</p>
      </div>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          onClick={async () => {
            // Marked sensitive in the app, and cleared from the clipboard a minute later.
            // "Copied" only once it is: a browser may refuse the clipboard.
            try {
              await copyPhrase(mnemonic);
              setCopiedPhrase(mnemonic);
            } catch {
              setCopiedPhrase(null);
            }
          }}
        >
          {copiedPhrase === mnemonic ? t.copied : t.copy}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={async () => {
            setSaved(null);
            try {
              // The browser and the share sheet show the result themselves.
              if ((await onSave(PHRASE_FILE, mnemonic, "text/plain")) === "saved") setSaved("saved");
            } catch {
              setSaved("failed");
            }
          }}
        >
          {t.download}
        </Button>
      </div>
      {saved === "failed" ? (
        <p role="alert" className="text-sm text-destructive">
          {t.errorGeneric}
        </p>
      ) : saved === "saved" ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t.exportSaved}
        </p>
      ) : null}
      <SaveInManager entry={phraseEntry(kind, wallet)} t={t} />
    </div>
  );
}
