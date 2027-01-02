package com.brunocesarfars.biblioteca;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.RenderProcessGoneDetail;
import android.widget.FrameLayout;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.google.android.gms.common.moduleinstall.ModuleInstall;
import com.google.android.gms.common.moduleinstall.ModuleInstallRequest;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.mlkit.vision.barcode.common.Barcode;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanner;
import com.google.mlkit.vision.codescanner.GmsBarcodeScannerOptions;
import com.google.mlkit.vision.codescanner.GmsBarcodeScanning;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/** Mostra a Biblioteca e empresta a ela o que só o Android tem: conta Google, leitor de código, arquivos e leitura de loja. */
public class Tela extends Activity {
  static final String BASE = "https://brunocesarfars.github.io/vale-do-ipe/biblioteca/";
  static final String CLIENTE = "879465585990-66s12n2snbnfcr7f630c6ftkcb7pri87.apps.googleusercontent.com";
  static final String[] LOJAS = { "amazon.com.br", "amzn.to", "a.co", "mercadolivre.com.br", "mercadolivre.com", "magazineluiza.com.br", "magalu.com", "magazinevoce.com.br", "americanas.com.br", "shopee.com.br", "casasbahia.com.br", "travessa.com.br", "leitura.com.br", "martinsfontespaulista.com.br", "estantevirtual.com.br", "thomasnelson.com.br", "vidanova.com.br", "mundocristao.com.br", "sheddpublicacoes.com.br", "editorafiel.com.br", "editoravida.com.br", "hagnos.com.br", "ultimato.com.br", "cpad.com.br", "paulinas.com.br", "paulus.com.br" };
  static final int SALVAR = 7, ESCOLHER = 8;
  static final String ORIGEM = "https://brunocesarfars.github.io", RECEBIDO = "https://arquivo.biblioteca.invalid/livro";
  private android.webkit.ValueCallback<Uri[]> escolha;
  private Uri fotoNova;
  private String pedeAviso;
  private volatile Uri recebido;
  private volatile String nomeRecebido;
  private android.speech.tts.TextToSpeech voz;
  private boolean vozPronta, ocupado;
  private volatile boolean livre;
  /** viva: existe; atual: está na frente. */
  static volatile Tela viva, atual;
  private final android.os.Handler relogio = new android.os.Handler(android.os.Looper.getMainLooper());
  private WebView web;
  private FrameLayout quadro;
  private String agente, aSalvar;
  private boolean caiu;
  private final ExecutorService fundo = Executors.newFixedThreadPool(3);

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    quadro = new FrameLayout(this);
    setContentView(quadro);
    viva = this; convite(this); ouveControles();
    if (b == null) guardaRecebido(getIntent());
    cria(b);
    if (android.os.Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::volta);
  }

  private void cria(Bundle b) {
    if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.papel));
    WebSettings s = web.getSettings(); s.setMediaPlaybackRequiresUserGesture(false);
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false);
    agente = s.getUserAgentString().replace("; wv", "").replaceFirst("Version/\\S+ ", "");
    web.setOverScrollMode(android.view.View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
    web.setHapticFeedbackEnabled(true);
    web.addJavascriptInterface(new Ponte(), "Nativo");
    web.setWebChromeClient(new android.webkit.WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, android.webkit.ValueCallback<Uri[]> c, FileChooserParams p) {
        if (escolha != null) escolha.onReceiveValue(null);
        escolha = c; ocupado = true;
        String[] t = p.getAcceptTypes(); if (t != null && t.length > 0 && t[0].startsWith("image/")) { try { pegaFoto(); return true; } catch (Exception e) { } }
        try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE), ESCOLHER); } catch (Exception e) { escolha = null; return false; }
        return true;
      }
    });
    web.setWebViewClient(new WebViewClient() {
      /** O arquivo aberto de fora só é entregue à própria Biblioteca. */
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        if (!r.getUrl().toString().startsWith(RECEBIDO)) return null;
        java.util.Map<String, String> h = new java.util.HashMap<>(); h.put("Access-Control-Allow-Origin", ORIGEM); h.put("Cache-Control", "no-store");
        try { Uri u = recebido; if (u == null) throw new Exception(); return new WebResourceResponse("application/octet-stream", null, 200, "OK", h, getContentResolver().openInputStream(u)); }
        catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Sumiu", h, new java.io.ByteArrayInputStream(new byte[0])); }
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        // As páginas do ebook são endereços blob criados pela própria Biblioteca, dentro de um quadro sem scripts.
        // O player do YouTube também vive num quadro; o resto com toque abre fora.
        if (!r.isForMainFrame() && (!r.hasGesture() || "blob".equals(r.getUrl().getScheme()) || doYoutube(r.getUrl()))) return false;
        Uri u = r.getUrl();
        if (u.toString().startsWith(BASE)) return false;
        if ("https".equals(u.getScheme())) try { ocupado = true; tocando = false; arruma(); startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
      }
      @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap i) { if (u.startsWith(BASE)) caiu = false; }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) semRede(); }
      @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) { if (r.isForMainFrame()) semRede(); }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { quadro.removeAllViews(); web.destroy(); cria(null); return true; }
    });
    quadro.addView(web);
    if (b == null || web.restoreState(b) == null) web.loadUrl(BASE);
  }

  /** Nunca tela branca: sem internet na primeira abertura, avisa e deixa tentar de novo. */
  private void semRede() {
    caiu = true;
    web.loadDataWithBaseURL(null, "<html lang=pt-BR><meta name=viewport content='width=device-width'><body style='margin:0;background:#F9F6EF;color:#26241F;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center;font:18px/1.5 serif'><b>A Biblioteca não conseguiu abrir</b><span style='padding:0 28px'>Confira a internet e toque em Recarregar. O que você já marcou continua guardado.</span><a href='" + BASE + "' style='background:#1F4A38;color:#fff;border-radius:10px;padding:14px 24px;font:600 17px sans-serif;text-decoration:none'>Recarregar</a></body></html>", "text/html", "utf-8", null);
  }

  /** Câmera e galeria na mesma escolha. */
  private void pegaFoto() {
    java.io.File d = new java.io.File(getCacheDir(), "foto"), f = new java.io.File(d, "nova.jpg"); d.mkdirs(); f.delete(); fotoNova = androidx.core.content.FileProvider.getUriForFile(this, getPackageName() + ".arquivos", f);
    Intent cam = new Intent(android.provider.MediaStore.ACTION_IMAGE_CAPTURE).putExtra(android.provider.MediaStore.EXTRA_OUTPUT, fotoNova).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); cam.setClipData(android.content.ClipData.newRawUri("foto", fotoNova));
    Intent e = Intent.createChooser(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), "Foto");
    if (cam.resolveActivity(getPackageManager()) != null) e.putExtra(Intent.EXTRA_INITIAL_INTENTS, new android.os.Parcelable[] { cam });
    startActivityForResult(e, ESCOLHER);
  }
  @Override public void onRequestPermissionsResult(int p, String[] n, int[] r) { super.onRequestPermissionsResult(p, n, r); if (pedeAviso != null) { responde(pedeAviso, getSystemService(android.app.NotificationManager.class).areNotificationsEnabled() ? "sim" : "nao", null); pedeAviso = null; } }

  private static boolean doYoutube(Uri u) { String h = u.getHost(), p = u.getPath(); return "https".equals(u.getScheme()) && h != null && p != null && (h.equals("www.youtube.com") || h.equals("www.youtube-nocookie.com")) && p.startsWith("/embed"); }
  private String linkRecebido;
  private void guardaRecebido(Intent i) {
    if (i == null) return;
    String t = Intent.ACTION_SEND.equals(i.getAction()) && !i.hasExtra(Intent.EXTRA_STREAM) ? i.getStringExtra(Intent.EXTRA_TEXT) : null; if (t != null) { linkRecebido = t.length() > 2000 ? t.substring(0, 2000) : t; return; }
    Uri u = Intent.ACTION_VIEW.equals(i.getAction()) ? i.getData() : Intent.ACTION_SEND.equals(i.getAction()) ? (Uri) i.getParcelableExtra(Intent.EXTRA_STREAM) : null;
    if (u == null || !"content".equals(u.getScheme()) || (getPackageName() + ".").equals(u.getAuthority())) return;
    String n = null;
    try (android.database.Cursor c = getContentResolver().query(u, new String[] { android.provider.OpenableColumns.DISPLAY_NAME }, null, null, null)) { if (c != null && c.moveToFirst()) n = c.getString(0); } catch (Exception e) { }
    nomeRecebido = n == null ? "livro" : n; recebido = u;
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); guardaRecebido(i); if ((recebido != null || linkRecebido != null) && web != null) web.evaluateJavascript("window.__chegou&&__chegou()", null); }

  private void volta() { if (!caiu && web.canGoBack()) web.goBack(); else finish(); }
  @Override public void onBackPressed() { volta(); }
  @Override protected void onSaveInstanceState(Bundle b) { super.onSaveInstanceState(b); if (!caiu) web.saveState(b); }
  /* A versão nova entra quando a pessoa sai do aplicativo, nunca com livro ou formulário aberto. */
  private final Runnable trocaVersao = () -> { if (livre && !ocupado && Atualiza.sozinho(this)) Atualiza.instala(getApplicationContext()); };
  @Override protected void onStop() { super.onStop(); if (web != null && !segue) web.onPause(); relogio.postDelayed(trocaVersao, 2500); }
  @Override protected void onStart() { super.onStart(); if (web != null) web.onResume(); relogio.removeCallbacks(trocaVersao); }
  void avisaVersao() { runOnUiThread(() -> { if (web != null && !isDestroyed()) web.evaluateJavascript("window.__versao&&__versao()", null); }); }
  void confirmaInstalacao() { runOnUiThread(() -> { Intent i = Atualiza.confirma; if (i == null) return; ocupado = true; try { startActivity(i); } catch (Exception e) { Atualiza.muda("erro"); } }); }

  /** O convite vem só no arquivo enviado em mãos; fica guardado para as atualizações, que chegam sem ele. */
  static String convite(android.content.Context c) {
    String v = ""; try (InputStream e = c.getAssets().open("convite.txt")) { v = new String(tudo(e, 200), StandardCharsets.UTF_8).trim(); } catch (Exception x) { }
    android.content.SharedPreferences g = c.getSharedPreferences("convite", MODE_PRIVATE);
    if (v.isEmpty()) return g.getString("c", ""); if (!v.equals(g.getString("c", ""))) g.edit().putString("c", v).apply(); return v;
  }

  @Override protected void onResume() { super.onResume(); atual = this; ocupado = false; Vigia.visto(this); try { getSystemService(android.app.NotificationManager.class).cancel(1); } catch (Exception e) { } avisaVersao(); web.onResume(); if (caiu) { caiu = false; web.loadUrl(BASE); } }
  @Override protected void onPause() { atual = null; Vigia.visto(this); if (!tocando && !naJanela() && !segue) web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { if (viva == this) { viva = null; Toca.muda(this, ""); } try { unregisterReceiver(controles); } catch (Exception e) { } relogio.removeCallbacksAndMessages(null); if (voz != null) voz.shutdown(); fundo.shutdownNow(); quadro.removeAllViews(); web.destroy(); super.onDestroy(); }

  /* Janelinha flutuante do audiobook: o vídeo segue à vista por cima dos outros aplicativos. */
  static final String CONTROLE = "com.brunocesarfars.biblioteca.CONTROLE";
  private boolean tocando;
  private final android.content.BroadcastReceiver controles = new android.content.BroadcastReceiver() {
    @Override public void onReceive(android.content.Context c, Intent i) { String q = i.getStringExtra("q"); if (q != null) controla(q); }
  };
  /** O arquivo do aparelho continua tocando com o aplicativo fora da tela; o YouTube, não. */
  private volatile boolean segue;
  static void controla(String q) { Tela t = viva; if (t != null) t.runOnUiThread(() -> { if (t.web != null && !t.isDestroyed()) t.web.evaluateJavascript("window.__controle&&__controle(" + JSONObject.quote(q) + ")", null); }); }
  private void ouveControles() { android.content.IntentFilter f = new android.content.IntentFilter(CONTROLE); if (android.os.Build.VERSION.SDK_INT >= 33) registerReceiver(controles, f, RECEIVER_NOT_EXPORTED); else registerReceiver(controles, f, getPackageName() + ".CONTROLE", null); }
  private boolean temJanela() { return getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_PICTURE_IN_PICTURE); }
  private boolean naJanela() { return isInPictureInPictureMode(); }
  private android.app.RemoteAction botao(int n, int icone, String nome, String q) {
    android.app.PendingIntent p = android.app.PendingIntent.getBroadcast(this, n, new Intent(CONTROLE).setPackage(getPackageName()).putExtra("q", q), android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE);
    return new android.app.RemoteAction(android.graphics.drawable.Icon.createWithResource(this, icone), nome, nome, p);
  }
  private android.app.PictureInPictureParams janela() {
    android.app.PictureInPictureParams.Builder b = new android.app.PictureInPictureParams.Builder().setAspectRatio(new android.util.Rational(16, 9)).setActions(java.util.Arrays.asList(
      botao(21, android.R.drawable.ic_media_rew, "Voltar 15 segundos", "volta"), botao(22, tocando ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, tocando ? "Pausar" : "Tocar", "toca"), botao(23, android.R.drawable.ic_media_ff, "Avançar 30 segundos", "vai")));
    if (android.os.Build.VERSION.SDK_INT >= 31) b.setAutoEnterEnabled(tocando).setSeamlessResizeEnabled(true);
    return b.build();
  }
  private void arruma() { if (temJanela()) try { setPictureInPictureParams(janela()); } catch (Exception e) { } }
  private boolean flutua() { try { return temJanela() && enterPictureInPictureMode(janela()); } catch (Exception e) { return false; } }
  @Override protected void onUserLeaveHint() { super.onUserLeaveHint(); if (tocando && !ocupado && android.os.Build.VERSION.SDK_INT < 31) flutua(); }
  @Override public void onPictureInPictureModeChanged(boolean sim, android.content.res.Configuration c) { super.onPictureInPictureModeChanged(sim, c); if (web != null) web.evaluateJavascript("window.__janela&&__janela(" + sim + ")", null); }

  private void responde(String id, String valor, String erro) {
    runOnUiThread(() -> {
      if (isDestroyed() || web.getUrl() == null || !web.getUrl().startsWith(BASE)) return;
      web.evaluateJavascript("window.__nativo&&__nativo(" + JSONObject.quote(id) + "," + (valor == null ? "null" : JSONObject.quote(valor)) + "," + (erro == null ? "null" : JSONObject.quote(erro)) + ")", null);
    });
  }

  static boolean lojaConhecida(URL u) {
    if (!"https".equals(u.getProtocol()) || u.getPort() != -1 || u.getUserInfo() != null) return false;
    String h = u.getHost().toLowerCase(Locale.ROOT);
    for (String l : LOJAS) if (h.equals(l) || h.endsWith("." + l)) return true;
    return false;
  }

  class Ponte {
    @JavascriptInterface public String convite() {
      return Tela.convite(Tela.this);
    }

    @JavascriptInterface public void entrar(String id) {
      ocupado = true;
      runOnUiThread(() -> {
        GetCredentialRequest p = new GetCredentialRequest.Builder().addCredentialOption(new GetSignInWithGoogleOption.Builder(CLIENTE).build()).build();
        CredentialManager.create(Tela.this).getCredentialAsync(Tela.this, p, new CancellationSignal(), getMainExecutor(), new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
          @Override public void onResult(GetCredentialResponse r) {
            Credential c = r.getCredential();
            try {
              if (c instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) responde(id, GoogleIdTokenCredential.createFrom(c.getData()).getIdToken(), null);
              else responde(id, null, "O Google devolveu uma conta que o aplicativo não reconhece.");
            } catch (Exception e) { responde(id, null, "O Google não deixou entrar (" + e.getMessage() + ")."); }
          }
          @Override public void onError(GetCredentialException e) {
            responde(id, null, e instanceof GetCredentialCancellationException ? "A escolha da conta foi fechada antes de terminar." : e instanceof androidx.credentials.exceptions.NoCredentialException ? "O Android não ofereceu nenhuma conta Google. Confira se há uma conta em Configurações, Contas, e atualize o Google Play Services. (sem credencial)" : "O Google não deixou entrar (" + e.getClass().getSimpleName() + ": " + e.getMessage() + ").");
          }
        });
      });
    }

    @JavascriptInterface public void escanear(String id) {
      ocupado = true;
      runOnUiThread(() -> {
        GmsBarcodeScanner l = GmsBarcodeScanning.getClient(Tela.this, new GmsBarcodeScannerOptions.Builder().setBarcodeFormats(Barcode.FORMAT_EAN_13).enableAutoZoom().build());
        ModuleInstall.getClient(Tela.this).installModules(ModuleInstallRequest.newBuilder().addApi(l).build());
        l.startScan().addOnSuccessListener(c -> responde(id, c.getRawValue(), null)).addOnCanceledListener(() -> responde(id, "", null))
          .addOnFailureListener(e -> responde(id, null, "O leitor do Android ainda está sendo preparado. Tente de novo em um minuto ou digite o ISBN no campo acima."));
      });
    }

    @JavascriptInterface public void salvar(String nome, String tipo, String texto) {
      runOnUiThread(() -> {
        aSalvar = texto; ocupado = true;
        try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(tipo).putExtra(Intent.EXTRA_TITLE, nome), SALVAR); }
        catch (Exception e) { aSalvar = null; responde("salvo", null, "Este celular não deixou escolher onde salvar."); }
      });
    }

    /** Cores da barra de cima e da de baixo, com ícones claros ou escuros conforme o fundo. */
    @JavascriptInterface public void barras(String cima, String baixo) {
      runOnUiThread(() -> {
        try {
          int a = android.graphics.Color.parseColor(cima), b = android.graphics.Color.parseColor(baixo);
          android.view.Window j = getWindow(); j.setStatusBarColor(a); j.setNavigationBarColor(b); quadro.setBackgroundColor(a);
          android.view.View d = j.getDecorView(); int f = d.getSystemUiVisibility() & ~(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
          if (android.graphics.Color.luminance(a) > .18f) f |= android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
          if (android.graphics.Color.luminance(b) > .18f) f |= android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
          d.setSystemUiVisibility(f);
        } catch (Exception e) { }
      });
    }

    /** Nome e endereço do arquivo que outro aplicativo mandou abrir; vale uma vez. */
    @JavascriptInterface public String linkRecebido() { String t = linkRecebido; linkRecebido = null; return t == null ? "" : t; }
    /** Diz se o audiobook está tocando: só então minimizar vira janelinha. */
    @JavascriptInterface public void janelinha(boolean toca) { runOnUiThread(() -> { if (tocando != toca) { tocando = toca; arruma(); } }); }
    /** Situação do audiobook para a notificação e o rádio do carro; vazio encerra. */
    @JavascriptInterface public void tocador(String json) { runOnUiThread(() -> { if (isDestroyed()) return; try { JSONObject o = json.isEmpty() ? null : new JSONObject(json); segue = o != null && o.optBoolean("segue") && o.optBoolean("toca"); } catch (Exception e) { segue = false; } Toca.muda(getApplicationContext(), json); }); }
    @JavascriptInterface public void flutua() { runOnUiThread(() -> { if (!Tela.this.flutua()) responde("janela", null, "sem janela"); }); }
    /** Tela quase apagada enquanto o audiobook toca. */
    @JavascriptInterface public void brilho(boolean escuro) { runOnUiThread(() -> { android.view.WindowManager.LayoutParams p = getWindow().getAttributes(); p.screenBrightness = escuro ? 0.01f : android.view.WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE; getWindow().setAttributes(p); }); }
    @JavascriptInterface public String recebido() {
      String n = nomeRecebido; if (recebido == null || n == null) return ""; nomeRecebido = null;
      return "{\"nome\":" + JSONObject.quote(n) + ",\"url\":" + JSONObject.quote(RECEBIDO + "?" + System.currentTimeMillis()) + "}";
    }

    /** Lê um parágrafo em voz alta com a voz do próprio Android e responde quando termina. */
    @JavascriptInterface public void falar(String id, String texto, float ritmo) {
      runOnUiThread(() -> {
        if (voz != null && vozPronta) { fala(id, texto, ritmo); return; }
        if (voz != null) voz.shutdown();
        voz = new android.speech.tts.TextToSpeech(Tela.this, r -> runOnUiThread(() -> {
          int l = r == android.speech.tts.TextToSpeech.SUCCESS && voz != null ? voz.setLanguage(new Locale("pt", "BR")) : -9;
          if (l < 0) { vozPronta = false; responde(id, null, l == -9 ? "O Android não tem leitura em voz alta ligada. Procure por Conversão de texto em voz nas Configurações." : "Falta a voz em português. Baixe em Configurações, Conversão de texto em voz."); return; }
          voz.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SPEECH).build());
          voz.setOnUtteranceProgressListener(new android.speech.tts.UtteranceProgressListener() {
            @Override public void onStart(String i) { }
            @Override public void onDone(String i) { responde(i, "ok", null); }
            @Override public void onError(String i) { responde(i, null, "A voz parou de responder. Toque em ouvir de novo."); }
            @Override public void onStop(String i, boolean b) { responde(i, "parou", null); }
          });
          vozPronta = true; fala(id, texto, ritmo);
        }));
      });
    }
    @JavascriptInterface public void calar() { runOnUiThread(() -> { if (voz != null) voz.stop(); }); }

    @JavascriptInterface public int versao() { return (int) Atualiza.versao(Tela.this); }
    @JavascriptInterface public String nomeVersao() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; } }
    /** Dados do livro atual para o quadro da tela inicial. */
    @JavascriptInterface public void quadro(String json) { fundo.execute(() -> Quadro.guarda(getApplicationContext(), json)); }
    @JavascriptInterface public boolean poeQuadro() { android.appwidget.AppWidgetManager m = android.appwidget.AppWidgetManager.getInstance(Tela.this); if (m == null || !m.isRequestPinAppWidgetSupported()) return false; ocupado = true; return m.requestPinAppWidget(new android.content.ComponentName(Tela.this, Quadro.class), null, null); }
    @JavascriptInterface public void vigia(String json) { Vigia.liga(getApplicationContext(), json); }
    @JavascriptInterface public void pedeAviso(String id) {
      runOnUiThread(() -> { if (getSystemService(android.app.NotificationManager.class).areNotificationsEnabled()) { responde(id, "sim", null); return; } if (android.os.Build.VERSION.SDK_INT < 33) { responde(id, "nao", null); return; } pedeAviso = id; ocupado = true; requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 9); });
    }
    @JavascriptInterface public String estadoVersao() { return Atualiza.estado; }
    @JavascriptInterface public boolean podeInstalar() { return Atualiza.pode(Tela.this); }
    @JavascriptInterface public boolean instalaSozinho() { return android.os.Build.VERSION.SDK_INT >= 31; }
    @JavascriptInterface public void livre(boolean sim) { livre = sim; }
    @JavascriptInterface public void baixaVersao(int nova, String sha) { fundo.execute(() -> Atualiza.baixa(getApplicationContext(), nova, sha)); }
    @JavascriptInterface public void instalaJa() { runOnUiThread(() -> { if (Atualiza.confirma != null) confirmaInstalacao(); else Atualiza.instala(getApplicationContext()); }); }
    /** Abre a tela do Android em que a pessoa autoriza a Biblioteca a se atualizar. */
    @JavascriptInterface public void pedeInstalar() { runOnUiThread(() -> { ocupado = true; try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()))); } catch (Exception e) { } }); }

    @JavascriptInterface public void toque() { runOnUiThread(() -> web.performHapticFeedback(android.view.HapticFeedbackConstants.KEYBOARD_TAP)); }

    /** Tela acesa enquanto a pessoa está na tela de leitura. */
    @JavascriptInterface public void acesa(boolean sim) {
      runOnUiThread(() -> { if (sim) getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); });
    }

    /** Guarda a retrospectiva na galeria e, se pedido, abre a lista de aplicativos para compartilhar. */
    @JavascriptInterface public void imagem(String id, String nome, String b64, boolean partilha) {
      fundo.execute(() -> {
        try {
          if (android.os.Build.VERSION.SDK_INT < 29) throw new Exception("Neste Android não dá para salvar direto. Tire um print da imagem.");
          byte[] d = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
          android.content.ContentValues v = new android.content.ContentValues();
          v.put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, nome); v.put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "image/jpeg"); v.put(android.provider.MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Biblioteca");
          Uri u = getContentResolver().insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
          if (u == null) throw new Exception("Não consegui salvar na galeria.");
          try (OutputStream s = getContentResolver().openOutputStream(u)) { s.write(d); }
          if (partilha) runOnUiThread(() -> {
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri(nome, u));
            ocupado = true;
            startActivity(Intent.createChooser(i, "Compartilhar retrospectiva"));
          });
          responde(id, "ok", null);
        } catch (Exception e) { responde(id, null, e.getMessage() == null ? "Não consegui salvar a imagem." : e.getMessage()); }
      });
    }

    /** Só lê páginas das lojas conhecidas, inclusive depois de cada desvio. */
    @JavascriptInterface public void ler(String id, String endereco) {
      fundo.execute(() -> {
        HttpURLConnection c = null;
        try {
          URL u = new URL(endereco);
          for (int i = 0; i < 6; i++) {
            if (!lojaConhecida(u)) throw new Exception("loja desconhecida");
            c = (HttpURLConnection) u.openConnection();
            c.setInstanceFollowRedirects(false); c.setConnectTimeout(10000); c.setReadTimeout(12000);
            c.setRequestProperty("User-Agent", agente); c.setRequestProperty("Accept", "text/html,application/json;q=0.9,*/*;q=0.8"); c.setRequestProperty("Accept-Language", "pt-BR,pt;q=0.9");
            int k = c.getResponseCode();
            if (k >= 300 && k < 400 && c.getHeaderField("Location") != null) { u = new URL(u, c.getHeaderField("Location")); c.disconnect(); continue; }
            if (k >= 400) throw new Exception("http " + k);
            String t = String.valueOf(c.getContentType()).toLowerCase(Locale.ROOT);
            Charset cs = t.contains("iso-8859-1") ? StandardCharsets.ISO_8859_1 : StandardCharsets.UTF_8;
            try (InputStream e = c.getInputStream()) { responde(id, new String(tudo(e, 4000000), cs), null); }
            return;
          }
          throw new Exception("muitos desvios");
        } catch (Exception e) { responde(id, null, String.valueOf(e.getMessage())); }
        finally { if (c != null) c.disconnect(); }
      });
    }
  }

  private void fala(String id, String t, float ritmo) {
    voz.setSpeechRate(Math.max(.5f, Math.min(2.5f, ritmo)));
    if (voz.speak(t, android.speech.tts.TextToSpeech.QUEUE_FLUSH, null, id) != android.speech.tts.TextToSpeech.SUCCESS) { vozPronta = false; responde(id, null, "A voz não começou. Tente de novo."); }
  }

  static byte[] tudo(InputStream e, int max) throws java.io.IOException {
    ByteArrayOutputStream s = new ByteArrayOutputStream(); byte[] b = new byte[16384]; int n;
    while (s.size() < max && (n = e.read(b)) > 0) s.write(b, 0, n);
    return s.toByteArray();
  }

  @Override protected void onActivityResult(int p, int r, Intent d) {
    super.onActivityResult(p, r, d);
    if (p == ESCOLHER) { android.webkit.ValueCallback<Uri[]> c = escolha; escolha = null;
      if (r == RESULT_OK && d != null && d.getClipData() != null && d.getClipData().getItemCount() > 1) { Uri[] v = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < v.length; i++) v[i] = d.getClipData().getItemAt(i).getUri(); fotoNova = null; if (c != null) c.onReceiveValue(v); return; }
      Uri u = d != null ? d.getData() : null; if (u == null && fotoNova != null && new java.io.File(getCacheDir(), "foto/nova.jpg").length() > 0) u = fotoNova; fotoNova = null; if (c != null) c.onReceiveValue(r == RESULT_OK && u != null ? new Uri[] { u } : null); return; }
    if (p != SALVAR) return;
    String t = aSalvar; aSalvar = null;
    if (r != RESULT_OK || d == null || d.getData() == null || t == null) return;
    try (OutputStream s = getContentResolver().openOutputStream(d.getData(), "wt")) { s.write(t.getBytes(StandardCharsets.UTF_8)); responde("salvo", "ok", null); }
    catch (Exception e) { responde("salvo", null, "Não consegui salvar o arquivo."); }
  }
}
