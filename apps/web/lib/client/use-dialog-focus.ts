// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useEffect, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Where Tab goes from the edge of `items`, or null to let the browser move it. */
export function wrapFocus<T>(items: T[], current: T | null, backwards: boolean): T | null {
  if (items.length === 0) return null;
  const at = current === null ? -1 : items.indexOf(current);
  // Focus on the panel itself, or anywhere outside: come in by the near end.
  if (at === -1) return backwards ? items[items.length - 1] : items[0];
  if (backwards && at === 0) return items[items.length - 1];
  if (!backwards && at === items.length - 1) return items[0];
  return null;
}

/**
 * Keeps Tab inside a dialog while `open`. `panel` is the element with
 * `aria-modal`; a dialog opened on top of it (a confirmation) takes over.
 */
export function useTabTrap(panel: RefObject<HTMLElement | null>, open = true) {
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      const element = panel.current;
      if (event.key !== "Tab" || event.defaultPrevented || !element) return;
      const modals = document.querySelectorAll('[aria-modal="true"]');
      if (modals[modals.length - 1] !== element) return;
      const items = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((item) => item.getClientRects().length > 0);
      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      const next = wrapFocus(items, active, event.shiftKey);
      if (!next) return;
      event.preventDefault();
      next.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, panel]);
}

/**
 * Focus for a dialog or sheet: into it when it opens (a screen reader then
 * reads its title), kept in it, and back to what opened it when it closes. The
 * panel itself takes the focus, not a field: no keyboard comes up on a phone.
 * Give the panel `tabIndex={-1}` and `outline-none`.
 */
export function useDialogFocus(panel: RefObject<HTMLElement | null>, open = true) {
  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const element = panel.current;
    if (element && !element.contains(opener)) element.focus({ preventScroll: true });
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, panel]);
  useTabTrap(panel, open);
}
