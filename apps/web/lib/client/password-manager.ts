// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

"use client";

import { useSyncExternalStore } from "react";

import { IS_NATIVE_APP } from "@/lib/app-target";
import type { Wallet } from "@/lib/crypto/wallet";
import type { Messages } from "@/lib/i18n";

// The phone's own password manager, in the apps: PasswordManagerPlugin.java and
// PasswordManagerPlugin.swift. It keeps the 12-word phrase, or an email with its
// password, only when the person asks for it: every call here follows a tap on a
// button or a box the person ticked. What it holds may be copied elsewhere (by
// default to their Google account, or by iCloud Keychain to their other Apple
// devices), so each of those buttons says so. Nothing of this reaches the Ciclo
// server, and nothing here logs. The web has lib/client/credentials.ts.

export type PasswordManagerPlugin = {
  /** Whether this phone can do it: Android 14+, where the system does it itself, and any iPhone Ciclo runs on. */
  status(): Promise<{ available: boolean }>;
  /** On an iPhone (iOS 26.2+) it also resolves when the person chose not to save: Apple does not say. */
  save(options: SavedEntry): Promise<void>;
  /** The entry the person picks. */
  read(): Promise<SavedEntry>;
};

/** What the manager keeps: the name it shows in its list, and the secret. */
export type SavedEntry = { id: string; password: string };

/**
 * Why nothing was saved or read. "cancelled": the person closed the sheet, so there is nothing to tell them.
 * On an iPhone, "nothing-saved" can also be a closed sheet: iOS does not tell them apart (`managerNothingSavedIos`).
 */
export type ManagerProblem = "cancelled" | "no-manager" | "nothing-saved" | "failed";

export type PasswordManager = {
  /** `null` when it was saved, or on an iPhone handed over (`managerSavedIos` says no more than that). Never throws. */
  save(entry: SavedEntry): Promise<ManagerProblem | null>;
  /** Never throws. */
  read(): Promise<{ entry: SavedEntry } | { problem: ManagerProblem }>;
};

const PROBLEMS: Record<string, ManagerProblem> = {
  CANCELLED: "cancelled",
  NO_MANAGER: "no-manager",
  NOTHING_SAVED: "nothing-saved",
};

function problemOf(cause: unknown): ManagerProblem {
  return PROBLEMS[(cause as { code?: string } | null)?.code ?? ""] ?? "failed";
}

export function passwordManager(plugin: Pick<PasswordManagerPlugin, "save" | "read">): PasswordManager {
  return {
    async save({ id, password }) {
      try {
        await plugin.save({ id, password });
        return null;
      } catch (cause) {
        return problemOf(cause);
      }
    },
    async read() {
      try {
        const { id, password } = await plugin.read();
        return { entry: { id, password } };
      } catch (cause) {
        return { problem: problemOf(cause) };
      }
    },
  };
}

/**
 * The 12 words as an entry. A manager replaces the entry that has the same
 * name, and a replaced phrase can be a lost diary, so the name ends in four
 * characters that come from this phrase: another diary gets another name, and
 * saving the same phrase again adds nothing.
 */
export function phraseEntry(label: string, wallet: Pick<Wallet, "mnemonic" | "pubkeyHash">): SavedEntry {
  return {
    id: `Ciclo · ${label} · ${wallet.pubkeyHash.slice(0, 4).toUpperCase()}`,
    password: wallet.mnemonic,
  };
}

export function emailEntry(email: string, password: string): SavedEntry {
  return { id: email.trim().toLowerCase(), password };
}

/** Whether the entry holds the 12 words (and not a password), whatever its name: some people type it in by hand. */
export function holdsPhrase({ password }: SavedEntry): boolean {
  return /^[a-z]+(\s+[a-z]+){11}$/i.test(password.trim());
}

/** What to tell the person, or `null` when they closed the sheet themselves. */
export function managerProblemText(problem: ManagerProblem, action: "save" | "read", t: Messages): string | null {
  if (problem === "cancelled") return null;
  if (problem === "no-manager") return t.managerNone;
  if (problem === "nothing-saved") return t.managerNothingSaved;
  return action === "save" ? t.managerNotSaved : t.errorGeneric;
}

let current: PasswordManager | null = null;
let looking: Promise<void> | null = null;
const listeners = new Set<() => void>();

async function look(): Promise<void> {
  const { registerPlugin } = await import("@capacitor/core");
  const plugin = registerPlugin<PasswordManagerPlugin>("PasswordManager");
  const { available } = await plugin.status();
  if (!available) return;
  current = passwordManager(plugin);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // A phone that cannot answer simply does not get the button.
  if (IS_NATIVE_APP) looking ??= look().catch(() => {});
  return () => listeners.delete(listener);
}

/** The phone's password manager, or `null` where Ciclo cannot use one: the web, Android 13 and older. */
export function usePasswordManager(): PasswordManager | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
