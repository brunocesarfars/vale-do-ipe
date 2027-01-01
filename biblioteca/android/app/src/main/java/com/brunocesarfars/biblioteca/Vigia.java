package com.brunocesarfars.biblioteca;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.TreeMap;
import org.json.JSONObject;

/** De tempos em tempos pergunta ao banco se o outro deixou um recado e avisa. Só lê o histórico, que não traz o texto. */
public class Vigia extends JobService {
  static final int TAREFA = 77; static final String CANAL = "recados";
  static SharedPreferences g(Context c) { return c.getSharedPreferences("vigia", MODE_PRIVATE); }

  static void liga(Context c, String json) {
    JobScheduler j = c.getSystemService(JobScheduler.class);
    if (json == null || json.isEmpty()) { g(c).edit().clear().apply(); j.cancel(TAREFA); return; }
    SharedPreferences.Editor e = g(c).edit().putString("dados", json); if (!g(c).contains("visto")) e.putLong("visto", System.currentTimeMillis()); e.apply();
    if (j.getPendingJob(TAREFA) == null) j.schedule(new JobInfo.Builder(TAREFA, new ComponentName(c, Vigia.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15 * 60000L).setPersisted(true).build());
  }
  /** Com o aplicativo aberto, o que chegou já foi visto. */
  static void visto(Context c) { if (g(c).contains("dados")) g(c).edit().putLong("visto", System.currentTimeMillis()).apply(); }

  @Override public boolean onStartJob(JobParameters p) {
    new Thread(() -> { boolean mal = false; try { if (Tela.atual == null) olha(getApplicationContext()); else visto(getApplicationContext()); } catch (Exception e) { mal = true; android.util.Log.w("Biblioteca", "vigia: " + e.getMessage()); } jobFinished(p, mal); }).start(); return true;
  }
  @Override public boolean onStopJob(JobParameters p) { return true; }

  private static String rede(String u, String corpo) throws Exception {
    HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
    try { h.setConnectTimeout(12000); h.setReadTimeout(12000); if (corpo != null) { h.setDoOutput(true); h.setRequestProperty("Content-Type", "application/x-www-form-urlencoded"); try (OutputStream o = h.getOutputStream()) { o.write(corpo.getBytes(StandardCharsets.UTF_8)); } }
      int r = h.getResponseCode(); if (r != 200) { String m = ""; try (InputStream e = h.getErrorStream()) { m = new String(Tela.tudo(e, 300), StandardCharsets.UTF_8).replaceAll("\\s+", " "); } catch (Exception x) { } throw new Exception("http " + r + " " + m); }
      try (InputStream e = h.getInputStream()) { return new String(Tela.tudo(e, 400000), StandardCharsets.UTF_8); } } finally { h.disconnect(); }
  }
  static void olha(Context c) throws Exception {
    String s = g(c).getString("dados", ""); if (s.isEmpty()) return; JSONObject d = new JSONObject(s), r; long v = g(c).getLong("visto", 0);
    boolean teste = (c.getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0 && d.has("teste");
    if (teste) r = d.getJSONObject("teste");
    else {
      JSONObject t = new JSONObject(rede("https://securetoken.googleapis.com/v1/token?key=" + d.getString("chave"), "grant_type=refresh_token&refresh_token=" + URLEncoder.encode(d.getString("renova"), "UTF-8")));
      String x = rede(d.getString("db") + "/biblioteca/historico.json?orderBy=%22%24key%22&limitToLast=25&auth=" + t.getString("id_token"), null); r = "null".equals(x.trim()) ? new JSONObject() : new JSONObject(x);
    }
    TreeMap<Long, String> n = new TreeMap<>(); long ult = v; JSONObject l = d.optJSONObject("livros");
    for (Iterator<String> i = r.keys(); i.hasNext();) { JSONObject x = r.optJSONObject(i.next()); if (x == null || !d.getString("quem").equals(x.optString("quem"))) continue; long ts = x.optLong("ts"); if (ts <= v) continue; ult = Math.max(ult, ts);
      String f = x.optString("txt"); if (!f.matches("(?s).*(nota|citação|bilhete|resenha|avaliou|pergunta|foto|cápsula|terminou|juntos?|junto até).*") && !f.contains("lido")) continue;
      String li = l == null ? "" : l.optString(x.optString("livro")); n.put(ts, f + (li.isEmpty() ? "" : " em “" + li + "”")); }
    g(c).edit().putLong("visto", ult).apply(); if (n.isEmpty()) return;
    ArrayList<String> f = new ArrayList<>(n.descendingMap().values()); String nome = d.getString("nome");
    NotificationManager m = c.getSystemService(NotificationManager.class); m.createNotificationChannel(new NotificationChannel(CANAL, "Recados de vocês", NotificationManager.IMPORTANCE_DEFAULT));
    Notification.InboxStyle e = new Notification.InboxStyle(); for (int i = 0; i < Math.min(5, f.size()); i++) e.addLine(f.get(i));
    PendingIntent ab = PendingIntent.getActivity(c, 2, new Intent(c, Tela.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    Notification.Builder b = new Notification.Builder(c, CANAL).setSmallIcon(R.drawable.aviso).setColor(0xFF1F4A38).setContentTitle(f.size() == 1 ? nome : nome + ", " + f.size() + " novidades").setContentText(f.get(0)).setContentIntent(ab).setAutoCancel(true); if (f.size() > 1) b.setStyle(e); else b.setStyle(new Notification.BigTextStyle().bigText(f.get(0)));
    m.notify(1, b.build());
  }
}
