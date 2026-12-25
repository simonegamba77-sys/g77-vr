package it.g77.foto360;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.util.Log;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;

/** Tiene acceso il server delle foto mentre guardi; si spegne da solo dopo 45 minuti senza richieste. */
public class FotoService extends Service {
    private Server server;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable guardia = new Runnable() { public void run() {
        if (server != null && System.currentTimeMillis() - server.ultima > 45 * 60000L) { stopSelf(); return; }
        h.postDelayed(this, 60000);
    } };

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent i, int f, int id) {
        NotificationChannel c = new NotificationChannel("foto", "G77 Foto 360", NotificationManager.IMPORTANCE_LOW);
        getSystemService(NotificationManager.class).createNotificationChannel(c);
        Notification n = new Notification.Builder(this, "foto").setContentTitle("G77 Foto 360").setContentText("Le tue foto sono pronte").setSmallIcon(R.mipmap.ic_launcher).build();
        if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC); else startForeground(1, n);
        if (server == null) {
            File d = new File(getFilesDir(), "dati"); d.mkdirs();
            server = new Server(d) { @Override protected InputStream web(String p) { try { return getAssets().open("web/" + p); } catch (IOException e) { return null; } } };
            try { server.avvia(); } catch (IOException e) { Log.e("G77Foto360", "server", e); server = null; stopSelf(); return START_NOT_STICKY; }
            h.postDelayed(guardia, 60000);
        }
        if (i != null && i.getStringExtra("chiave") != null) server.chiave = i.getStringExtra("chiave");
        server.ultima = System.currentTimeMillis();
        return START_NOT_STICKY;
    }

    @Override public void onDestroy() { h.removeCallbacks(guardia); if (server != null) server.ferma(); server = null; super.onDestroy(); }
}
