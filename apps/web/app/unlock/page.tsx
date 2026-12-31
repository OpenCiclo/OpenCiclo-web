"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { KeyRound, QrCode } from "lucide-react";

import { PHRASE_USERNAME, getBrowserPassword, storeBrowserPassword } from "@/lib/client/credentials";
import { holdsPhrase, managerProblemText, usePasswordManager } from "@/lib/client/password-manager";
import { HttpError } from "@/lib/client/api";
import {
  AccountNotFoundError,
  InvalidCredentialsError,
  RateLimitedError,
  SavedSignInError,
  VaultUnreadableError,
  lastEmail,
  useCiclo,
} from "@/lib/client/ciclo-context";
import { goBack, returnTo } from "@/lib/client/back-navigation";
import { UpdateRequiredError } from "@/lib/client/http";
import { useBrowserValue } from "@/lib/client/hooks";
import { reveal } from "@/lib/client/reveal";
import { InvalidPhraseError } from "@/lib/crypto/wallet";
import { unlockDestination } from "@/lib/console/paths";
import { EntryInput, EntryPassword } from "@/components/entry/entry-field";
import { EntryPanel, EntryStep } from "@/components/entry/entry-shell";
import { UpdateNotice, updateErrorMessage } from "@/components/update-notice";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PhraseQrScanner = dynamic(
  () => import("@/components/phrase-qr-scanner").then((mod) => mod.PhraseQrScanner),
  { ssr: false },
);

type Tab = "email" | "phrase";

