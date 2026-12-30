// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, describe, expect, it, vi } from "vitest";

import { copyText } from "./copy-text";

afterEach(() => vi.unstubAllGlobals());

describe("copyText", () => {
  it("says it copied only when it did", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    expect(await copyText("link")).toBe(true);
    expect(writeText).toHaveBeenCalledWith("link");
  });

  it("says no when the browser refuses or has no clipboard", async () => {
    vi.stubGlobal("navigator", { clipboard: { writeText: async () => Promise.reject(new Error("denied")) } });
    expect(await copyText("link")).toBe(false);
    vi.stubGlobal("navigator", {});
    expect(await copyText("link")).toBe(false);
  });
});
