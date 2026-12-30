// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { UPGRADE_REQUIRED_CODE } from "@/lib/auth-codes";
import { CLIENT_HEADER, parseClientId } from "@/lib/client-version";

/**
 * Oldest app build the host still serves, from the optional
 * MIN_ANDROID_VERSION_CODE and MIN_IOS_VERSION_CODE. One each: a store can hold
 * a build back for days, so the two apps are not retired on the same day.
 * Unset or unreadable: every build is served.
 */
export function minVersionCode(platform: "android" | "ios"): number {
  const setting = platform === "ios" ? process.env.MIN_IOS_VERSION_CODE : process.env.MIN_ANDROID_VERSION_CODE;
  const value = Number.parseInt(setting ?? "", 10);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * A 426 for an app build older than its minimum (minVersionCode), else null.
 * Call it first in every API route the app uses, except sign-out and account
 * deletion: an old build with a session must always be able to end it and delete
 * the account. The web, and builds from before the header existed, are always
 * served: raise the minimum only once those builds are gone.
 */
export function rejectOutdatedClient(request: Request): Response | null {
  const client = parseClientId(request.headers.get(CLIENT_HEADER));
  // versionCode 0: a build made without apps/mobile/version.json baked in (a dev
  // build). It says nothing about its age, so it is served like a missing header.
  if (!client || client.platform === "web" || client.versionCode === 0) return null;
  if (client.versionCode >= minVersionCode(client.platform)) return null;
  return Response.json(
    { error: "This version of Ciclo is too old. Update it to continue.", code: UPGRADE_REQUIRED_CODE },
    { status: 426, headers: { "cache-control": "no-store" } },
  );
}
