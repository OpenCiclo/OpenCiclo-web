// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { BRAND } from "@/lib/brand/sea-mark";

export const COLOR_SCHEME_KEY = "ciclo.colorScheme";
/** The page background of each theme, for the browser's and the phone's bars. */
export const THEME_COLOR_LIGHT = BRAND.background;
export const THEME_COLOR_DARK = BRAND.backgroundDark;

export type ColorScheme = "light" | "dark" | "system";

export function parseColorScheme(value: string | null): ColorScheme {
  if (value === "light" || value === "dark") return value;
  return "system";
}

export function resolvedDark(scheme: ColorScheme, systemDark: boolean): boolean {
  if (scheme === "dark") return true;
  if (scheme === "light") return false;
  return systemDark;
}

export function applyColorScheme(scheme: ColorScheme, systemDark: boolean): void {
  const dark = resolvedDark(scheme, systemDark);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? THEME_COLOR_DARK : THEME_COLOR_LIGHT);
}

export function themeBootScript(): string {
  return `(function(){try{var v=localStorage.getItem("${COLOR_SCHEME_KEY}");var scheme=v==="light"||v==="dark"?v:"system";var system=matchMedia("(prefers-color-scheme: dark)").matches;var dark=scheme==="dark"||(scheme!=="light"&&system);var root=document.documentElement;root.classList.toggle("dark",dark);root.style.colorScheme=dark?"dark":"light";var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",dark?"${THEME_COLOR_DARK}":"${THEME_COLOR_LIGHT}");}catch(e){}})();`;
}
