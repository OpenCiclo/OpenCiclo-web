// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Droplet, KeyRound, LockKeyhole, Smartphone, X, type LucideIcon } from "lucide-react";

import { IS_NATIVE_APP } from "@/lib/app-target";
import { useCiclo } from "@/lib/client/ciclo-context";
import { consentFacts, consentHostNotes, consentKinds, type SignupMethod } from "@/lib/client/signup-consent";
import { useDialogFocus } from "@/lib/client/use-dialog-focus";
import { useSheetDrag } from "@/lib/client/use-sheet-drag";
import { PolicyDialog } from "@/components/policy-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const LINK = "font-semibold underline underline-offset-[3px]";

/**
 * The sign-up consent: what is stored, where, and how it can be lost, for the
 * way just picked, and the explicit yes. Nothing is created before "I agree".
 * A bottom sheet on phones, a dialog on the desktop. The X, the dimmed area,
 * Escape and Android Back close it, and in the apps so does dragging it down.
 */
export function ConsentSheet({
  method,
  onAccept,
  onClose,
}: {
  method: SignupMethod;
  onAccept: () => void;
  onClose: () => void;
}) {
  const { t } = useCiclo();
  const titleId = useId();
  const kindsId = useId();
  const [closing, setClosing] = useState(false);
  const [kindsOpen, setKindsOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const closePolicy = useCallback(() => setPolicyOpen(false), []);
  const { kept, lost } = consentFacts(method, t);
  const [beforeLink, afterLink] = t.signupConsentAgree.split("{policy}");

  const close = useCallback(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) onClose();
    else setClosing(true);
  }, [onClose]);

  const { sheetRef, handleProps } = useSheetDrag({
    enabled: IS_NATIVE_APP,
    onDismiss: () => {
      close();
      return true;
    },
  });
  useDialogFocus(sheetRef);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    // The policy lies over this sheet and closes first.
    if (policyOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, policyOpen]);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center pt-(--safe-top) desktop:items-center desktop:p-8">
      <button
        type="button"
        aria-label={t.close}
        onClick={close}
        className={cn("absolute inset-0 bg-[rgb(20_12_18/0.42)]", closing ? "animate-overlay-out" : "animate-overlay-in")}
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget && closing) onClose();
        }}
        className={cn(
          "entry-theme entry-sheet sheet-dialog relative z-10 flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[1.75rem] bg-background text-foreground shadow-2xl outline-none desktop:max-h-full desktop:rounded-[1.75rem]",
          closing ? "animate-sheet-down" : "animate-sheet-up",
        )}
      >
        <div
          {...handleProps}
          className={cn("shrink-0 px-5.5 pb-4", IS_NATIVE_APP ? "touch-none pt-3 select-none" : "pt-5")}
        >
          {IS_NATIVE_APP ? <div aria-hidden className="mx-auto mb-3 h-1 w-9 rounded-full bg-border" /> : null}
          <div className="flex items-start justify-between gap-3">
            <h2 id={titleId} className="font-serif text-[1.625rem] leading-tight text-balance">
              {t.signupConsentTitle}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={t.close}
              className="-mt-1 -mr-1 flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-transform active:scale-90"
            >
              <X className="size-5" aria-hidden />
            </button>
          </div>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4.5 overflow-y-auto overscroll-contain px-5.5 pb-[max(1.625rem,env(safe-area-inset-bottom))]">
          <Fact icon={Droplet}>
            {t.signupConsentData}{" "}
            <button
              type="button"
              aria-expanded={kindsOpen}
              aria-controls={kindsId}
              className={cn(LINK, "whitespace-nowrap")}
              onClick={() => setKindsOpen((open) => !open)}
            >
              {kindsOpen ? t.signupConsentHide : t.signupConsentShow}
            </button>
          </Fact>
          <div id={kindsId} hidden={!kindsOpen} className="-mt-1.5 pl-14.5">
            <ul className="flex flex-wrap gap-1.5">
              {consentKinds(t).map((kind) => (
                <li key={kind} className="rounded-full bg-secondary px-3 py-1 text-sm">
                  {kind}
                </li>
              ))}
            </ul>
            {consentHostNotes(method, t).map((note) => (
              <p key={note} className="mt-2.5 text-sm leading-snug text-muted-foreground">
                {note}
              </p>
            ))}
          </div>
          <Fact icon={LockKeyhole}>{kept}</Fact>
          <Fact icon={method === "device" ? Smartphone : KeyRound}>{lost}</Fact>
          <p className="text-sm leading-normal text-muted-foreground">
            {beforeLink}
            {/* Opens over the sheet, so reading the policy loses nothing. */}
            <button type="button" className={cn(LINK, "text-left")} onClick={() => setPolicyOpen(true)}>
              {t.signupConsentPolicy}
            </button>
            {afterLink}
          </p>
          <Button type="button" size="lg" className="shrink-0" onClick={onAccept}>
            {t.signupConsentAccept}
          </Button>
        </div>
      </div>
      {policyOpen ? <PolicyDialog onClose={closePolicy} /> : null}
    </div>,
    document.body,
  );
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3.5">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-(--ring)">
        <Icon className="size-5.5" strokeWidth={1.8} />
      </span>
      <p className="min-w-0 text-base leading-snug">{children}</p>
    </div>
  );
}
