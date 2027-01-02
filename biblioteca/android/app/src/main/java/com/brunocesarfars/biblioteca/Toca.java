package com.brunocesarfars.biblioteca;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;

/** O audiobook na notificação, no rádio do carro e nos botões do volante. Com arquivo do aparelho, mantém o som com a tela apagada. */
public class Toca extends Service {
  private static final int N = 7;
  private static volatile JSONObject estado;
  private static volatile Toca vivo;
  private MediaSession sessao;
  private PowerManager.WakeLock trava;
  private volatile Bitmap arte;
  private volatile String arteDe = "";
  private final Handler relogio = new Handler(Looper.getMainLooper());
  /* Parado por muito tempo, sai da frente. */
  private final Runnable descansa = this::stopSelf;

  /** Chamado na linha principal. Texto vazio encerra. */
  static void muda(Context c, String j) {
    try { estado = j == null || j.isEmpty() ? null : new JSONObject(j); } catch (Exception e) { estado = null; }
    Toca t = vivo;
    if (estado == null) { if (t != null) t.stopSelf(); return; }
    if (t != null) t.mostra();
    else if (estado.optBoolean("toca")) try { c.startForegroundService(new Intent(c, Toca.class)); } catch (Exception e) { }
  }

  @Override public IBinder onBind(Intent i) { return null; }
  @Override public void onCreate() {
    super.onCreate(); vivo = this;
    getSystemService(NotificationManager.class).createNotificationChannel(new NotificationChannel("audio", "Audiobook tocando", NotificationManager.IMPORTANCE_LOW));
    trava = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "biblioteca:audio"); trava.setReferenceCounted(false);
    sessao = new MediaSession(this, "Biblioteca");
    sessao.setCallback(new MediaSession.Callback() {
      @Override public boolean onMediaButtonEvent(Intent i) { android.util.Log.i("Biblioteca", "botao de midia " + i.getParcelableExtra(Intent.EXTRA_KEY_EVENT)); return super.onMediaButtonEvent(i); }
      @Override public void onPlay() { Tela.controla("play"); }
      @Override public void onPause() { Tela.controla("pausa"); }
      @Override public void onStop() { Tela.controla("pausa"); }
      @Override public void onSkipToNext() { Tela.controla("vai"); }
      @Override public void onSkipToPrevious() { Tela.controla("volta"); }
      @Override public void onFastForward() { Tela.controla("vai"); }
      @Override public void onRewind() { Tela.controla("volta"); }
      @Override public void onSeekTo(long ms) { Tela.controla("ir:" + ms / 1000); }
    });
    sessao.setActive(true);
  }
  @Override public int onStartCommand(Intent i, int f, int n) { mostra(); if (estado == null || Tela.viva == null) stopSelf(); return START_NOT_STICKY; }

  private Notification.Action acao(int n, int icone, String nome, String q) {
    return new Notification.Action.Builder(Icon.createWithResource(this, icone), nome, PendingIntent.getBroadcast(this, n, new Intent(Tela.CONTROLE).setPackage(getPackageName()).putExtra("q", q), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE)).build();
  }
  private void mostra() {
    JSONObject e = estado; boolean toca = e != null && e.optBoolean("toca"); String t = e == null ? "Biblioteca" : e.optString("titulo"), a = e == null ? "" : e.optString("autor");
    if (e != null) {
      MediaMetadata.Builder m = new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE, t).putString(MediaMetadata.METADATA_KEY_ARTIST, a).putString(MediaMetadata.METADATA_KEY_ALBUM, "Biblioteca").putLong(MediaMetadata.METADATA_KEY_DURATION, e.optLong("dur"));
      if (arte != null) m.putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, arte);
      sessao.setMetadata(m.build());
      sessao.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY | PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_PLAY_PAUSE | PlaybackState.ACTION_SKIP_TO_NEXT | PlaybackState.ACTION_SKIP_TO_PREVIOUS | PlaybackState.ACTION_FAST_FORWARD | PlaybackState.ACTION_REWIND | PlaybackState.ACTION_SEEK_TO | PlaybackState.ACTION_STOP)
        .setState(toca ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, e.optLong("pos"), toca ? (float) e.optDouble("vel", 1) : 0f).build());
      busca(e.optString("capa"));
    }
    Intent abre = new Intent(this, Tela.class).setAction(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
    Notification.Builder b = new Notification.Builder(this, "audio").setSmallIcon(android.R.drawable.ic_media_play).setContentTitle(t).setContentText(a).setVisibility(Notification.VISIBILITY_PUBLIC).setOngoing(toca).setShowWhen(false)
      .setContentIntent(PendingIntent.getActivity(this, 30, abre, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
      .addAction(acao(31, android.R.drawable.ic_media_rew, "Voltar 15 segundos", "volta")).addAction(acao(toca ? 32 : 33, toca ? android.R.drawable.ic_media_pause : android.R.drawable.ic_media_play, toca ? "Pausar" : "Tocar", toca ? "pausa" : "play")).addAction(acao(34, android.R.drawable.ic_media_ff, "Avançar 30 segundos", "vai"))
      .setStyle(new Notification.MediaStyle().setMediaSession(sessao.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
    if (arte != null) b.setLargeIcon(arte);
    try { if (Build.VERSION.SDK_INT >= 29) startForeground(N, b.build(), android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK); else startForeground(N, b.build()); } catch (Exception x) { }
    relogio.removeCallbacks(descansa);
    if (toca && e.optBoolean("segue")) trava.acquire(6 * 3600000L); else if (trava.isHeld()) trava.release();
    if (!toca) relogio.postDelayed(descansa, 15 * 60000L);
  }
  private void busca(String u) {
    if (u.equals(arteDe)) return; arteDe = u; arte = null; if (!u.startsWith("https://")) return;
    new Thread(() -> {
      HttpURLConnection c = null;
      try { c = (HttpURLConnection) new URL(u).openConnection(); c.setConnectTimeout(8000); c.setReadTimeout(8000); byte[] d; try (InputStream i = c.getInputStream()) { d = Tela.tudo(i, 3000000); }
        BitmapFactory.Options o = new BitmapFactory.Options(); o.inJustDecodeBounds = true; BitmapFactory.decodeByteArray(d, 0, d.length, o); o.inSampleSize = Math.max(1, Math.max(o.outWidth, o.outHeight) / 600); o.inJustDecodeBounds = false; Bitmap b = BitmapFactory.decodeByteArray(d, 0, d.length, o);
        relogio.post(() -> { if (b != null && u.equals(arteDe) && vivo == this && estado != null) { arte = b; mostra(); } });
      } catch (Exception e) { } finally { if (c != null) c.disconnect(); }
    }).start();
  }
  @Override public void onTaskRemoved(Intent i) { stopSelf(); }
  @Override public void onDestroy() { vivo = null; relogio.removeCallbacksAndMessages(null); if (trava.isHeld()) trava.release(); sessao.setActive(false); sessao.release(); stopForeground(STOP_FOREGROUND_REMOVE); super.onDestroy(); }
}
