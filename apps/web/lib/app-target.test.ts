// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { afterEach, describe, expect, it, vi } from "vitest";

import { APP_STORE_URL, IOS_APP_SHOWN, IS_ANDROID_APP, IS_IOS_APP, IS_NATIVE_APP, STORE_URL, apiUrl, appVersionLabel } from "@/lib/app-target";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("app target", () => {
  it("keeps web API calls same-origin when no Android base is baked in", () => {
    expect(IS_ANDROID_APP).toBe(false);
    expect(IS_IOS_APP).toBe(false);
    expect(IS_NATIVE_APP).toBe(false);
    expect(STORE_URL).toBeNull();
    expect(apiUrl("/api/vault")).toBe("/api/vault");
    expect(appVersionLabel()).toMatch(/^web/);
  });

  // Setting APP_STORE_URL is what publishes the iPhone passages of the policy.
  it("shows the iPhone app on the website only with a real App Store page", () => {
    expect(IOS_APP_SHOWN).toBe(APP_STORE_URL !== null);
    if (APP_STORE_URL !== null) expect(APP_STORE_URL).toMatch(/^https:\/\/apps\.apple\.com\/app\/id\d+$/);
  });

  it.each([
    ["android", true, false, false],
    ["ios", false, true, true],
  ])("knows it is the %s app", async (target, android, ios, iosShown) => {
    vi.stubEnv("NEXT_PUBLIC_CICLO_TARGET", target);
    vi.stubEnv("NEXT_PUBLIC_CICLO_VERSION_NAME", "1.2.3");
    vi.stubEnv("NEXT_PUBLIC_CICLO_COMMIT", "abc1234");
    vi.resetModules();
    const app = await import("@/lib/app-target");
    expect([app.IS_ANDROID_APP, app.IS_IOS_APP, app.IS_NATIVE_APP]).toEqual([android, ios, true]);
    expect(app.IOS_APP_SHOWN).toBe(iosShown || APP_STORE_URL !== null);
    expect(app.STORE_URL).toBe(android ? app.PLAY_STORE_URL : app.APP_STORE_URL);
    expect(app.appVersionLabel()).toMatch(/^1\.2\.3 \(\d+\) · abc1234$/);
  });
});
