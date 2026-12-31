// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { useSyncExternalStore } from "react";

// Whether a screen with the entry look (components/entry/) is up. The colours of
// what surrounds the page follow it: the phone's bars, the browser's, the page
// behind an overscroll (ThemeClass, `:root[data-entry]` in globals.css).

let shown = 0;
const listeners = new Set<() => void>();

function changed(): void {
  document.documentElement.toggleAttribute("data-entry", shown > 0);
  for (const listener of listeners) listener();
}

/** Call when an entry screen appears; the returned function when it goes. The lock screen can lie over another. */
export function showEntryLook(): () => void {
  shown += 1;
  changed();
  return () => {
    shown -= 1;
    changed();
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useEntryLook(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => shown > 0,
    () => false,
  );
}
