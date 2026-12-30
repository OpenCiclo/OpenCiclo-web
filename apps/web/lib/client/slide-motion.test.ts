// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { describe, expect, it } from "vitest";

import { followStiffness } from "@/lib/client/slide-motion";

describe("slide motion", () => {
  it("keeps up with the finger close by, and catches up softer from far away", () => {
    expect(followStiffness(0)).toBe(followStiffness(0.1));
    expect(followStiffness(2)).toBeLessThan(followStiffness(0.1));
    expect(followStiffness(2)).toBe(followStiffness(0.8));
    expect(followStiffness(0.3)).toBeLessThan(followStiffness(0.2));
  });
});
