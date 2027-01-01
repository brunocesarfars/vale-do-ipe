package com.brunocesarfars.biblioteca;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.os.Build;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;

/** Baixa a versão nova do próprio site da Biblioteca e a instala. O Android só aceita se a assinatura for a mesma. */
public class Atualiza extends BroadcastReceiver {
  static final String ENDERECO = Tela.BASE + "app/Biblioteca.apk";
  static volatile String estado = "";
  static Intent confirma;
  private static boolean baixando;

  static SharedPreferences guarda(Context c) { return c.getSharedPreferences("atualiza", Context.MODE_PRIVATE); }
  static boolean pode(Context c) { return c.getPackageManager().canRequestPackageInstalls(); }
  static long versao(Context c) { try { PackageInfo i = c.getPackageManager().getPackageInfo(c.getPackageName(), 0); return Build.VERSION.SDK_INT >= 28 ? i.getLongVersionCode() : i.versionCode; } catch (Exception e) { return 0; } }
  static boolean sozinho(Context c) { return Build.VERSION.SDK_INT >= 31 && pode(c) && estado.equals("pronta"); }

  static void baixa(Context c, long nova, String sha) {
    synchronized (Atualiza.class) { if (baixando || nova <= versao(c) || estado.equals("confirmar")) return; baixando = true; }
    File f = new File(c.getCacheDir(), "nova.apk");
    try {
      PackageInstaller p = c.getPackageManager().getPackageInstaller(); SharedPreferences g = guarda(c); int s = g.getInt("sessao", -1);
      if (g.getLong("versao", 0) == nova && s >= 0 && p.getSessionInfo(s) != null) { muda("pronta"); return; }
      for (PackageInstaller.SessionInfo i : p.getMySessions()) try { p.abandonSession(i.getSessionId()); } catch (Exception e) { }
      muda("baixando");
      File teste = new File(c.getExternalFilesDir(null), "teste.apk"); boolean t = (c.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0 && teste.exists();
      MessageDigest m = MessageDigest.getInstance("SHA-256"); HttpURLConnection h = t ? null : (HttpURLConnection) new URL(ENDERECO + "?v=" + nova).openConnection();
      if (h != null) { h.setConnectTimeout(15000); h.setReadTimeout(30000); if (h.getResponseCode() != 200) throw new Exception("http " + h.getResponseCode()); }
      try (InputStream e = t ? new FileInputStream(teste) : h.getInputStream(); OutputStream o = new FileOutputStream(f)) { byte[] b = new byte[65536]; int n; while ((n = e.read(b)) > 0) { m.update(b, 0, n); o.write(b, 0, n); } }
      finally { if (h != null) h.disconnect(); }
      StringBuilder x = new StringBuilder(); for (byte b : m.digest()) x.append(String.format("%02x", b)); if (!x.toString().equalsIgnoreCase(sha)) throw new Exception("arquivo incompleto");
      PackageInfo i = c.getPackageManager().getPackageArchiveInfo(f.getPath(), 0); if (i == null || !c.getPackageName().equals(i.packageName) || i.versionCode != nova) throw new Exception("arquivo trocado");
      PackageInstaller.SessionParams q = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL); q.setAppPackageName(c.getPackageName()); q.setSize(f.length());
      if (Build.VERSION.SDK_INT >= 31) q.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED);
      s = p.createSession(q);
      try (PackageInstaller.Session a = p.openSession(s); InputStream e = new FileInputStream(f)) { try (OutputStream o = a.openWrite("base", 0, f.length())) { byte[] b = new byte[65536]; int n; while ((n = e.read(b)) > 0) o.write(b, 0, n); a.fsync(o); } }
      g.edit().putInt("sessao", s).putLong("versao", nova).apply(); muda("pronta");
    } catch (Exception e) { android.util.Log.w("Biblioteca", "atualização", e); muda("erro"); }
    finally { f.delete(); baixando = false; }
  }

  static void instala(Context c) {
    int s = guarda(c).getInt("sessao", -1); if (s < 0 || !pode(c)) return;
    guarda(c).edit().clear().apply();
    try (PackageInstaller.Session a = c.getPackageManager().getPackageInstaller().openSession(s)) {
      muda("instalando");
      a.commit(PendingIntent.getBroadcast(c, s, new Intent(c, Atualiza.class), PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)).getIntentSender());
    } catch (Exception e) { android.util.Log.w("Biblioteca", "instalação", e); muda("erro"); }
  }

  @Override public void onReceive(Context c, Intent i) {
    int r = i.getIntExtra(PackageInstaller.EXTRA_STATUS, -99);
    if (r == PackageInstaller.STATUS_PENDING_USER_ACTION) { confirma = i.getParcelableExtra(Intent.EXTRA_INTENT); muda("confirmar"); if (Tela.atual != null) Tela.atual.confirmaInstalacao(); }
    else if (r != PackageInstaller.STATUS_SUCCESS) { android.util.Log.w("Biblioteca", "não instalou: " + i.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE)); confirma = null; muda(r == PackageInstaller.STATUS_FAILURE_ABORTED ? "recusada" : "erro"); }
  }
  static void muda(String e) { estado = e; Tela t = Tela.viva; if (t != null) t.avisaVersao(); }
}
