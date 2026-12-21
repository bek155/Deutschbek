package uz.deutschbek.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.CookieManager;
import android.webkit.ServiceWorkerClient;
import android.webkit.ServiceWorkerController;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.InputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String HOST = "bek155.github.io";
    private static final String ROOT = "/Deutschbek/";
    private static final String HOME = "https://" + HOST + ROOT + "index.html";
    private static final int CHOOSE_FILE = 41;
    private WebView web;
    private ConnectivityManager connectivity;
    private ConnectivityManager.NetworkCallback networkCallback;
    private ValueCallback<Uri[]> chooser;

    private boolean appUrl(Uri url) {
        return "https".equals(url.getScheme()) && HOST.equals(url.getHost())
            && (url.getPort() == -1 || url.getPort() == 443)
            && url.getPath() != null && url.getPath().startsWith(ROOT);
    }

    // An HTTPS origin permits Cache Storage, secure-context APIs and the original
    // PWA service worker. Only bundled, public course assets are intercepted.
    // Supabase requests and optional audio downloads use the normal network.
    private WebResourceResponse localAsset(WebResourceRequest request) {
        Uri url = request.getUrl();
        if (!"GET".equals(request.getMethod()) || !appUrl(url)) return null;
        String path = url.getPath().substring(ROOT.length());
        if (path.isEmpty()) path = "index.html";
        if (path.contains("..") || path.indexOf('\\') >= 0) return null;
        try {
            InputStream data = getAssets().open("web/" + path);
            String lower = path.toLowerCase(Locale.ROOT);
            String mime = lower.endsWith(".html") ? "text/html"
                : lower.endsWith(".js") ? "application/javascript"
                : lower.endsWith(".css") ? "text/css"
                : lower.endsWith(".json") ? "application/json"
                : lower.endsWith(".webmanifest") ? "application/manifest+json"
                : lower.endsWith(".png") ? "image/png" : "application/octet-stream";
            Map<String, String> headers = new HashMap<>();
            headers.put("Cache-Control", "no-cache");
            headers.put("X-Content-Type-Options", "nosniff");
            return new WebResourceResponse(mime,
                mime.startsWith("image/") || mime.equals("application/octet-stream") ? null : "UTF-8",
                200, "OK", headers, data);
        } catch (IOException missing) {
            return null;
        }
    }

    private boolean connected() {
        Network n = connectivity.getActiveNetwork();
        NetworkCapabilities c = n == null ? null : connectivity.getNetworkCapabilities(n);
        return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
    }
    private void syncNetwork() {
        runOnUiThread(() -> { if (web != null) web.setNetworkAvailable(connected()); });
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        connectivity = (ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
        web = new WebView(this);
        web.setBackgroundColor(0xff0c0d1c);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);
        ServiceWorkerController.getInstance().getServiceWorkerWebSettings().setAllowFileAccess(false);
        ServiceWorkerController.getInstance().setServiceWorkerClient(new ServiceWorkerClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebResourceRequest request) {
                return localAsset(request);
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return localAsset(request);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                if (!request.isForMainFrame() || appUrl(request.getUrl())) return false;
                String scheme = request.getUrl().getScheme();
                if ("https".equals(scheme) || "http".equals(scheme) || "mailto".equals(scheme)) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl())); }
                    catch (Exception e) { Toast.makeText(MainActivity.this, "Havolani ochib bo‘lmadi", Toast.LENGTH_SHORT).show(); }
                }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (chooser != null) chooser.onReceiveValue(null);
                chooser = callback;
                try { startActivityForResult(params.createIntent(), CHOOSE_FILE); }
                catch (Exception e) { chooser.onReceiveValue(null); chooser = null; }
                return true;
            }
        });
        setContentView(web);
        syncNetwork();
        networkCallback = new ConnectivityManager.NetworkCallback() {
            @Override public void onAvailable(Network network) { syncNetwork(); }
            @Override public void onLost(Network network) { syncNetwork(); }
            @Override public void onCapabilitiesChanged(Network network, NetworkCapabilities capabilities) { syncNetwork(); }
        };
        connectivity.registerDefaultNetworkCallback(networkCallback);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == CHOOSE_FILE && chooser != null) {
            chooser.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(resultCode, data));
            chooser = null;
        }
    }
    @Override protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }
    @Override public void onBackPressed() {
        if (web.canGoBack()) { web.goBack(); return; }
        web.evaluateJavascript("(function(){var d=document.querySelector('dialog[open]');if(d){d.close();return true;}var b=document.querySelector('#view .back');if(b){b.click();return true;}var t=document.querySelector('#t1');if(t&&t.getAttribute('aria-current')!=='true'&&!document.querySelector('#app.hide')){t.click();return true;}return false;})()", result -> {
            if (!"true".equals(result) && !isFinishing()) new AlertDialog.Builder(this).setMessage("Ilovadan chiqasizmi?")
                .setNegativeButton("Yo‘q", null).setPositiveButton("Ha", (d,w) -> finish()).show();
        });
    }
    @Override protected void onDestroy() {
        if (networkCallback != null) connectivity.unregisterNetworkCallback(networkCallback);
        if (chooser != null) chooser.onReceiveValue(null);
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}
