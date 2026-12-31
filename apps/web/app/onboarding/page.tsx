"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

import { IS_NATIVE_APP } from "@/lib/app-target";
import { type Wallet } from "@/lib/crypto/wallet";
import { useBackStep } from "@/lib/client/android-back";
import { goBack, returnTo } from "@/lib/client/back-navigation";
import { storeBrowserPassword } from "@/lib/client/credentials";
import { emailEntry, managerProblemText, usePasswordManager } from "@/lib/client/password-manager";
import { AccountMismatchError, HttpError } from "@/lib/client/api";
import { UpdateRequiredError } from "@/lib/client/http";
import { useSaveFile } from "@/components/save-file-dialog";
import {
  InvalidConfirmError,
  MailNotConfiguredError,
  RateLimitedError,
  SavedSignInError,
  SignupConfirmedError,
  useCiclo,
} from "@/lib/client/ciclo-context";
import { maskEmail } from "@/lib/client/kit-store";
import type { SignupMethod } from "@/lib/client/signup-consent";
import { CodeInput } from "@/components/entry/code-input";
import { ConsentSheet } from "@/components/entry/consent-sheet";
import { EntryInput, EntryPassword } from "@/components/entry/entry-field";
import { EntryOption } from "@/components/entry/entry-option";
import { EntryPanel, EntryStep } from "@/components/entry/entry-shell";
import { UpdateNotice, updateErrorMessage } from "@/components/update-notice";
import { SaveInManagerOption } from "@/components/password-manager";
import { PhraseBackup } from "@/components/phrase-backup";
import { SavePhraseForm } from "@/components/save-phrase-form";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINK = "py-1.5 text-sm font-semibold underline underline-offset-[3px] disabled:opacity-50";

// "device": the apps only. Same phrase steps as "phrase", but the diary stays on the phone.
type Method = "choose" | SignupMethod;

