"use client";

import { useState } from "react";
import { KeyRound } from "lucide-react";

import { IS_NATIVE_APP } from "@/lib/app-target";
import { storeBrowserPassword } from "@/lib/client/credentials";
import type { Messages } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input, PasswordInput } from "@/components/ui/input";

export function SavePhraseForm({
  mnemonic,
  t,
  quiet = false,
}: {
  mnemonic: string;
  t: Messages;
  /** Next to a main button of the screen's own (sign-up): only a button until it is pressed. */
  quiet?: boolean;
}) {
  const [askName, setAskName] = useState(false);
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // The Android WebView has no password store to hand the phrase to: the app
  // offers copying, the share sheet and the QR instead.
  if (IS_NATIVE_APP) return null;
  if (quiet && !askName) {
    return (
      <Button type="button" variant="outline" className="h-auto w-full gap-2 py-2" onClick={() => setAskName(true)}>
        <KeyRound className="size-4.5 shrink-0" strokeWidth={1.8} aria-hidden />
        {t.saveInBrowser}
      </Button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3"
      autoComplete="on"
      onSubmit={(event) => {
        event.preventDefault();
        if (!askName) {
          setAskName(true);
          setMessage(null);
          return;
        }
        const id = username.trim();
        if (!id) return;
        setBusy(true);
        void storeBrowserPassword(id, mnemonic).finally(() => {
          setMessage(t.savedInBrowser);
          setBusy(false);
        });
      }}
    >
      {askName ? (
        <>
          <Label htmlFor="ciclo-phrase-username">{t.passwordManagerAccount}</Label>
          <Input
            id="ciclo-phrase-username"
            name="username"
            type="text"
            autoComplete="username"
            required
            autoFocus={quiet}
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </>
      ) : null}
      <Label htmlFor="ciclo-phrase-password">{t.phrase}</Label>
      <PasswordInput
        id="ciclo-phrase-password"
        name="password"
        autoComplete="new-password"
        defaultValue={mnemonic}
        showLabel={t.showPassword}
        hideLabel={t.hidePassword}
      />
      <p className="text-xs text-muted-foreground">{t.savePhraseInBrowserHint}</p>
      {message ? <p className="text-sm">{message}</p> : null}
      <Button type="submit" variant={quiet ? "outline" : "default"} disabled={busy}>
        {t.saveInBrowser}
      </Button>
    </form>
  );
}
