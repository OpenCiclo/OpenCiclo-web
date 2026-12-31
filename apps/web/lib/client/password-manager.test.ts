// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it, vi } from "vitest";

import {
  emailEntry,
  holdsPhrase,
  managerProblemText,
  passwordManager,
  phraseEntry,
  type PasswordManagerPlugin,
} from "@/lib/client/password-manager";
import { createWallet } from "@/lib/crypto/wallet";
import { messages } from "@/lib/i18n";

const WEB = fileURLToPath(new URL("../..", import.meta.url));
const read = (path: string) => readFileSync(join(WEB, path), "utf8").replaceAll("\r\n", "\n");

/** What Capacitor throws for `call.reject(message, code)`. */
const rejected = (code?: string) => Object.assign(new Error("Not saved"), code ? { code } : {});

function fakePlugin(over: Partial<PasswordManagerPlugin> = {}) {
  return {
    save: vi.fn(async () => {}),
    read: vi.fn(async () => ({ id: "ana@example.com", password: "secret-1" })),
    ...over,
  };
}

describe("the phone's password manager", () => {
  it("saves an entry and says nothing went wrong", async () => {
    const plugin = fakePlugin();
    expect(await passwordManager(plugin).save({ id: "a", password: "b" })).toBeNull();
    expect(plugin.save).toHaveBeenCalledExactlyOnceWith({ id: "a", password: "b" });
  });

  it("gives back the entry the person picks", async () => {
    expect(await passwordManager(fakePlugin()).read()).toEqual({ entry: { id: "ana@example.com", password: "secret-1" } });
  });

  it.each([
    ["CANCELLED", "cancelled"],
    ["NO_MANAGER", "no-manager"],
    ["NOTHING_SAVED", "nothing-saved"],
    ["FAILED", "failed"],
    ["UNIMPLEMENTED", "failed"],
    [undefined, "failed"],
  ])("answers %s with %s, and never throws", async (code, problem) => {
    const fail = async () => {
      throw rejected(code);
    };
    const manager = passwordManager(fakePlugin({ save: fail, read: fail }));
    expect(await manager.save({ id: "a", password: "b" })).toBe(problem);
    expect(await manager.read()).toEqual({ problem });
  });

  it("says nothing when the person closed the sheet, and why in any other case", () => {
    const t = messages.en;
    expect(managerProblemText("cancelled", "save", t)).toBeNull();
    expect(managerProblemText("no-manager", "save", t)).toBe(t.managerNone);
    expect(managerProblemText("nothing-saved", "read", t)).toBe(t.managerNothingSaved);
    expect(managerProblemText("failed", "save", t)).toBe(t.managerNotSaved);
    expect(managerProblemText("failed", "read", t)).toBe(t.errorGeneric);
  });
});

describe("entries", () => {
  it("names each phrase after itself, so another diary does not replace it", () => {
    const [one, two] = [createWallet(), createWallet()];
    const entry = phraseEntry("Super private mode", one);
    expect(entry.password).toBe(one.mnemonic);
    expect(entry.id).toMatch(/^Ciclo · Super private mode · [0-9A-F]{4}$/);
    expect(phraseEntry("Super private mode", one)).toEqual(entry);
    // One in 65,536 pairs would share the four characters.
    if (one.pubkeyHash.slice(0, 4) !== two.pubkeyHash.slice(0, 4)) {
      expect(phraseEntry("Super private mode", two).id).not.toBe(entry.id);
    }
    // The name is on screen in the manager's list: no word of the phrase in it.
    expect(phraseEntry("", one).id.toLowerCase().split(/\W+/)).not.toContain(one.mnemonic.split(" ")[0]);
  });

  it("names an email account after its address, and keeps the password as typed", () => {
    expect(emailEntry("  Ana@Example.com ", " Two spaces ")).toEqual({ id: "ana@example.com", password: " Two spaces " });
  });

  it("tells the 12 words from a password, whatever the entry is called", () => {
    const { mnemonic } = createWallet();
    expect(holdsPhrase({ id: "ana@example.com", password: mnemonic })).toBe(true);
    expect(holdsPhrase({ id: "x", password: `  ${mnemonic.toUpperCase().replaceAll(" ", "\n")} ` })).toBe(true);
    expect(holdsPhrase({ id: "ana@example.com", password: "correct horse battery staple" })).toBe(false);
    expect(holdsPhrase({ id: "ana@example.com", password: "secret-1" })).toBe(false);
  });
});