export default function UnlockPage() {
  const { t, unlock, unlockWithPassword, deviceLocked } = useCiclo();
  const router = useRouter();
  const [chosenTab, setTab] = useState<Tab>("email");
  // An on-device diary opens with its phrase only. Email sign-in would reach a host.
  const tab: Tab = deviceLocked ? "phrase" : chosenTab;
  // Pre-fill with the last email used on this device until the person types
  // (or the browser's password manager fills) something else.
  const storedEmail = useBrowserValue(lastEmail, "");
  const [enteredEmail, setEmail] = useState<string | null>(null);
  const email = enteredEmail ?? storedEmail;
  const [password, setPassword] = useState("");
  const [phrase, setPhrase] = useState("");
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [forgot, setForgot] = useState(false);
  // The phone's own password manager (Android app).
  const manager = usePasswordManager();

  useEffect(() => {
    if (deviceLocked) return;
    void getBrowserPassword().then((cred) => {
      if (!cred) return;
      if (cred.id.includes("@")) {
        setTab("email");
        setEmail(cred.id);
        setPassword(cred.password);
      } else if (cred.id === PHRASE_USERNAME || cred.id === "oddy" || cred.password.includes(" ")) {
        setTab("phrase");
        setPhrase(cred.password);
      }
    });
  }, [deviceLocked]);

  // What a failed sign-in says beyond the cases each form handles: too many
  // attempts, a saved sign-in in the way, a diary that does not open, and
  // otherwise the connection or the host (never "wrong password").
  function signInFailureMessage(cause: unknown): string {
    if (cause instanceof RateLimitedError || (cause instanceof HttpError && cause.status === 429)) {
      return t.tooManyEmailCodes;
    }
    if (cause instanceof SavedSignInError) return t.restoreSavedSignInBlocks;
    if (cause instanceof VaultUnreadableError) return t.vaultUnreadable;
    return t.signInUnreachable;
  }

  async function unlockFromEmail(address: string, secret: string) {
    try {
      setBusy(true);
      setError(null);
      await unlockWithPassword(address, secret, { persist: keepLoggedIn });
      await storeBrowserPassword(address.trim().toLowerCase(), secret);
      returnTo(router, unlockDestination(new URLSearchParams(window.location.search).get("next")));
    } catch (cause) {
      // "Wrong email or password" only when the kit did not open. Anything else
      // (no connection, a timeout, the host failing) is not about the password.
      if (cause instanceof InvalidCredentialsError) {
        setError(t.invalidCredentials);
      } else if (cause instanceof UpdateRequiredError) {
        setError(updateErrorMessage(cause, t));
      } else {
        setError(signInFailureMessage(cause));
      }
    } finally {
      setBusy(false);
    }
  }

  async function unlockFromPhrase(nextPhrase: string) {
    try {
      setBusy(true);
      setError(null);
      const normalized = nextPhrase.trim().toLowerCase().replace(/\s+/g, " ");
      await unlock(normalized, { persist: keepLoggedIn });
      await storeBrowserPassword(PHRASE_USERNAME, normalized);
      returnTo(router, unlockDestination(new URLSearchParams(window.location.search).get("next")));
    } catch (cause) {
      setError(
        cause instanceof InvalidPhraseError
          ? t.invalidPhrase
          : cause instanceof AccountNotFoundError
            ? t.noAccountForPhrase
            : cause instanceof UpdateRequiredError
              ? updateErrorMessage(cause, t)
              : deviceLocked
                ? t.errorGeneric
                : signInFailureMessage(cause),
      );
    } finally {
      setBusy(false);
    }
  }

  async function submitEmail(event: React.FormEvent) {
    event.preventDefault();
    await unlockFromEmail(email, password);
  }

  async function submitPhrase(event: React.FormEvent) {
    event.preventDefault();
    await unlockFromPhrase(phrase);
  }

  // Asks the phone's password manager, then signs in with what the person
  // picked, like the QR scanner does. The entry decides the tab, not the
  // button: the manager lists everything saved for Ciclo.
  async function signInFromManager() {
    if (!manager) return;
    setBusy(true);
    setError(null);
    const result = await manager.read();
    setBusy(false);
    if ("problem" in result) {
      setError(managerProblemText(result.problem, "read", t));
      return;
    }
    const { entry } = result;
    if (holdsPhrase(entry) || deviceLocked) {
      setTab("phrase");
      setPhrase(entry.password);
      await unlockFromPhrase(entry.password);
    } else {
      setTab("email");
      setEmail(entry.id);
      setPassword(entry.password);
      await unlockFromEmail(entry.id, entry.password);
    }
  }

  const fromManagerButton = manager ? (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className="gap-2"
      disabled={busy}
      onClick={() => void signInFromManager()}
    >
      <KeyRound className="size-5 shrink-0" strokeWidth={1.8} aria-hidden />
      {t.managerUse}
    </Button>
  ) : null;

  const keepLoggedInField = (
    <label htmlFor="keep-logged-in" className="flex items-start gap-3 py-1 text-[0.9375rem] font-semibold">
      <input
        id="keep-logged-in"
        type="checkbox"
        className="mt-px size-5.5 shrink-0"
        checked={keepLoggedIn}
        onChange={(event) => setKeepLoggedIn(event.target.checked)}
      />
      <span>
        {t.keepLoggedIn}
        <span className="mt-0.5 block text-[0.8125rem] font-normal leading-normal text-muted-foreground">{t.keepLoggedInHint}</span>
      </span>
    </label>
  );

  return (
    // Only an on-device diary has something to explain: it opens with its phrase.
    <EntryStep title={t.unlockTitle} body={deviceLocked ? t.deviceUnlockHint : undefined} onBack={() => goBack(router)}>
      <UpdateNotice />
      {deviceLocked ? null : (
        <div className="grid grid-cols-2 gap-1 rounded-3xl bg-(--switch) p-1">
          <TabButton selected={tab === "email"} onClick={() => setTab("email")}>
            {t.loginWithEmail}
          </TabButton>
          <TabButton selected={tab === "phrase"} onClick={() => setTab("phrase")}>
            {t.loginWithPhrase}
          </TabButton>
        </div>
      )}
      {tab === "email" ? (
        <EntryPanel>
          <form className="flex flex-col gap-4" onSubmit={(event) => void submitEmail(event)}>
            <EntryInput
              id="unlock-email"
              label={t.email}
              name="username"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <EntryPassword
              id="unlock-password"
              label={t.password}
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {keepLoggedInField}
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" size="lg" disabled={busy}>
              {t.unlock}
            </Button>
            {fromManagerButton}
          </form>
        </EntryPanel>
      ) : (
        <EntryPanel>
          <form className="flex flex-col gap-4" onSubmit={(event) => void submitPhrase(event)}>
            <input
              type="text"
              name="username"
              autoComplete="username"
              defaultValue={PHRASE_USERNAME}
              readOnly
              className="sr-only"
              tabIndex={-1}
              aria-hidden
            />
            <EntryPassword
              id="unlock-phrase"
              label={t.phrase}
              name="password"
              autoComplete="current-password"
              required
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
            />
            {deviceLocked ? null : keepLoggedInField}
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" size="lg" disabled={busy}>
              {t.unlock}
            </Button>
            {fromManagerButton}
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="gap-2"
              disabled={busy}
              onClick={() => {
                setError(null);
                setScanning(true);
              }}
            >
              <QrCode className="size-5 shrink-0" strokeWidth={1.8} aria-hidden />
              {t.scanBackupQr}
            </Button>
          </form>
        </EntryPanel>
      )}
      {tab === "email" ? (
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            aria-expanded={forgot}
            aria-controls="unlock-forgot"
            className="py-1.5 text-sm font-semibold underline underline-offset-[3px]"
            onClick={() => setForgot((open) => !open)}
          >
            {t.forgotPassword}
          </button>
          <div id="unlock-forgot" className="w-full">
            {forgot ? (
              <EntryPanel ref={reveal} className="px-4.5 py-4 text-[0.9375rem] leading-normal text-pretty">
                {t.forgotPasswordBody}
              </EntryPanel>
            ) : null}
          </div>
        </div>
      ) : null}
      {scanning ? (
        <PhraseQrScanner
          t={t}
          onCancel={() => setScanning(false)}
          onPhrase={(mnemonic) => {
            setPhrase(mnemonic);
            setScanning(false);
            void unlockFromPhrase(mnemonic);
          }}
        />
      ) : null}
    </EntryStep>
  );
}

function TabButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-11.5 rounded-[1.25rem] px-2 py-1 text-sm font-bold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        selected ? "bg-(--switch-on) shadow-sm" : "hover:bg-(--switch-on)/40",
      )}
    >
      {children}
    </button>
  );
}
