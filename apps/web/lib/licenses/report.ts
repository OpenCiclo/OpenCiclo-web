// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import path from "node:path";

import { API_BASE, IS_ANDROID_APP, IS_NATIVE_APP } from "@/lib/app-target";
import { collectLicenses, type LicenseReport } from "@/lib/licenses/collect";

/**
 * This build's third-party notices (/licenses and /licenses.json), gathered
 * from node_modules when the page is built (`next build` runs in apps/web).
 * The app builds add apps/mobile's packages, and Android's the Maven libraries.
 */
export function buildLicenseReport(): LicenseReport {
  const webDir = process.cwd();
  return collectLicenses(
    webDir,
    IS_NATIVE_APP
      ? // An https API base is a release export: a notice missing there fails the build.
        {
          mobileDir: path.join(webDir, "../mobile"),
          androidLibraries: IS_ANDROID_APP,
          release: API_BASE.startsWith("https://"),
        }
      : {},
  );
}
