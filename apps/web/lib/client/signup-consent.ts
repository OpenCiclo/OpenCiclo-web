// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import type { Messages } from "@/lib/i18n";

// The sign-up consent (components/entry/consent-sheet.tsx). Health data needs an
// explicit yes before a diary exists, so picking a way to start only opens the
// sheet: the way itself opens with "I agree" there. The yes is not stored
// anywhere, and each way asks for its own, because what can be lost differs.

export type SignupMethod = "email" | "phrase" | "device";

/** What the sheet says about one way: where the diary is kept, and how it can be lost. */
export function consentFacts(method: SignupMethod, t: Messages): { kept: string; lost: string } {
  if (method === "device") return { kept: t.signupConsentDevice, lost: t.signupConsentLosePhone };
  return { kept: t.signupConsentEncrypted, lost: method === "email" ? t.signupConsentLosePassword : t.signupConsentLosePhrase };
}

/** The kinds of data a diary can hold, one by one. */
export function consentKinds(t: Messages): string[] {
  return t.signupConsentKinds.split(" · ");
}

/** What the host keeps for one way, under the list of kinds: nothing for a diary on the phone. */
export function consentHostNotes(method: SignupMethod, t: Messages): string[] {
  if (method === "device") return [];
  return method === "email" ? [t.signupConsentHost, t.signupConsentEmailPrint] : [t.signupConsentHost];
}
