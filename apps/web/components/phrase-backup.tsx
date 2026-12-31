// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useState, type ButtonHTMLAttributes } from "react";
import { Check, Copy, Download, QrCode, type LucideIcon } from "lucide-react";

import { SaveInManager } from "@/components/password-manager";
import { PhraseQrCode } from "@/components/phrase-qr-code";
import type { SaveOutcome } from "@/components/save-file-dialog";
import { Button } from "@/components/ui/button";
import { phraseEntry } from "@/lib/client/password-manager";
import { copyPhrase } from "@/lib/client/phrase-clipboard";
import { reveal } from "@/lib/client/reveal";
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
 * app asks where the file should go. `tiles` is the sign-up's shorter version:
 * a tile for each way, and the QR code only once it is asked for.
 */
export function PhraseBackup({
  wallet,
  kind,
  t,
  onSave,
  tiles = false,
}: {
  wallet: Pick<Wallet, "mnemonic" | "pubkeyHash">;
  kind: string;
  t: Messages;
  onSave: (filename: string, body: string, type: string) => Promise<SaveOutcome>;
  tiles?: boolean;
}) {
  const { mnemonic } = wallet;
  // Per phrase: a new one starts as not copied.
  const [copiedPhrase, setCopiedPhrase] = useState<string | null>(null);
  const [saved, setSaved] = useState<"saved" | "failed" | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const words = mnemonic.split(" ");
  const copied = copiedPhrase === mnemonic;

  async function copy() {
    // Marked sensitive in the app, and cleared from the clipboard a minute later.
    // "Copied" only once it is: a browser may refuse the clipboard.
    try {
      await copyPhrase(mnemonic);
      setCopiedPhrase(mnemonic);
    } catch {
      setCopiedPhrase(null);
    }
  }

  async function save() {
    setSaved(null);
    try {
      // The browser and the share sheet show the result themselves.
      if ((await onSave(PHRASE_FILE, mnemonic, "text/plain")) === "saved") setSaved("saved");
    } catch {
      setSaved("failed");
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <ol className="grid grid-cols-2 gap-2 text-sm">
        {words.map((word, index) => (
          <li key={`${word}-${index}`} className="rounded-lg bg-secondary px-3 py-2">
            <span className="text-muted-foreground">{index + 1}.</span> {word}
          </li>
        ))}
      </ol>
      {tiles ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            <Tile icon={copied ? Check : Copy} onClick={() => void copy()}>
              {copied ? t.copied : t.copy}
            </Tile>
            <Tile icon={Download} onClick={() => void save()}>
              {t.download}
            </Tile>
            <Tile
              icon={QrCode}
              aria-label={t.backupQrLabel}
              aria-expanded={qrOpen}
              onClick={() => setQrOpen((open) => !open)}
            >
              QR
            </Tile>
          </div>
          {qrOpen ? (
            <div ref={reveal} className="flex flex-col items-center gap-2 py-1">
              <PhraseQrCode mnemonic={mnemonic} label={t.backupQrLabel} />
              <p className="text-center text-[0.8125rem] leading-normal text-muted-foreground">{t.backupQrWarning}</p>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <div className="flex flex-col items-center gap-2 py-1">
            <PhraseQrCode mnemonic={mnemonic} label={t.backupQrLabel} />
            <p className="text-center text-xs text-muted-foreground">{t.backupQrHint}</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="secondary" className="flex-1" onClick={() => void copy()}>
              {copied ? t.copied : t.copy}
            </Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => void save()}>
              {t.download}
            </Button>
          </div>
        </>
      )}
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

function Tile({ icon: Icon, children, ...props }: { icon: LucideIcon } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="flex min-h-19 min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-field px-1.5 py-2.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      {...props}
    >
      <Icon className="size-5.5 shrink-0" strokeWidth={1.8} aria-hidden />
      <span className="w-full text-center text-sm font-semibold leading-tight wrap-anywhere hyphens-auto">{children}</span>
    </button>
  );
}
