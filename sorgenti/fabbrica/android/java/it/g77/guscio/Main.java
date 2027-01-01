package it.g77.guscio;
// G77 - guscio per le app Android, by Simone Gamba. L'app e' in assets/web.
import android.Manifest;
import android.app.Activity;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;

public class Main extends Activity {
    static final String ORIGINE = "https://app.g77/";
    WebView web; FrameLayout base; View grande; WebChromeClient.CustomViewCallback chiudi;
    ValueCallback<Uri[]> scelta; PermissionRequest attesa; GeolocationPermissions.Callback dove; String doveChi;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.rgb(28, 28, 30)); getWindow().setNavigationBarColor(Color.rgb(28, 28, 30));
        base = new FrameLayout(this); base.setBackgroundColor(Color.rgb(28, 28, 30)); web = new WebView(this); web.setBackgroundColor(Color.rgb(28, 28, 30));
        base.addView(web, new FrameLayout.LayoutParams(-1, -1)); setContentView(base);
        WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setGeolocationEnabled(true); s.setAllowFileAccess(false); s.setTextZoom(100);
        web.addJavascriptInterface(new Ponte(), "G77Telefono");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString(); if (!u.startsWith(ORIGINE)) return null;
                String p = r.getUrl().getPath(); p = p == null || p.length() < 2 ? "index.html" : p.substring(1);
                try { String t = tipo(p); return new WebResourceResponse(t, t.startsWith("text") || t.endsWith("json") ? "utf-8" : null, getAssets().open("web/" + p)); }
                catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Manca", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (r.getUrl().toString().startsWith(ORIGINE)) return false;
                String c = String.valueOf(r.getUrl().getScheme());
                if (c.equals("http") || c.equals("https") || c.equals("mailto") || c.equals("tel") || c.equals("geo")) try { startActivity(new Intent(c.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, r.getUrl())); } catch (ActivityNotFoundException e) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> c, FileChooserParams p) {
                if (scelta != null) scelta.onReceiveValue(null); scelta = c;
                try { startActivityForResult(p.createIntent(), 1); return true; } catch (ActivityNotFoundException e) { scelta = null; return false; }
            }
            @Override public void onPermissionRequest(PermissionRequest r) {
                List<String> l = new ArrayList<>();
                for (String x : r.getResources()) { if (x.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) l.add(Manifest.permission.CAMERA); if (x.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) l.add(Manifest.permission.RECORD_AUDIO); }
                if (!r.getOrigin().toString().startsWith("https://app.g77") || l.isEmpty()) { r.deny(); return; }
                if (hai(l)) r.grant(r.getResources()); else { attesa = r; requestPermissions(l.toArray(new String[0]), 2); }
            }
            @Override public void onGeolocationPermissionsShowPrompt(String o, GeolocationPermissions.Callback c) {
                List<String> l = Arrays.asList(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION);
                if (hai(l.subList(1, 2))) c.invoke(o, true, false); else { dove = c; doveChi = o; requestPermissions(l.toArray(new String[0]), 3); }
            }
            @Override public void onShowCustomView(View v, CustomViewCallback c) { if (grande != null) { c.onCustomViewHidden(); return; } grande = v; chiudi = c; base.addView(v, new FrameLayout.LayoutParams(-1, -1)); getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); }
            @Override public void onHideCustomView() { if (grande == null) return; base.removeView(grande); grande = null; chiudi.onCustomViewHidden(); getWindow().getDecorView().setSystemUiVisibility(0); }
        });
        if (b != null) web.restoreState(b); else web.loadUrl(ORIGINE + "index.html");
    }
    boolean hai(List<String> l) { for (String x : l) if (checkSelfPermission(x) != PackageManager.PERMISSION_GRANTED) return false; return true; }
    @Override public void onRequestPermissionsResult(int c, String[] p, int[] g) {
        boolean tutti = g.length > 0, uno = false; for (int x : g) { if (x == 0) uno = true; else tutti = false; }
        if (c == 2 && attesa != null) { if (tutti) attesa.grant(attesa.getResources()); else attesa.deny(); attesa = null; }
        if (c == 3 && dove != null) { dove.invoke(doveChi, uno, false); dove = null; }
    }
    @Override protected void onActivityResult(int c, int r, Intent d) { if (c == 1 && scelta != null) { Uri[] u = WebChromeClient.FileChooserParams.parseResult(r, d); scelta.onReceiveValue(u); scelta = null; } }
    @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); web.saveState(b); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { base.removeAllViews(); web.destroy(); super.onDestroy(); }
    @Override public void onBackPressed() { if (grande != null) web.getWebChromeClient().onHideCustomView(); else if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
    static String tipo(String n) {
        String e = n.substring(n.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (e) { case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css"; case "json": return "application/json"; case "svg": return "image/svg+xml"; case "png": return "image/png"; case "jpg": case "jpeg": return "image/jpeg"; case "webp": return "image/webp"; case "mp3": return "audio/mpeg"; case "wav": return "audio/wav"; case "mp4": return "video/mp4"; }
        return "application/octet-stream";
    }
    class Ponte {
        @JavascriptInterface public void salva(String nome, String tipo, String dati) {
            String n = nome == null ? "" : nome.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "_"); if (n.isEmpty()) n = "file"; String m;
            try {
                ContentValues v = new ContentValues(); v.put(MediaStore.Downloads.DISPLAY_NAME, n); v.put(MediaStore.Downloads.MIME_TYPE, tipo == null || tipo.isEmpty() ? "application/octet-stream" : tipo);
                Uri u = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(Base64.decode(dati, Base64.DEFAULT)); } m = "Salvato in Download: " + n;
            } catch (Exception e) { m = "Non riesco a salvare il file"; }
            final String f = m; runOnUiThread(() -> Toast.makeText(Main.this, f, Toast.LENGTH_LONG).show());
        }
    }
}
