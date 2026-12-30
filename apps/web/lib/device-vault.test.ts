// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import {
  UnreadableDeviceDiaryError,
  decodeDeviceDiary,
  deviceLockReason,
  deviceVaultBackend,
  encodeDeviceDiary,
  phraseKeyIsGone,
} from "@/lib/device-vault";

describe("deviceLockReason (what the lock screen says)", () => {
  const rejection = (code: string) => Object.assign(new Error("plugin"), { code });

  it("maps each DeviceVaultPlugin code", () => {
    expect(deviceLockReason(rejection("AUTH_CANCELED"))).toBe("canceled");
    expect(deviceLockReason(rejection("AUTH_ERROR"))).toBe("canceled");
    expect(deviceLockReason(rejection("KEY_INVALIDATED"))).toBe("key-invalidated");
    expect(deviceLockReason(rejection("KEY_MISSING"))).toBe("no-key");
    expect(deviceLockReason(rejection("NO_PHRASE"))).toBe("no-key");
    expect(deviceLockReason(rejection("KEY_ERROR"))).toBe("key-error");
    expect(deviceLockReason(rejection("IO_ERROR"))).toBe("unreadable");
  });

  it("calls a damaged diary file unreadable, and anything else a key error", () => {
    expect(() => decodeDeviceDiary("{")).toThrow(UnreadableDeviceDiaryError);
    expect(deviceLockReason(new UnreadableDeviceDiaryError())).toBe("unreadable");
    expect(deviceLockReason(new Error("OperationError"))).toBe("key-error");
    expect(deviceLockReason(undefined)).toBe("key-error");
  });

  it("knows when only the 12 words can open the diary", () => {
    expect(phraseKeyIsGone(rejection("KEY_INVALIDATED"))).toBe(true);
    expect(phraseKeyIsGone(rejection("NO_PHRASE"))).toBe(true);
    expect(phraseKeyIsGone(rejection("AUTH_CANCELED"))).toBe(false);
    expect(phraseKeyIsGone(rejection("KEY_ERROR"))).toBe(false);
  });
});

const blob = { ciphertext: "c2VhbGVk", nonce: "bm9uY2U=", schemaVersion: 6 };

function memoryPlugin(initial?: string) {
  const state = { data: initial, writes: 0 };
  return {
    state,
    plugin: {
      readDiary: async () => (state.data === undefined ? {} : { data: state.data }),
      writeDiary: async ({ data }: { data: string }) => {
        state.data = data;
        state.writes += 1;
      },
    },
  };
}

describe("device diary file", () => {
  it("round-trips the blob and its version", () => {
    expect(decodeDeviceDiary(encodeDeviceDiary(blob, 3))).toEqual({ blob, version: 3 });
  });

  it("rejects damaged files instead of reading them as empty", () => {
    expect(() => decodeDeviceDiary("{")).toThrow();
    expect(() => decodeDeviceDiary(JSON.stringify({ format: 2, version: 1, ...blob }))).toThrow();
    expect(() => decodeDeviceDiary(JSON.stringify({ format: 1, version: 0, ...blob }))).toThrow();
    expect(() => decodeDeviceDiary(JSON.stringify({ format: 1, version: 1, ...blob, ciphertext: "" }))).toThrow();
  });
});

describe("device vault backend", () => {
  // The account a save is for: the host checks it, a device file ignores it.
  const ACCOUNT = "a".repeat(64);

  it("loads nothing when there is no file", async () => {
    const { plugin } = memoryPlugin();
    await expect(deviceVaultBackend(plugin).load()).resolves.toEqual({ blob: null, version: 0 });
  });

  it("saves on top of the version it was given", async () => {
    const { plugin, state } = memoryPlugin();
    const backend = deviceVaultBackend(plugin);
    await expect(backend.save(blob, 0, ACCOUNT)).resolves.toEqual({ ok: true, version: 1 });
    await expect(backend.save({ ...blob, ciphertext: "bmV3" }, 1, ACCOUNT)).resolves.toEqual({ ok: true, version: 2 });
    await expect(backend.load()).resolves.toEqual({ blob: { ...blob, ciphertext: "bmV3" }, version: 2 });
    expect(state.writes).toBe(2);
  });

  it("refuses a stale base and hands back the current blob", async () => {
    const { plugin, state } = memoryPlugin(encodeDeviceDiary(blob, 4));
    const result = await deviceVaultBackend(plugin).save({ ...blob, ciphertext: "b2xk" }, 3, ACCOUNT);
    expect(result).toEqual({ ok: false, current: { ...blob, version: 4 } });
    expect(state.writes).toBe(0);
  });

  it("never overwrites a damaged file", async () => {
    const { plugin, state } = memoryPlugin("not json");
    await expect(deviceVaultBackend(plugin).save(blob, 0, ACCOUNT)).rejects.toThrow();
    expect(state.data).toBe("not json");
  });

  it("refuses to save on top of a file that is gone, instead of reading it as an empty diary", async () => {
    const { plugin, state } = memoryPlugin();
    await expect(deviceVaultBackend(plugin).save(blob, 5, ACCOUNT)).rejects.toThrow("The device diary is gone");
    expect(state.writes).toBe(0);
  });
});
