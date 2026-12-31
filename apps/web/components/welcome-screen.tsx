"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { IS_NATIVE_APP, STORE_URL } from "@/lib/app-target";
import { useCiclo } from "@/lib/client/ciclo-context";
import { maskEmail } from "@/lib/client/kit-store";
import { EntryPanel, EntryShell } from "@/components/entry/entry-shell";
import { LivingMark } from "@/components/entry/living-mark";
import { InstallPrompt } from "@/components/install-prompt";
import { PhraseQrCode } from "@/components/phrase-qr-code";
import { Button, buttonVariants } from "@/components/ui/button";
import { LanguageSelect } from "@/components/language-select";
import { cn } from "@/lib/utils";

export function WelcomeScreen() {
  const {
    t,
    restoreFailed,
    restoreNoAccount,
    restoreUnreadable,
    sessionEndPending,
    retryRestore,
    updateRequired,
    pendingSignup,
    deviceLocked,
    deviceStatusFailed,
  } = useCiclo();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [retrying, setRetrying] = useState(false);
  // A phrase is kept on this device but its sign-in did not open. Creating an
  // account or signing in would replace that phrase, the only copy of it on a
  // phrase-only account, so those buttons wait until it is forgotten on purpose.
  const savedSignIn = restoreFailed || restoreNoAccount;
  // Something to say first: the logo gives it room.
  const notice = Boolean(updateRequired || savedSignIn || sessionEndPending || pendingSignup);

  return (
    // The lock screen (DeviceLockGate) lies over this one, with a light of its own.
    <EntryShell className="desktop:max-w-xl" still={deviceLocked || deviceStatusFailed}>
      {/* The desktop header has the language switch. */}
      <LanguageSelect
        compact
        className="absolute right-4 top-2 min-h-11 border-(--glass-edge) bg-(--glass) px-3.5 text-sm text-foreground desktop:hidden"
      />
      {/* Takes the height the words leave, whatever the language and the phone. */}
      <div
        className={cn(
          "flex flex-1 items-center justify-center",
          notice ? "min-h-44 pt-6 pb-8" : "min-h-68 pt-10 pb-12 desktop:min-h-0 desktop:pt-6 desktop:pb-10",
        )}
      >
        <LivingMark
          className={notice ? "size-24" : "size-[clamp(6.5rem,17.8svh,9.5rem)] desktop:size-[clamp(6rem,21svh,11.5rem)]"}
        />
      </div>
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="font-serif text-[2.75rem] leading-[1.1] tracking-[-0.01em] desktop:text-[3.5rem]">{t.appName}</h1>
        {/* The host refused this build (426), at start or at a sign-in attempt. Retrying gets the same answer. */}
        {updateRequired ? (
          <EntryPanel role="alert" className="my-2 flex w-full flex-col gap-3 border-destructive/40 p-4 text-left">
            <p className="text-sm font-semibold text-card-foreground">{t.updateTitle}</p>
            <p className="text-sm leading-6 text-muted-foreground">{t.updateSignInBody}</p>
            {IS_NATIVE_APP ? (
              // No link on iOS until the app has its App Store address; the text names the store.
              STORE_URL ? (
                <a href={STORE_URL} target="_blank" rel="noreferrer" className={buttonVariants()}>
                  {t.updateOpenStore}
                </a>
              ) : null
            ) : (
              <Button type="button" onClick={() => window.location.reload()}>
                {t.updateReload}
              </Button>
            )}
          </EntryPanel>
        ) : restoreFailed ? (
          <EntryPanel role="alert" className="my-2 flex w-full flex-col gap-3 border-destructive/40 p-4 text-left">
            <p className="text-sm font-semibold text-card-foreground">{t.restoreFailedTitle}</p>
            <p className="text-sm leading-6 text-muted-foreground">
              {restoreUnreadable ? t.restoreUnreadableBody : t.restoreFailedBody}
            </p>
            <Button
              type="button"
              disabled={retrying}
              onClick={async () => {
                setRetrying(true);
                try {
                  await retryRestore();
                } finally {
                  setRetrying(false);
                }
              }}
            >
              {retrying ? "…" : t.restoreRetry}
            </Button>
            {/* Keystore could not open the kept phrase: there is nothing to show until it can. */}
            <SavedSignInActions canShowPhrase={!restoreUnreadable} />
          </EntryPanel>
        ) : null}
        {/* Web: a sign-out could not reach the host, so its session cookie is still in this browser. */}
        {sessionEndPending && !savedSignIn ? (
          <EntryPanel className="my-2 w-full p-4 text-left text-sm leading-6 text-muted-foreground">{t.signOutPendingNote}</EntryPanel>
        ) : null}
        {/* No retry: asking again gets the same answer. */}
        {restoreNoAccount ? (
          <EntryPanel role="alert" className="my-2 flex w-full flex-col gap-3 border-destructive/40 p-4 text-left">
            <p className="text-sm font-semibold text-card-foreground">{t.restoreNoAccountTitle}</p>
            <p className="text-sm leading-6 text-muted-foreground">{t.restoreNoAccountBody}</p>
            <SavedSignInActions canShowPhrase />
          </EntryPanel>
        ) : null}
        {/* An email sign-up left waiting for its code (the app was closed while the email was read). */}
        {pendingSignup && !savedSignIn ? (
          <EntryPanel className="my-2 flex w-full flex-col gap-3 p-4 text-left">
            <p className="text-sm font-semibold text-card-foreground">{t.pendingSignupTitle}</p>
            <p className="text-sm leading-6 text-muted-foreground">
              {pendingSignup.confirmed
                ? t.signupConfirmedLoadFailed
                : t.pendingSignupBody.replace("{email}", maskEmail(pendingSignup.email))}
            </p>
            <Button type="button" onClick={() => router.push("/onboarding")}>
              {pendingSignup.confirmed ? t.next : t.pendingSignupContinue}
            </Button>
          </EntryPanel>
        ) : null}
        <p className="text-lg leading-snug text-balance desktop:text-[1.3125rem]">{t.tagline}</p>
        <p className="text-sm leading-normal text-pretty text-muted-foreground desktop:text-[0.9375rem]">{t.welcomeCta}</p>
        {savedSignIn ? null : (
          <div className="mt-1 grid w-full gap-2.5 desktop:my-2 desktop:max-w-110 desktop:grid-cols-2 desktop:gap-3">
            <Button
              size="lg"
              disabled={busy}
              onClick={() => {
                setBusy(true);
                router.push("/onboarding");
              }}
            >
              {t.createAccount}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="bg-(--glass) hover:bg-(--glass)/80"
              onClick={() => router.push("/unlock")}
            >
              {t.haveAccount}
            </Button>
          </div>
        )}
        <p className="mt-1 text-[0.8125rem] leading-normal text-pretty text-muted-foreground">{t.privacyBanner}</p>
        <Link href="/privacy" className="py-1 text-[0.8125rem] font-semibold underline underline-offset-[3px]">
          {t.privacyPolicy}
        </Link>
        <div className="w-full text-left empty:hidden">
          <InstallPrompt />
        </div>
      </div>
    </EntryShell>
  );
}

