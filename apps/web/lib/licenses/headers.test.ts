// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

// apps/ is AGPL-3.0-only and the rest of the repository Apache-2.0
// (apps/LICENSE.md). A file copied from outside apps/, or from a branch older
// than the change, would bring the other header in without anyone noticing.

const REPO = fileURLToPath(new URL("../../../../", import.meta.url));
const HEADER = /^(?:\/\/|#|--|\/\*|<!--) ?SPDX-License-Identifier: (\S+)/m;
const OTHER_LICENSES: Record<string, string> = {
  "apps/mobile/android/gradlew": "Apache-2.0",
  "apps/web/lib/brand/sea-mark.ts": "LicenseRef-OpenCiclo-Brand",
};

describe("license headers", () => {
  it("in apps/ all say AGPL-3.0-only, except the files with a license of their own", () => {
    const files = execFileSync("git", ["grep", "-lI", "SPDX-License-Identifier", "--", "apps"], { cwd: REPO, encoding: "utf8" })
      .split("\n")
      .filter(Boolean);
    expect(files.length).toBeGreaterThan(400);
    const wrong = files.flatMap((file) => {
      const license = HEADER.exec(readFileSync(`${REPO}${file}`, "utf8").slice(0, 1200))?.[1];
      return !license || license === (OTHER_LICENSES[file] ?? "AGPL-3.0-only") ? [] : [`${file}: ${license}`];
    });
    expect(wrong).toEqual([]);
  });
});
