// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { consentFacts, consentHostNotes, consentKinds, type SignupMethod } from "@/lib/client/signup-consent";
import { LOCALES, type Messages } from "@/lib/i18n";
import { loadLocale, messagesFor } from "@/lib/locales/registry";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (file: string) => readFileSync(path.join(root, file), "utf8");
const onboarding = read("app/onboarding/page.tsx");
const sheet = read("components/entry/consent-sheet.tsx");
const shell = read("components/entry/entry-shell.tsx");
const METHODS: SignupMethod[] = ["email", "phrase", "device"];

const count = (source: string, pattern: RegExp) => (source.match(pattern) ?? []).length;

// The page is not rendered in these tests, so check its source: a new button
// that sets the method directly would skip the consent.
describe("sign-up consent gate", () => {
  it("only opens the consent sheet when a way to start is picked", () => {
    for (const method of METHODS) expect(onboarding, method).toContain(`onClick={() => setAsking("${method}")}`);
    expect(count(onboarding, /<EntryOption\b/g)).toBe(METHODS.length);
    expect(onboarding).not.toMatch(/setMethod\(\s*["'](email|phrase|device)["']\s*\)/);
  });

  it("starts a way to sign up from the sheet's yes, and nowhere else", () => {
    const accept = onboarding.match(/function acceptConsent\(\) \{[\s\S]*?\n {2}\}/)?.[0] ?? "";
    expect(accept).toContain("if (!asking) return;");
    expect(accept).toContain("setMethod(asking)");
    expect(accept).toContain("generate()");
    expect(count(onboarding, /setMethod\(asking\)/g)).toBe(1);
    // The other call goes back to the choice.
    expect(count(onboarding, /setMethod\(/g)).toBe(2);
    expect(onboarding).toContain('setMethod("choose")');
    // Defined once, called once.
    expect(count(onboarding, /\bgenerate\(\)/g)).toBe(2);
    expect(count(onboarding, /\bacceptConsent\b/g)).toBe(2);
    expect(onboarding).toContain("<ConsentSheet method={asking} onAccept={acceptConsent}");
  });

  it("takes the yes only from its button, and opens the policy without leaving the page", () => {
    expect(count(sheet, /onAccept/g)).toBe(3); // the prop, its type and the button
    expect(sheet).toMatch(/onClick=\{onAccept\}>\s*\{t\.signupConsentAccept\}/);
    expect(sheet).toContain("<PolicyDialog");
    expect(sheet).not.toMatch(/href="\/privacy"/);
  });
});

describe("what the consent says", () => {
  const texts = async (locale: (typeof LOCALES)[number]): Promise<Messages> => {
    if (locale !== "es" && locale !== "en") await loadLocale(locale);
    return messagesFor(locale);
  };

  it.each(LOCALES)("%s: names every kind of data, what can be lost and the policy", async (locale) => {
    const t = await texts(locale);
    const kinds = consentKinds(t);
    expect(kinds).toHaveLength(10);
    expect(new Set(kinds).size).toBe(10);
    for (const kind of kinds) expect(kind.trim()).toBe(kind);
    expect(t.signupConsentAgree.split("{policy}")).toHaveLength(2);
    // Each way says how its own diary can be lost.
    expect(new Set(METHODS.map((method) => consentFacts(method, t).lost)).size).toBe(METHODS.length);
  });

  it("says a diary on the phone stays there, and what the host keeps for the others", async () => {
    const t = await texts("en");
    expect(consentFacts("device", t).kept).toBe(t.signupConsentDevice);
    expect(consentHostNotes("device", t)).toEqual([]);
    expect(consentHostNotes("phrase", t)).toEqual([t.signupConsentHost]);
    expect(consentHostNotes("email", t)).toEqual([t.signupConsentHost, t.signupConsentEmailPrint]);
  });
});

describe("entry screens", () => {
  it("leave the medical disclaimer to the pages after signing in", () => {
    for (const source of [shell, onboarding, read("app/unlock/page.tsx"), read("components/welcome-screen.tsx")]) {
      expect(source).not.toContain("t.disclaimer");
    }
    expect(read("components/app-shell.tsx")).toContain("{t.disclaimer}");
  });
});
