// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import { wrapFocus } from "./use-dialog-focus";

describe("Tab inside a dialog", () => {
  const items = ["close", "field", "save"];

  it("goes round at both ends and leaves the middle to the browser", () => {
    expect(wrapFocus(items, "save", false)).toBe("close");
    expect(wrapFocus(items, "close", true)).toBe("save");
    expect(wrapFocus(items, "close", false)).toBeNull();
    expect(wrapFocus(items, "field", true)).toBeNull();
  });

  it("comes in from the panel itself or from outside", () => {
    expect(wrapFocus(items, null, false)).toBe("close");
    expect(wrapFocus(items, "behind", true)).toBe("save");
  });

  it("does nothing in a dialog with nothing to focus", () => {
    expect(wrapFocus([], null, false)).toBeNull();
  });
});
