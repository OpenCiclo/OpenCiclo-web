// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { IS_IOS_APP } from "@/lib/app-target";

/**
 * The height of the status bar the iOS app draws under (`--safe-top`,
 * globals.css), in px, for positions worked out in code. 0 everywhere else.
 */
export function safeTopPx(): number {
  if (!IS_IOS_APP || typeof document === "undefined") return 0;
  // A custom property reads back as written (`env(…)`), so a real length has to be measured.
  const probe = document.createElement("div");
  probe.style.cssText = "position:fixed;visibility:hidden;height:var(--safe-top)";
  document.body.append(probe);
  const height = probe.getBoundingClientRect().height;
  probe.remove();
  return height;
}
