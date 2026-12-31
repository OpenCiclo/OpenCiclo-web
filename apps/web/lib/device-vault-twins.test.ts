// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// The DeviceVault plugin exists twice: DeviceVaultPlugin.java and
// DeviceVaultPlugin.swift. The page calls both through one type
// (DeviceVaultPlugin in lib/device-vault.ts), and nothing else would notice a
// method that only one of them has: the call would fail on the other phone.
// This reads the sources.

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8").replaceAll("\r\n", "\n");
const java = read("../../mobile/android/app/src/main/java/com/openciclo/app/DeviceVaultPlugin.java");
const swift = read("../../mobile/ios/App/App/DeviceVaultPlugin.swift");
const type = /export type DeviceVaultPlugin = \{\n([\s\S]*?)\n\};/.exec(read("./device-vault.ts"))?.[1] ?? "";

const all = (source: string, pattern: RegExp) => [...source.matchAll(pattern)].map((match) => match[1]).sort();

const typed = all(type, /^ {2}(\w+)\??\(/gm);

describe("the DeviceVault plugin, on both phones", () => {
  it("has every method of the type on Android", () => {
    expect(typed.length).toBeGreaterThan(15);
    expect(all(java, /@PluginMethod[^\n]*\n\s+public void (\w+)\(PluginCall/g)).toEqual(typed);
  });

  it("has every method of the type on iOS, declared and written", () => {
    expect(all(swift, /CAPPluginMethod\(name: "(\w+)"/g)).toEqual(typed);
    expect(all(swift, /@objc func (\w+)\(_ call: CAPPluginCall\)/g)).toEqual(typed);
  });

  // Capacitor on iOS hands the page `undefined` for a plain `call.resolve()`, and
  // `const { data } = await plugin.readDiary()` then throws: a new install would
  // say it cannot open the diary. A read with nothing to give answers `[:]`.
  it("answers a read that finds nothing with an empty object on iOS", () => {
    for (const reader of ["readText", "readPlainSealed"]) {
      const body = new RegExp(`private func ${reader}\\([\\s\\S]*?\\n {4}\\}\\n`).exec(swift)?.[0] ?? "";
      expect(body, reader).toContain("call.resolve([:])");
      expect(body, reader).not.toContain("call.resolve()");
    }
  });

  // iOS opens an item behind the passcode just to list it, and asks for Face ID
  // to do so. The clean-up of old keys runs right after a diary opens, so a list
  // that did not skip those items asked a second time. The simulator's Keychain
  // never asks: only a real iPhone, or this, can tell.
  it("reads the iOS Keychain only in a way that says who may be asked", () => {
    const calls = swift.split("SecItemCopyMatching(query as CFDictionary").slice(0, -1);
    expect(calls).toHaveLength(2);
    const queries = calls.map((before) => before.slice(before.lastIndexOf("private func ")));
    for (const query of queries) {
      expect(query).toMatch(/kSecUseAuthenticationContext as String\] = context|kSecUseAuthenticationUISkip/);
    }
    expect(queries.find((query) => query.includes("kSecMatchLimitAll"))).toContain("kSecUseAuthenticationUISkip");
  });

  it("answers with the same error codes on both", () => {
    const used = (source: string) => new Set(all(source, /"([A-Z]+(?:_[A-Z]+)+)"/g));
    const codes = [...used(swift)].filter((code) => /^(IO|KEY|AUTH|INVALID)_/.test(code));
    expect(codes.length).toBeGreaterThan(4);
    for (const code of codes) expect(used(java), code).toContain(code);
  });
});
