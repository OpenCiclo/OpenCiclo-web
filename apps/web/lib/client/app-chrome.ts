// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

/**
 * Pages with chrome of their own (the landing, Help, the console, the dev
 * playgrounds): neither the phone tab bar nor the desktop header shows there.
 */
export function hidesAppChrome(pathname: string): boolean {
  return (
    pathname === "/" ||
    pathname.startsWith("/dev-") ||
    pathname.startsWith("/help") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/console")
  );
}

/** Screens with the entry look (components/entry/): the first screen, sign-up and sign-in. */
export function isEntryScreen(pathname: string, signedIn: boolean): boolean {
  return pathname === "/onboarding" || pathname === "/unlock" || (pathname === "/app" && !signedIn);
}
