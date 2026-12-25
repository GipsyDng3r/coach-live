package fr.coach.live;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.FrameLayout;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Ouvre SCP Gym dans la session de la personne et pose l'interface (assets/coach.js) par-dessus. */
public class MainActivity extends Activity {
  static final String HOST = "scpgym.usts.fr", HOME = "https://" + HOST + "/?ionic:animated=false";
  WebView web; FrameLayout box; View full; WebChromeClient.CustomViewCallback fullCb; String js = "";

  static byte[] all(InputStream in) throws java.io.IOException { java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream(); byte[] b = new byte[8192]; for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n); return o.toByteArray(); }
  static boolean ours(Uri u) { return "https".equals(u.getScheme()) && HOST.equals(u.getHost()); }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    try { for (String f : new String[] {"fonts.js", "art.js", "poses.js", "coach.js"}) try (InputStream in = getAssets().open(f)) { js += new String(all(in), StandardCharsets.UTF_8) + "\n"; } }
    catch (Exception e) { throw new RuntimeException(e); }
    web = new WebView(this);
    box = new FrameLayout(this);
    box.addView(web);
    setContentView(box);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setTextZoom(100);
    web.setBackgroundColor(0xFF15162F);
    web.addJavascriptInterface(this, "CoachNative");
    web.setWebViewClient(new WebViewClient() {
      @Override public void onPageFinished(WebView v, String url) { if (ours(Uri.parse(url))) v.evaluateJavascript(js, null); }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (!r.isForMainFrame() || ours(r.getUrl())) return false;
        String p = r.getUrl().getScheme();
        if ("https".equals(p) || "http".equals(p) || "mailto".equals(p) || "tel".equals(p))
          try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception ignored) { }
        return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='background:#15162f;color:#fff;font:18px sans-serif;padding:30vh 28px'><h2>SCP Gym ne répond pas</h2><p>Vérifie ta connexion, puis réessaie.</p><a href='" + HOME + "' style='display:block;background:#ff5a3c;color:#15162f;padding:18px;border-radius:18px;text-align:center;font-weight:bold;text-decoration:none'>Réessayer</a>", "text/html", "utf-8", null);
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onShowCustomView(View v, CustomViewCallback cb) { if (full != null) { cb.onCustomViewHidden(); return; } full = v; fullCb = cb; box.addView(v); web.setVisibility(View.GONE); box.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); }
      @Override public void onHideCustomView() { if (full == null) return; box.removeView(full); full = null; web.setVisibility(View.VISIBLE); box.setSystemUiVisibility(0); fullCb.onCustomViewHidden(); }
    });
    web.loadUrl(HOME);
  }

  /** L'écran ne reste allumé que pendant une séance. */
  @JavascriptInterface public void awake(boolean on) {
    runOnUiThread(() -> { if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
  }

  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    if (full != null) { web.getWebChromeClient().onHideCustomView(); return; }
    web.evaluateJavascript("!!(window.__coach&&__coach.back())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
  }
  @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