export default function OnboardingPage() {
  const {
    t,
    startOnboarding,
    unlock,
    createDeviceDiary,
    createEmailAccount,
    confirmEmailAccount,
    resendEmailCode,
    pendingSignup,
  } = useCiclo();
  const [saveFile, saveFileDialog] = useSaveFile(t);
  const router = useRouter();
  // An email sign-up left waiting for its code (the app was closed while the
  // email was read) opens on the code step until the person chooses otherwise.
  // Its account already exists, so it was agreed to when it was created.
  const [chosenMethod, setMethod] = useState<Method | null>(null);
  const method: Method = chosenMethod ?? (pendingSignup ? "email" : "choose");
  // The way just picked, while its consent sheet is up. The yes is not kept, so
  // people who already have a diary are never asked.
  const [asking, setAsking] = useState<SignupMethod | null>(null);
  const closeConsent = useCallback(() => setAsking(null), []);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [step, setStep] = useState<"show" | "confirm">("show");
  const [chosenEmailPhase, setEmailPhase] = useState<"form" | "code" | null>(null);
  const emailPhase = chosenEmailPhase ?? (pendingSignup ? "code" : "form");
  const [code, setCode] = useState("");
  // Asked for the code again: only then is there more to say about it.
  const [resent, setResent] = useState(false);
  const [guess, setGuess] = useState("");
  const [enteredEmail, setEmail] = useState<string | null>(null);
  const email = enteredEmail ?? pendingSignup?.email ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  // The phone's own password manager (Android app). Off until the person ticks it.
  const manager = usePasswordManager();
  const [keepInManager, setKeepInManager] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Which word to type back. Another one for each phrase, so the answer needs the whole phrase saved.
  const [checkIndex, setCheckIndex] = useState(0);
  // The app can also keep the diary on the phone, with no account.
  const tooManySignupsMessage = IS_NATIVE_APP ? `${t.tooManySignups} ${t.tooManySignupsDevice}` : t.tooManySignups;

  // "I agree" on the consent sheet: the only way into the steps that create a diary.
  function acceptConsent() {
    if (!asking) return;
    setAsking(null);
    setMethod(asking);
    if (asking !== "email") generate();
  }

  function generate() {
    const created = startOnboarding();
    setWallet(created);
    setCheckIndex(Math.floor(Math.random() * created.mnemonic.split(" ").length));
    setGuess("");
    setStep("show");
    setError(null);
  }

  async function finishPhrase(event: React.FormEvent) {
    event.preventDefault();
    if (!wallet) return;
    const words = wallet.mnemonic.split(" ");
    if (guess.trim().toLowerCase() !== words[checkIndex]) {
      setError(t.wordMismatch);
      return;
    }
    try {
      setBusy(true);
      if (method === "device") {
        await createDeviceDiary(wallet);
      } else {
        await unlock(wallet.mnemonic, { create: true, persist: true });
      }
      returnTo(router, "/app");
    } catch (cause) {
      // Never show a raw error message: it is English and meant for developers.
      setError(
        cause instanceof UpdateRequiredError
          ? updateErrorMessage(cause, t)
          : cause instanceof HttpError && cause.status === 429
            ? tooManySignupsMessage
            : cause instanceof SavedSignInError
              ? t.restoreSavedSignInBlocks
              : t.errorGeneric,
      );
    } finally {
      setBusy(false);
    }
  }

  async function finishEmail(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      setError(t.passwordTooShort);
      return;
    }
    if (password !== confirm) {
      setError(t.passwordMismatch);
      return;
    }
    try {
      setBusy(true);
      setError(null);
      // Stay on the form if this fails, even though the sign-up is now kept.
      setEmailPhase("form");
      await createEmailAccount(email, password, { persist: true });
      await storeBrowserPassword(email.trim().toLowerCase(), password);
      const problem = keepInManager && manager ? await manager.save(emailEntry(email, password)) : null;
      setEmailPhase("code");
      setCode("");
      setResent(false);
      // The account is there either way: the next step says it, and goes on.
      if (problem) setError(managerProblemText(problem, "save", t));
    } catch (cause) {
      if (cause instanceof MailNotConfiguredError) setError(t.mailNotConfigured);
      else if (cause instanceof RateLimitedError) setError(t.tooManyEmailCodes);
      // A 429 from creating the account itself (the per-network sign-up limit).
      else if (cause instanceof HttpError && cause.status === 429) setError(tooManySignupsMessage);
      else if (cause instanceof UpdateRequiredError) setError(updateErrorMessage(cause, t));
      else if (cause instanceof SavedSignInError) setError(t.restoreSavedSignInBlocks);
      else if (cause instanceof AccountMismatchError) setError(t.accountMismatch);
      else if (cause instanceof SignupConfirmedError) {
        setEmailPhase("code");
        setError(t.signupConfirmedLoadFailed);
      } else setError(t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function finishEmailCode(event: React.FormEvent) {
    event.preventDefault();
    try {
      setBusy(true);
      setError(null);
      await confirmEmailAccount(code);
      returnTo(router, "/app");
    } catch (cause) {
      if (cause instanceof InvalidConfirmError) setError(t.verifyEmailInvalid);
      else if (cause instanceof UpdateRequiredError) setError(updateErrorMessage(cause, t));
      else if (cause instanceof AccountMismatchError) setError(t.accountMismatch);
      // The code went through; only opening the diary failed. The button tries that again.
      else if (cause instanceof SignupConfirmedError) setError(t.signupConfirmedLoadFailed);
      else setError(t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    try {
      setBusy(true);
      setError(null);
      const { confirmed } = await resendEmailCode();
      // An earlier code had gone through: the diary is open now.
      if (confirmed) {
        returnTo(router, "/app");
        return;
      }
      setResent(true);
      setError(t.codeSent);
    } catch (cause) {
      if (cause instanceof MailNotConfiguredError) setError(t.mailNotConfigured);
      else if (cause instanceof RateLimitedError) setError(t.tooManyEmailCodes);
      else if (cause instanceof UpdateRequiredError) setError(updateErrorMessage(cause, t));
      else if (cause instanceof AccountMismatchError) setError(t.accountMismatch);
      else if (cause instanceof SignupConfirmedError) setError(t.signupConfirmedLoadFailed);
      else setError(t.errorGeneric);
    } finally {
      setBusy(false);
    }
  }

  // One step back inside the page. The Back link and the Android back button share it.
  function stepBack() {
    if (method === "email" && emailPhase === "code") {
      setEmailPhase("form");
      setCode("");
      setError(null);
      return;
    }
    // Back to the same words: they may already be saved somewhere.
    if (wallet && step === "confirm") {
      setStep("show");
      setGuess("");
      setError(null);
      return;
    }
    setMethod("choose");
    setWallet(null);
    setEmailPhase("form");
    setCode("");
    setError(null);
  }
  useBackStep(method === "choose" ? null : stepBack);

  // What this step says at its top.
  const heading =
    method === "choose"
      ? { key: "choose", title: t.createAccount }
      : method === "email"
        ? emailPhase === "form"
          ? { key: "email", title: t.emailAccountTitle }
          : pendingSignup?.confirmed
            ? { key: "open", title: t.pendingSignupTitle }
            : { key: "code", title: t.verifyEmailTitle, body: t.verifyEmailBody.replace("{email}", maskEmail(email)) }
        : step === "confirm"
          ? { key: "confirm", title: t.confirmTitle.replace("{n}", String(checkIndex + 1)), body: t.confirmBody }
          : { key: "words", title: t.onboardingWords, body: method === "device" ? t.deviceModeBody : t.onboardingBody };

  return (
    <EntryStep
      title={heading.title}
      body={heading.body}
      stepKey={heading.key}
      onBack={method === "choose" ? () => goBack(router) : stepBack}
    >
      {/* An on-device diary needs no host: a host refusing this build does not matter there. */}
      {method === "device" ? null : <UpdateNotice />}

      {method === "choose" ? (
        <div className="flex flex-col gap-3">
          <EntryOption
            method="email"
            badge={t.recommended}
            title={t.createWithEmail}
            hint={t.createWithEmailHint}
            onClick={() => setAsking("email")}
          />
          <EntryOption
            method="phrase"
            title={t.superPrivateMode}
            hint={t.superPrivateHint}
            onClick={() => setAsking("phrase")}
          />
          {IS_NATIVE_APP ? (
            <EntryOption
              method="device"
              title={t.deviceMode}
              hint={t.deviceModeHint}
              onClick={() => setAsking("device")}
            />
          ) : null}
        </div>
      ) : null}
      {/* What is stored and where, and an explicit yes, before any diary exists. */}
      {asking ? <ConsentSheet method={asking} onAccept={acceptConsent} onClose={closeConsent} /> : null}

      {method === "email" && emailPhase === "form" ? (
        <EntryPanel>
          <form className="flex flex-col gap-4" onSubmit={(event) => void finishEmail(event)}>
            <EntryInput
              id="ciclo-email"
              label={t.email}
              name="username"
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <EntryPassword
              id="ciclo-password"
              label={t.password}
              hint={t.passwordHint}
              name="new-password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <EntryPassword
              id="ciclo-confirm"
              label={t.confirmPassword}
              name="new-password-confirm"
              autoComplete="new-password"
              required
              minLength={8}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
            <SaveInManagerOption id="ciclo-manager" checked={keepInManager} onChange={setKeepInManager} t={t} />
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" size="lg" disabled={busy}>
              {t.createAccount}
            </Button>
          </form>
        </EntryPanel>
      ) : null}

      {method === "email" && emailPhase === "code" && pendingSignup?.confirmed ? (
        // The code went through before (the app closed, or the diary did not open): only opening it is left.
        <EntryPanel>
          <form className="flex flex-col gap-4" onSubmit={(event) => void finishEmailCode(event)}>
            <p className="text-sm leading-6 text-muted-foreground">{t.signupConfirmedLoadFailed}</p>
            {error && error !== t.signupConfirmedLoadFailed ? (
              <p role="alert" className="text-sm text-destructive">{error}</p>
            ) : null}
            <Button type="submit" size="lg" disabled={busy}>
              {t.next}
            </Button>
          </form>
        </EntryPanel>
      ) : null}

      {method === "email" && emailPhase === "code" && !pendingSignup?.confirmed ? (
        <EntryPanel>
          <form className="flex flex-col gap-4" onSubmit={(event) => void finishEmailCode(event)}>
            <CodeInput id="ciclo-email-code" label={t.verifyEmailCode} value={code} onChange={setCode} />
            {error ? (
              <p
                role={error === t.codeSent ? "status" : "alert"}
                className={cn("text-sm", error === t.codeSent ? "text-muted-foreground" : "text-destructive")}
              >
                {error}
              </p>
            ) : null}
            <Button type="submit" size="lg" disabled={busy || code.length !== 6}>
              {t.next}
            </Button>
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-1">
              <button type="button" className={LINK} disabled={busy} onClick={() => void resend()}>
                {t.resendCode}
              </button>
              <button type="button" className={LINK} disabled={busy} onClick={stepBack}>
                {t.changeEmail}
              </button>
            </div>
            {resent ? <p className="text-[0.8125rem] leading-normal text-muted-foreground">{t.codeDelayedSignup}</p> : null}
          </form>
        </EntryPanel>
      ) : null}

      {wallet && step === "show" ? (
        <EntryPanel className="flex flex-col gap-4">
          <PhraseBackup
            wallet={wallet}
            kind={method === "device" ? t.deviceMode : t.superPrivateMode}
            t={t}
            onSave={saveFile}
            tiles
          />
          <SavePhraseForm key={wallet.mnemonic} mnemonic={wallet.mnemonic} t={t} quiet />
          <Button type="button" size="lg" onClick={() => setStep("confirm")}>
            {t.next}
          </Button>
        </EntryPanel>
      ) : null}
      {wallet && step === "confirm" ? (
        <EntryPanel>
          <form className="flex flex-col gap-4" onSubmit={(event) => void finishPhrase(event)}>
            <EntryInput
              id="ciclo-word"
              label={heading.title}
              hideLabel
              value={guess}
              onChange={(event) => setGuess(event.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              autoFocus
            />
            {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            <Button type="submit" size="lg" disabled={busy}>
              {t.next}
            </Button>
          </form>
        </EntryPanel>
      ) : null}
      {saveFileDialog}
    </EntryStep>
  );
}
