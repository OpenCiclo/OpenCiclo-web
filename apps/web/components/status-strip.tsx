// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useEffect } from "react";

import { IS_IOS_APP } from "@/lib/app-target";

/**
 * When the keyboard opens, WebKit slides the whole page up instead of making it
 * shorter, and takes the strip that keeps text out from under the clock with it
 * (globals.css). This puts the strip back at the top of what is visible.
 */
export function StatusStrip() {
  useEffect(() => {
    const view = window.visualViewport;
    if (!IS_IOS_APP || !view) return;
    const follow = () =>
      document.documentElement.style.setProperty("--strip-shift", `${Math.max(0, view.offsetTop)}px`);
    follow();
    view.addEventListener("scroll", follow);
    view.addEventListener("resize", follow);
    return () => {
      view.removeEventListener("scroll", follow);
      view.removeEventListener("resize", follow);
      document.documentElement.style.removeProperty("--strip-shift");
    };
  }, []);

  return null;
}
