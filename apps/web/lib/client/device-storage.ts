// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

import { registerPlugin } from "@capacitor/core";

import { androidPendingSignupStore } from "@/lib/client/pending-signup";
import { androidPhraseStore } from "@/lib/client/phrase-store";
import { deviceVaultBackend, type DeviceVaultPlugin } from "@/lib/device-vault";
import { androidHostedCopyStore } from "@/lib/hosted-copy";

// The apps only. Load it with `import()` behind IS_NATIVE_APP so the web never
// loads Capacitor. The plugin is DeviceVaultPlugin.java (Android) or
// DeviceVaultPlugin.swift (iOS) in apps/mobile: same methods, same error codes.
export const deviceVault = registerPlugin<DeviceVaultPlugin>("DeviceVault");

export const deviceBackend = deviceVaultBackend(deviceVault);

/** "Keep me signed in" for hosted accounts in the app: Keystore, not WebView storage. */
export const hostedPhraseStore = androidPhraseStore(deviceVault, { local: localStorage, session: sessionStorage });

/** The sealed copy of a hosted diary that opens read-only without a connection. */
export const hostedCopyStore = androidHostedCopyStore(deviceVault);

/** An email sign-up waiting for its code, sealed in Keystore. */
export const pendingSignupStore = androidPendingSignupStore(deviceVault);
