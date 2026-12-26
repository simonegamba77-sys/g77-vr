package it.g77.foto360;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.widget.Toast;

/**
 * G77 Foto 360 - by Simone Gamba
 * Mostra lo splash G77 e apre nel browser la pagina
 * le tue foto a 360 gradi.
 */
public class MainActivity extends Activity {
    static final String URL = "http://localhost:" + Server.PORTA + "/foto360/visore/";
    private boolean opened = false;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        startForegroundService(new Intent(this, FotoService.class));
        float dp = getResources().getDisplayMetrics().density;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER);
        root.setBackgroundColor(Color.BLACK);
        root.setPadding((int) (24 * dp), (int) (24 * dp), (int) (24 * dp), (int) (24 * dp));

        ImageView img = new ImageView(this);
        img.setImageResource(R.mipmap.ic_launcher);
        int s = (int) (150 * dp);
        root.addView(img, new LinearLayout.LayoutParams(s, s));

        TextView title = new TextView(this);
        title.setText("G77 Foto 360");
        title.setTextColor(Color.WHITE);
        title.setTextSize(32);
        title.setTypeface(Typeface.DEFAULT_BOLD);
        title.setGravity(Gravity.CENTER);
        title.setPadding(0, (int) (20 * dp), 0, 0);
        root.addView(title);

        TextView by = new TextView(this);
        by.setText("by Simone Gamba");
        by.setTextColor(Color.parseColor("#99EBEBF5"));
        by.setTextSize(18);
        by.setGravity(Gravity.CENTER);
        root.addView(by);

        Button go = new Button(this);
        go.setText("Entra nelle foto");
        go.setTextColor(Color.WHITE);
        go.setTextSize(20);
        go.setAllCaps(false);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#0A84FF"));
        bg.setCornerRadius(16 * dp);
        go.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams((int) (260 * dp), (int) (60 * dp));
        lp.topMargin = (int) (28 * dp);
        root.addView(go, lp);
        go.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { openVR(); }
        });

        TextView note = new TextView(this);
        note.setText("Le tue foto si aprono nel browser del visore:\npremi \"Entra nelle foto a 360°\".");
        note.setTextColor(Color.parseColor("#99EBEBF5"));
        note.setTextSize(14);
        note.setGravity(Gravity.CENTER);
        note.setPadding(0, (int) (16 * dp), 0, 0);
        root.addView(note);

        setContentView(root);
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() { if (!opened) openVR(); }
        }, 2300);
    }

    /** Una sola finestra: due tocchi, o tocco piu' apertura automatica, valgono uno. */
    private static long ultima = 0;

    private void openVR() {
        opened = true;
        long ora = android.os.SystemClock.elapsedRealtime();
        if (ultima != 0 && ora - ultima < 8000) { closeSelf(); return; }
        ultima = ora;
        String url = URL + "?vr=1&t=" + System.currentTimeMillis();
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        i.putExtra("com.android.browser.application_id", getPackageName()); /* il browser riusa la stessa scheda */
        i.setPackage("com.oculus.browser");
        try {
            startActivity(i);
            closeSelf();
        } catch (Exception e) {
            try {
                Intent j = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                j.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(j);
                closeSelf();
            } catch (Exception e2) {
                Toast.makeText(this, "Apri nel browser: " + URL, Toast.LENGTH_LONG).show();
            }
        }
    }

    /** Aperto il gioco nel browser, questa finestra non serve piu': si chiude da sola. */
    private void closeSelf() {
        new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
            @Override
            public void run() { if (!isFinishing()) finishAndRemoveTask(); }
        }, 1200);
    }
}
