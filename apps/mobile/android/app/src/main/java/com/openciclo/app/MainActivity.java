package com.openciclo.app;

import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebView;
import android.widget.TextView;

import androidx.activity.OnBackPressedCallback;
import androidx.annotation.NonNull;

import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    // Twice in this time, and starting the page again is not the cure.
    private static final long RENDERER_RESTART_GAP_MS = 30_000;
    private static long lastRendererRestart = -RENDERER_RESTART_GAP_MS;
    /** Once per process: whether a phrase left on the clipboard was looked for. */
    private static boolean leftoverClipChecked = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugins must be registered before the bridge starts.
        registerPlugin(DeviceVaultPlugin.class);
        registerPlugin(PasswordManagerPlugin.class);
        super.onCreate(savedInstanceState);
        // Android keeps no picture of the diary for the recents screen, for every
        // account: once the app has left the front, recents shows it without its
        // content. Opening recents while the app is in front still shows it live;
        // only FLAG_SECURE (the app lock) hides that. Screenshots still work.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            setRecentsScreenshotEnabled(false);
        }
        Bridge bridge = getBridge();
        if (bridge == null || bridge.getWebView() == null) {
            // No WebView on this phone (Android System WebView disabled or missing):
            // Capacitor could not start. Say so plainly instead of crashing.
            showNoWebViewMessage();
            return;
        }
        // Until the page paints, show the window background (the splash color)
        // instead of the WebView's default white.
        bridge.getWebView().setBackgroundColor(Color.TRANSPARENT);
        bridge.addWebViewListener(rendererGone);
        getOnBackPressedDispatcher().addCallback(this, backButton);
    }

    // The page runs in its own process, which Android may end to free memory while the app is
    // behind another one. Unhandled, that closes the whole app. Start the page again instead:
    // as after a cold start, the lock asks again and the kept sign-in opens the diary.
    private final WebViewListener rendererGone = new WebViewListener() {
        @Override
        public boolean onRenderProcessGone(WebView webView, RenderProcessGoneDetail detail) {
            long now = SystemClock.elapsedRealtime();
            if (now - lastRendererRestart < RENDERER_RESTART_GAP_MS) return false;
            lastRendererRestart = now;
            getWindow().getDecorView().post(MainActivity.this::recreate);
            return true;
        }
    };

    // The page clears a copied phrase a minute later, unless Android closed the app before that.
    // Then the first moment in front after the next start does it (only then can it look).
    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (!hasFocus || leftoverClipChecked) return;
        leftoverClipChecked = true;
        DeviceVaultPlugin.clearPhraseClip(this);
    }

    // fontScale is in the manifest's configChanges, so a new system font size no longer
    // recreates the activity and the WebView keeps the text zoom it got at creation.
    // Apply the new scale the way the WebView does when it is created.
    // TODO(device check): verify on a phone or emulator, including Android 14's
    // non-linear font scaling (large scales grow small text more than big text).
    @Override
    public void onConfigurationChanged(@NonNull Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        Bridge bridge = getBridge();
        if (bridge == null || bridge.getWebView() == null) return;
        bridge.getWebView().getSettings().setTextZoom(Math.round(newConfig.fontScale * 100));
    }

    private void showNoWebViewMessage() {
        TextView message = new TextView(this);
        message.setText(R.string.no_webview_message);
        message.setGravity(Gravity.CENTER);
        message.setTextSize(18);
        int padding = Math.round(32 * getResources().getDisplayMetrics().density);
        message.setPadding(padding, padding, padding, padding);
        setContentView(message);
    }

    // Back asks the page first (window.cicloBack, apps/web/lib/client/android-back.ts):
    // it may close a sheet or undo an onboarding step. Otherwise the WebView goes back
    // in history. At the first screen, or on the lock screen, Android's default runs.
    private final OnBackPressedCallback backButton = new OnBackPressedCallback(true) {
        @Override
        public void handleOnBackPressed() {
            WebView webView = getBridge().getWebView();
            webView.evaluateJavascript("window.cicloBack ? window.cicloBack() : 'history'", result -> {
                if ("\"handled\"".equals(result)) return;
                if (!"\"exit\"".equals(result) && webView.canGoBack()) {
                    webView.goBack();
                    return;
                }
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            });
        }
    };
}
