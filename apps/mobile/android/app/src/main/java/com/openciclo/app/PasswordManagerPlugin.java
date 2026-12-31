// Copyright © 2026 Emma Flora Harbison & Luis Rey Sánchez
// SPDX-License-Identifier: AGPL-3.0-only

package com.openciclo.app;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;
import androidx.credentials.CreateCredentialResponse;
import androidx.credentials.CreatePasswordRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.GetPasswordOption;
import androidx.credentials.PasswordCredential;
import androidx.credentials.exceptions.CreateCredentialCancellationException;
import androidx.credentials.exceptions.CreateCredentialException;
import androidx.credentials.exceptions.CreateCredentialNoCreateOptionException;
import androidx.credentials.exceptions.CreateCredentialProviderConfigurationException;
import androidx.credentials.exceptions.CreateCredentialUnsupportedException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.credentials.exceptions.GetCredentialProviderConfigurationException;
import androidx.credentials.exceptions.GetCredentialUnsupportedException;
import androidx.credentials.exceptions.NoCredentialException;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.Collections;

/**
 * Hands the 12-word phrase, or an email and its password, to the password
 * manager the person uses, and gets them back at sign-in. Only when the person
 * asks: the web side (apps/web/lib/client/password-manager.ts) calls it from
 * the tap on a button, never on its own, and Android shows its own sheet.
 *
 * Android 14+ only, where the system does this itself. On older versions the
 * library needs Google Play services code (not free software), so the app does
 * not offer it there.
 *
 * Never log the phrase, the password, or what the exceptions say.
 */
@CapacitorPlugin(name = "PasswordManager")
public class PasswordManagerPlugin extends Plugin {
    /** The person closed the sheet. */
    private static final String CANCELLED = "CANCELLED";
    /** This phone has no password manager that can do it. */
    private static final String NO_MANAGER = "NO_MANAGER";
    /** The managers hold nothing for Ciclo. */
    private static final String NOTHING_SAVED = "NOTHING_SAVED";
    private static final String FAILED = "FAILED";

    /** { available }: whether to offer it at all. */
    @PluginMethod
    public void status(PluginCall call) {
        JSObject result = new JSObject();
        result.put("available", isAvailable(getContext()));
        call.resolve(result);
    }

    /** Offers { id, password } to the password manager. Resolves once it is saved. */
    @PluginMethod
    public void save(PluginCall call) {
        String id = call.getString("id");
        String password = call.getString("password");
        if (id == null || id.isEmpty() || password == null || password.isEmpty()) {
            call.reject("Nothing to save", "INVALID_ARGUMENT");
            return;
        }
        Activity activity = getActivity();
        if (activity == null || !isAvailable(activity)) {
            call.reject("No password manager", NO_MANAGER);
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                CredentialManager.create(activity).createCredentialAsync(
                    activity,
                    new CreatePasswordRequest(id, password),
                    null,
                    ContextCompat.getMainExecutor(activity),
                    new CredentialManagerCallback<CreateCredentialResponse, CreateCredentialException>() {
                        @Override
                        public void onResult(CreateCredentialResponse response) {
                            call.resolve();
                        }

                        @Override
                        public void onError(@NonNull CreateCredentialException error) {
                            call.reject("Not saved", saveErrorCode(error));
                        }
                    }
                );
            } catch (RuntimeException error) {
                call.reject("Not saved", FAILED);
            }
        });
    }

    /** Asks for something saved for Ciclo. Resolves { id, password }, the one the person picked. */
    @PluginMethod
    public void read(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null || !isAvailable(activity)) {
            call.reject("No password manager", NO_MANAGER);
            return;
        }
        activity.runOnUiThread(() -> {
            try {
                CredentialManager.create(activity).getCredentialAsync(
                    activity,
                    new GetCredentialRequest(Collections.singletonList(new GetPasswordOption())),
                    null,
                    ContextCompat.getMainExecutor(activity),
                    new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                        @Override
                        public void onResult(GetCredentialResponse response) {
                            Credential credential = response.getCredential();
                            if (!(credential instanceof PasswordCredential)) {
                                call.reject("Not read", FAILED);
                                return;
                            }
                            PasswordCredential saved = (PasswordCredential) credential;
                            JSObject result = new JSObject();
                            result.put("id", saved.getId());
                            result.put("password", saved.getPassword());
                            call.resolve(result);
                        }

                        @Override
                        public void onError(@NonNull GetCredentialException error) {
                            call.reject("Not read", readErrorCode(error));
                        }
                    }
                );
            } catch (RuntimeException error) {
                call.reject("Not read", FAILED);
            }
        });
    }

    private static boolean isAvailable(Context context) {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE
            && context.getPackageManager().hasSystemFeature(PackageManager.FEATURE_CREDENTIALS);
    }

    private static String saveErrorCode(CreateCredentialException error) {
        if (error instanceof CreateCredentialCancellationException) return CANCELLED;
        if (error instanceof CreateCredentialNoCreateOptionException
            || error instanceof CreateCredentialProviderConfigurationException
            || error instanceof CreateCredentialUnsupportedException) return NO_MANAGER;
        return FAILED;
    }

    private static String readErrorCode(GetCredentialException error) {
        if (error instanceof GetCredentialCancellationException) return CANCELLED;
        if (error instanceof NoCredentialException) return NOTHING_SAVED;
        if (error instanceof GetCredentialProviderConfigurationException
            || error instanceof GetCredentialUnsupportedException) return NO_MANAGER;
        return FAILED;
    }
}