describe("only when the person asks", () => {
  function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return sources(path);
      return /\.(ts|tsx)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name) ? [path] : [];
    });
  }
  const files = ["app", "components", "lib"]
    .flatMap((dir) => sources(join(WEB, dir)))
    .map((path) => relative(WEB, path).replaceAll("\\", "/"));

  // The forms whose box this is; the button lives in components/password-manager.tsx.
  const FORMS = ["app/onboarding/page.tsx", "app/settings/page.tsx", "components/add-email-sign-in.tsx"];

  it("saves from one button and three forms, nowhere else", () => {
    const savers = files.filter((path) => /\bmanager\.save\(/.test(read(path)));
    expect(savers.sort()).toEqual([...FORMS, "components/password-manager.tsx"].sort());
  });

  it.each(FORMS)("%s: the box starts unticked, and an unticked box saves nothing", (path) => {
    const source = read(path);
    expect(source).toContain("const [keepInManager, setKeepInManager] = useState(false);");
    expect(source).toContain("<SaveInManagerOption");
    for (const [line] of source.matchAll(/^.*\bmanager\.save\(.*$/gm)) expect(line).toMatch(/keepInManager && manager\b/);
  });

  it("asks for a saved entry from the sign-in button, never on opening the page", () => {
    const readers = files.filter((path) => /\bmanager\.read\(/.test(read(path)));
    expect(readers).toEqual(["app/unlock/page.tsx"]);
    const calls = [...read("app/unlock/page.tsx").matchAll(/signInFromManager\(\)/g)];
    // Its definition and the button's onClick.
    expect(calls).toHaveLength(2);
    expect(read("app/unlock/page.tsx")).toContain("onClick={() => void signInFromManager()}");
  });

  it("says next to each of them where the copy may go", () => {
    const component = read("components/password-manager.tsx");
    expect(component).toContain("{t.managerSaveHint}");
    expect(component).toContain("{t.managerSavePasswordHint}");
    for (const t of Object.values(messages)) {
      expect(t.managerSaveHint).toContain("Google");
      expect(t.managerSavePasswordHint).toContain("Google");
    }
  });
});

describe("the Android plugin", () => {
  const java = read("../mobile/android/app/src/main/java/com/openciclo/app/PasswordManagerPlugin.java");

  it("has the methods the page calls, and is registered", () => {
    const type = /export type PasswordManagerPlugin = \{\n([\s\S]*?)\n\};/.exec(read("lib/client/password-manager.ts"))?.[1] ?? "";
    const typed = [...type.matchAll(/^ {2}(\w+)\(/gm)].map((match) => match[1]).sort();
    expect(typed).toEqual(["read", "save", "status"]);
    const methods = [...java.matchAll(/@PluginMethod\n\s+public void (\w+)\(PluginCall/g)].map((match) => match[1]).sort();
    expect(methods).toEqual(typed);
    expect(java).toContain('@CapacitorPlugin(name = "PasswordManager")');
    expect(read("../mobile/android/app/src/main/java/com/openciclo/app/MainActivity.java")).toContain(
      "registerPlugin(PasswordManagerPlugin.class);",
    );
  });

  it("logs nothing and passes on none of the library's messages", () => {
    expect(java).not.toMatch(/\bLog\.|Logger\.|System\.(out|err)|printStackTrace|getMessage\(|getErrorMessage\(/);
    // `call.reject(message, code, exception)` would hand the exception over.
    for (const [call] of java.matchAll(/call\.reject\([^;]*;/g)) expect(call).toMatch(/^call\.reject\("[^"]*", [^,]+\);$/);
    const web = read("lib/client/password-manager.ts") + read("components/password-manager.tsx");
    expect(web).not.toMatch(/console\./);
  });

  it("adds no Google Play services code", () => {
    const gradle = read("../mobile/android/app/build.gradle");
    expect(gradle).toContain('implementation "androidx.credentials:credentials:');
    expect(gradle).not.toMatch(/implementation .*(play-services|com\.google\.android\.gms)/);
  });
});
