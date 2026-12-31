"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { BrandMark } from "@/components/brand-mark";
import { Aurora } from "@/components/entry/aurora";
import { useEntryChrome } from "@/components/entry/entry-shell";
import { LivingMark } from "@/components/entry/living-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCiclo } from "@/lib/client/ciclo-context";
import type { Messages } from "@/lib/i18n";
import type { DeviceLockReason } from "@/lib/device-vault";

// What the lock screen says and offers for each reason the diary stayed locked.
// "Unlock" asks Keystore again; it is hidden when the key can never open the
// phrase. The phrase cannot help a file that cannot be read.
function lockScreen(reason: DeviceLockReason | null, t: Messages) {
  switch (reason) {
    case "key-invalidated":
      return { body: t.deviceLockedKeyInvalidated, unlock: null, phrase: true, remove: true };
    case "no-key":
      return { body: t.deviceLockedNoKey, unlock: null, phrase: true, remove: true };
    case "key-error":
      return { body: t.deviceLockedKeyError, unlock: t.deviceUnlock, phrase: true, remove: true };
    case "unreadable":
      return { body: t.deviceLockedUnreadable, unlock: t.restoreRetry, phrase: false, remove: true };
    default:
      // Locked after time in the background, or the fingerprint check was canceled.
      return { body: t.deviceLockedBody, unlock: t.deviceUnlock, phrase: true, remove: false };
  }
}

// Android only (layout.android.tsx). Covers every screen while an on-device diary
// is locked. /unlock stays reachable so the phrase can open it. The Android back
// button leaves the app here (`data-device-lock`, lib/client/android-back.ts).
// Also covers the app while it is in the background with the app lock on, and
// blocks everything when whether this install keeps a diary could not be read.
export function DeviceLockGate() {
  const { t, ready, deviceLocked, deviceLockReason, deviceStatusFailed, appCovered, retryRestore } = useCiclo();
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function retry() {
    setBusy(true);
    try {
      await retryRestore();
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return null;

  // Never "no diary" on an unknown answer, and the phrase screen too would not
  // know where to go: nothing is reachable until a retry works.
  if (deviceStatusFailed) {
    return (
      <LockScreen title={t.deviceStatusFailedTitle} body={t.deviceStatusFailedBody}>
        <Button size="lg" disabled={busy} onClick={() => void retry()}>
          {t.restoreRetry}
        </Button>
      </LockScreen>
    );
  }

  if (!deviceLocked) {
    // App lock on and the app in the background (or just back): nothing of the diary shows.
    if (!appCovered) return null;
    return (
      <div aria-hidden className="fixed inset-0 z-[70] flex items-center justify-center bg-background">
        <BrandMark />
      </div>
    );
  }

  if (pathname === "/unlock") return null;

  const screen = lockScreen(deviceLockReason, t);

  return (
    <LockScreen title={t.deviceLockedTitle} body={screen.body}>
      <div className="flex flex-col gap-3">
        {screen.unlock ? (
          <Button size="lg" disabled={busy} onClick={() => void retry()}>
            {screen.unlock}
          </Button>
        ) : null}
        {screen.phrase ? (
          <Button
            size="lg"
            variant={screen.unlock ? "secondary" : "default"}
            className={screen.unlock ? "bg-(--glass) hover:bg-(--glass)/80" : undefined}
            disabled={busy}
            onClick={() => router.push("/unlock")}
          >
            {t.deviceUsePhrase}
          </Button>
        ) : null}
      </div>
      {screen.remove ? <DeleteLockedDiary disabled={busy} /> : null}
    </LockScreen>
  );
}

// The entry screens' light and logo, over the whole app.
function LockScreen({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  useEntryChrome();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-lock-title"
      data-device-lock=""
      className="entry-theme fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-background px-6 pt-[calc(2rem+var(--safe-top))] pb-[calc(2rem+env(safe-area-inset-bottom))] text-foreground"
    >
      <Aurora />
      <div className="relative m-auto flex w-full max-w-md flex-col gap-6">
        <LivingMark className="mx-auto mb-6 size-28" />
        <h1 id="device-lock-title" className="text-center font-serif text-[2rem] leading-tight text-balance hyphens-auto">
          {title}
        </h1>
        <p className="text-center text-[0.9375rem] leading-normal text-pretty text-muted-foreground">{body}</p>
        {children}
      </div>
    </div>
  );
}

// A diary that cannot be opened (no phrase, damaged file) can be deleted, after
// typing a word: without its 12 words it is gone for good.
function DeleteLockedDiary({ disabled }: { disabled: boolean }) {
  const { t, deleteLockedDeviceDiary } = useCiclo();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const word = t.deviceDeleteWord;
  const matches = typed.trim().toLowerCase() === word.toLowerCase();

  if (!open) {
    return (
      <button
        type="button"
        className="self-center py-1.5 text-sm font-semibold text-destructive underline underline-offset-[3px]"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        {t.deleteDeviceDiary}
      </button>
    );
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-destructive/40 bg-card p-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!matches) return;
        setBusy(true);
        setFailed(false);
        try {
          await deleteLockedDeviceDiary();
        } catch {
          setFailed(true);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label htmlFor="delete-device-word" className="text-sm leading-6 text-card-foreground">
        {t.deviceDeleteLockedConfirm.replace("{word}", word)}
      </label>
      <Input
        id="delete-device-word"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        value={typed}
        onChange={(event) => setTyped(event.target.value)}
      />
      {failed ? <p role="alert" className="text-sm text-destructive">{t.errorGeneric}</p> : null}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setTyped("");
          }}
        >
          {t.cancel}
        </Button>
        <Button type="submit" variant="destructive" className="flex-1 text-background" disabled={busy || disabled || !matches}>
          {t.deleteDeviceDiary}
        </Button>
      </div>
    </form>
  );
}
