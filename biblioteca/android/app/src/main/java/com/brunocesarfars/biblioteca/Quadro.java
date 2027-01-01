package com.brunocesarfars.biblioteca;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Shader;
import android.widget.RemoteViews;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** Quadro da tela inicial: o livro atual, com a capa, as fotos e até onde cada um foi. */
public class Quadro extends AppWidgetProvider {
  @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { pinta(c); }

  /** Chamado fora da linha principal: pode buscar a capa. */
  static void guarda(Context c, String json) {
    android.content.SharedPreferences g = c.getSharedPreferences("quadro", Context.MODE_PRIVATE); File f = new File(c.getFilesDir(), "capa.jpg");
    try {
      String capa = new JSONObject(json).optString("capa");
      if (!capa.equals(g.getString("capa", "")) || !f.exists()) { f.delete(); if (capa.startsWith("https://")) { Bitmap b = busca(capa); if (b != null) try (FileOutputStream s = new FileOutputStream(f)) { b.compress(Bitmap.CompressFormat.JPEG, 88, s); } } g.edit().putString("capa", f.exists() || capa.isEmpty() ? capa : "").apply(); }
      g.edit().putString("dados", json).apply(); pinta(c);
    } catch (Exception e) { android.util.Log.w("Biblioteca", "quadro", e); }
  }
  private static Bitmap busca(String u) {
    HttpURLConnection h = null;
    try { h = (HttpURLConnection) new URL(u).openConnection(); h.setConnectTimeout(9000); h.setReadTimeout(9000); byte[] d; try (InputStream e = h.getInputStream()) { d = Tela.tudo(e, 3000000); } return menor(d, 300); }
    catch (Exception e) { return null; } finally { if (h != null) h.disconnect(); }
  }
  private static Bitmap menor(byte[] d, int larg) { Bitmap b = BitmapFactory.decodeByteArray(d, 0, d.length); if (b == null || b.getWidth() < 40) return null; return Bitmap.createScaledBitmap(b, larg, Math.max(1, b.getHeight() * larg / b.getWidth()), true); }

  private static Bitmap rosto(String b64, String nome, int fundo, int letra) {
    int t = 108; Bitmap r = Bitmap.createBitmap(t, t, Bitmap.Config.ARGB_8888); Canvas c = new Canvas(r); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG); Bitmap f = null;
    try { if (b64.length() > 100) { byte[] d = android.util.Base64.decode(b64, 0); f = BitmapFactory.decodeByteArray(d, 0, d.length); } } catch (Exception e) { }
    if (f != null) { BitmapShader s = new BitmapShader(f, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP); Matrix m = new Matrix(); float e = (float) t / Math.min(f.getWidth(), f.getHeight()); m.setScale(e, e); s.setLocalMatrix(m); p.setShader(s); c.drawCircle(t / 2f, t / 2f, t / 2f, p); return r; }
    p.setColor(fundo); c.drawCircle(t / 2f, t / 2f, t / 2f, p); p.setColor(letra); p.setTextSize(56); p.setTextAlign(Paint.Align.CENTER); p.setTypeface(android.graphics.Typeface.create("serif", android.graphics.Typeface.BOLD)); c.drawText(nome.substring(0, 1), t / 2f, t / 2f + 20, p); return r;
  }
  private static Bitmap redonda(Bitmap b) { Bitmap r = Bitmap.createBitmap(b.getWidth(), b.getHeight(), Bitmap.Config.ARGB_8888); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG); p.setShader(new BitmapShader(b, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)); new Canvas(r).drawRoundRect(0, 0, b.getWidth(), b.getHeight(), 18, 18, p); return r; }

  static void pinta(Context c) {
    AppWidgetManager m = AppWidgetManager.getInstance(c); ComponentName n = new ComponentName(c, Quadro.class); if (m == null || m.getAppWidgetIds(n).length == 0) return;
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.quadro);
    v.setOnClickPendingIntent(R.id.tudo, PendingIntent.getActivity(c, 1, new Intent(c, Tela.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    try {
      JSONObject d = new JSONObject(c.getSharedPreferences("quadro", Context.MODE_PRIVATE).getString("dados", "{}")), p = d.optJSONObject("p"); String t = d.optString("titulo");
      v.setTextViewText(R.id.titulo, t.isEmpty() ? "Escolha o próximo livro" : t); v.setTextViewText(R.id.autor, d.optString("autor"));
      File f = new File(c.getFilesDir(), "capa.jpg"); Bitmap b = f.exists() && !d.optString("capa").isEmpty() ? BitmapFactory.decodeFile(f.getPath()) : null; if (b != null) v.setImageViewBitmap(R.id.capa, redonda(b)); else v.setImageViewResource(R.id.capa, R.mipmap.ic_launcher);
      if (p != null) for (String q : new String[] { "bruno", "fran" }) { JSONObject x = p.getJSONObject(q); boolean br = q.equals("bruno"); int k = x.optInt("pct");
        v.setImageViewBitmap(br ? R.id.foto1 : R.id.foto2, rosto(x.optString("foto"), x.optString("nome", "?"), br ? 0xFF2B6650 : 0xFFB8934A, br ? 0xFFFFFFFF : 0xFF241B08)); v.setProgressBar(br ? R.id.barra1 : R.id.barra2, 100, k, false); v.setTextViewText(br ? R.id.pct1 : R.id.pct2, k + "%"); }
    } catch (Exception e) { android.util.Log.w("Biblioteca", "quadro", e); }
    m.updateAppWidget(n, v);
  }
}
