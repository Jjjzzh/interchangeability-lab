package cn.studyroom.interchange;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.IOException;

@SuppressWarnings("deprecation")
public final class MainActivity extends Activity {
    // This synthetic origin is served entirely from the APK. No Internet permission.
    private static final String HOME = "https://appassets.androidplatform.net/assets/index.html";
    private static final String BACK = "(function(){try{"
            + "if(typeof window.appBack==='function')return window.appBack()===true;"
            + "if(history.length>1){history.back();return true;}"
            + "}catch(e){}return false;})()";
    private WebView page;
    private boolean navigatingBack;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(80, 51, 246));
        if (Build.VERSION.SDK_INT >= 30) configureBars(getWindow(), frame);
        page = new WebView(this);
        page.setBackgroundColor(Color.rgb(247, 248, 255));
        frame.addView(page, new FrameLayout.LayoutParams(-1, -1));
        setContentView(frame);
        frame.requestApplyInsets();

        WebSettings settings = page.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setBlockNetworkLoads(true);
        settings.setGeolocationEnabled(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        WebView.setWebContentsDebuggingEnabled(false);
        page.setWebChromeClient(new WebChromeClient());
        page.setWebViewClient(new LocalPages(getAssets()));
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        page.loadUrl(HOME);
    }

    private static void configureBars(Window window, View root) {
        window.setDecorFitsSystemWindows(false);
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        window.setNavigationBarContrastEnforced(false);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets padding = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()
                    | WindowInsets.Type.mandatorySystemGestures());
            view.setPadding(padding.left, padding.top, padding.right, padding.bottom);
            return WindowInsets.CONSUMED;
        });
    }

    private void registerBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
    }

    @Override public void onBackPressed() {
        handleBack();
    }

    private void handleBack() {
        if (page == null || navigatingBack || isFinishing()) return;
        navigatingBack = true;
        page.evaluateJavascript(BACK, result -> {
            navigatingBack = false;
            if (!"true".equals(result) && !isDestroyed()) finish();
        });
    }

    @Override protected void onPause() {
        if (page != null) page.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (page != null) page.onResume();
    }

    @Override protected void onDestroy() {
        if (page != null) {
            ((FrameLayout) page.getParent()).removeView(page);
            page.destroy();
            page = null;
        }
        super.onDestroy();
    }

    private static final class LocalPages extends WebViewClient {
        private final AssetManager assets;
        private boolean retried;
        LocalPages(AssetManager source) { assets = source; }

        private static boolean isHome(Uri uri) {
            return HOME.equals(uri.buildUpon().fragment(null).build().toString());
        }

        @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !isHome(request.getUrl());
        }

        @Override public void onReceivedError(WebView view, WebResourceRequest request,
                                              WebResourceError error) {
            // Older providers may reject synthetic HTTPS URLs in fully offline mode.
            if (retried || !request.isForMainFrame() || !isHome(request.getUrl())) return;
            retried = true;
            try (InputStream src = assets.open("index.html");
                 ByteArrayOutputStream html = new ByteArrayOutputStream()) {
                byte[] buf = new byte[16384];
                int n;
                while ((n = src.read(buf)) != -1) html.write(buf, 0, n);
                view.loadDataWithBaseURL(HOME, html.toString("UTF-8"), "text/html", "UTF-8", HOME);
            } catch (IOException missing) {
                view.loadDataWithBaseURL(HOME, "<p>离线资料读取失败，请重新安装完整的应用包。</p>",
                        "text/html", "UTF-8", HOME);
            }
        }

        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (isHome(request.getUrl()) && "GET".equals(request.getMethod())) {
                try {
                    return new WebResourceResponse("text/html", "UTF-8",
                            assets.open("index.html", AssetManager.ACCESS_STREAMING));
                } catch (IOException missing) {
                    // Only the signed, packaged page can be served.
                }
            }
            return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                    null, new ByteArrayInputStream(new byte[0]));
        }
    }
}
