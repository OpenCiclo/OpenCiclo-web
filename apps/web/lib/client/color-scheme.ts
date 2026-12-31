// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { BRAND } from "@/lib/brand/sea-mark";
import { AURORA_BASE } from "@/lib/client/aurora";

export const COLOR_SCHEME_KEY = "ciclo.colorScheme";
/** The page background of each theme, for the browser's and the phone's bars. */
export const THEME_COLOR_LIGHT = BRAND.background;
export const THEME_COLOR_DARK = BRAND.backgroundDark;

/** The same on the entry screens (components/entry/), which have a page colour of their own. */
export const ENTRY_COLOR_LIGHT = AURORA_BASE.light;
export const ENTRY_COLOR_DARK = AURORA_BASE.dark;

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

/** The page colour, light and dark, of an entry screen or of any other. */
export function pageColors(entry: boolean): { light: string; dark: string } {
  return entry
    ? { light: ENTRY_COLOR_LIGHT, dark: ENTRY_COLOR_DARK }
    : { light: THEME_COLOR_LIGHT, dark: THEME_COLOR_DARK };
}

export function applyColorScheme(scheme: ColorScheme, systemDark: boolean, entry = false): void {
  const dark = resolvedDark(scheme, systemDark);
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", pageColors(entry)[dark ? "dark" : "light"]);
}

export function themeBootScript(): string {
  return `(function(){try{var v=localStorage.getItem("${COLOR_SCHEME_KEY}");var scheme=v==="light"||v==="dark"?v:"system";var system=matchMedia("(prefers-color-scheme: dark)").matches;var dark=scheme==="dark"||(scheme!=="light"&&system);var root=document.documentElement;root.classList.toggle("dark",dark);root.style.colorScheme=dark?"dark":"light";var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",dark?"${THEME_COLOR_DARK}":"${THEME_COLOR_LIGHT}");}catch(e){}})();`;
}