// Under the restore error: see the phrase kept on this device (to write it down),
// or forget it after an explicit confirmation. Only then do sign-up and sign-in come back.
function SavedSignInActions({ canShowPhrase }: { canShowPhrase: boolean }) {
  const { t, readSavedPhrase, forgetSavedSignIn } = useCiclo();
  const [phrase, setPhrase] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <>
      {canShowPhrase ? (
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            if (phrase) {
              setPhrase(null);
              return;
            }
            setFailed(false);
            try {
              setPhrase(await readSavedPhrase());
            } catch {
              // Never an empty answer: say it could not be read.
              setFailed(true);
            }
          }}
        >
          {phrase ? t.restoreHidePhrase : t.restoreShowPhrase}
        </Button>
      ) : null}
      {phrase ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl bg-secondary p-3">
          <ol className="grid w-full grid-cols-2 gap-2 text-sm">
            {phrase.split(" ").map((word, index) => (
              <li key={`${word}-${index}`} className="rounded-lg bg-secondary px-3 py-2">
                <span className="text-muted-foreground">{index + 1}.</span> {word}
              </li>
            ))}
          </ol>
          <PhraseQrCode mnemonic={phrase} label={t.backupQrLabel} />
        </div>
      ) : null}
      {confirming ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-destructive/30 p-3">
          <p className="text-sm leading-6 text-card-foreground">{t.restoreForgetConfirm}</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex-1" disabled={busy} onClick={() => setConfirming(false)}>
              {t.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="flex-1 text-background"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setFailed(false);
                try {
                  await forgetSavedSignIn();
                } catch {
                  setFailed(true);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {t.restoreForgetAction}
            </Button>
          </div>
        </div>
      ) : (
        <button type="button" className="py-1.5 text-left text-sm underline underline-offset-[3px]" onClick={() => setConfirming(true)}>
          {t.restoreForget}
        </button>
      )}
      {failed ? <p role="alert" className="text-sm text-destructive">{t.errorGeneric}</p> : null}
    </>
  );
}
