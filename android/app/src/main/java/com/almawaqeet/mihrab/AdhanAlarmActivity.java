package com.almawaqeet.mihrab;

import android.content.Intent;
import android.graphics.Bitmap;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class AdhanAlarmActivity extends AppCompatActivity {
    private final Handler autoDismissHandler = new Handler(Looper.getMainLooper());
    private final Runnable autoDismissRunnable = this::finishSafely;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                setShowWhenLocked(true);
                setTurnScreenOn(true);
            } else {
                getWindow().addFlags(
                    WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                        | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                );
            }
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        } catch (Throwable ignored) {
            // ignore window flag restrictions on OEM ROMs
        }

        try {
            setContentView(R.layout.activity_adhan_alarm);
            bindIntentData(getIntent());
        } catch (Throwable ignored) {
            finishSafely();
            return;
        }

        // Prevent holding wake screen indefinitely if unattended
        autoDismissHandler.postDelayed(autoDismissRunnable, 8 * 60 * 1000L);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        autoDismissHandler.removeCallbacks(autoDismissRunnable);
        autoDismissHandler.postDelayed(autoDismissRunnable, 8 * 60 * 1000L);
        try {
            bindIntentData(intent);
        } catch (Throwable ignored) {
            // keep existing UI intact
        }
    }

    private void bindIntentData(Intent intent) {
        String prayerKey = intent != null ? intent.getStringExtra("prayer_key") : "dhuhr";
        String prayerNameAr = intent != null ? intent.getStringExtra("prayer_name") : "الظهر";
        String prayerTime12 = intent != null ? intent.getStringExtra("prayer_time12") : "";
        String cityNameAr = intent != null ? intent.getStringExtra("city_name") : "مواقيت الصلاة";
        String reciterNameAr = intent != null ? intent.getStringExtra("reciter_name") : "";
        String mosqueTheme = intent != null ? intent.getStringExtra("mosque_theme") : "auto";

        if (prayerKey == null || prayerKey.isEmpty()) prayerKey = "dhuhr";
        if (prayerNameAr == null || prayerNameAr.isEmpty()) prayerNameAr = "الصلاة";
        if (cityNameAr == null || cityNameAr.isEmpty()) cityNameAr = "مواقيت الصلاة";

        PrayerNotificationHelper.MosqueVisual mosque =
            PrayerNotificationHelper.resolveMosqueVisual(mosqueTheme, prayerKey);

        ImageView bgImage = findViewById(R.id.adhan_bg_image);
        TextView clockText = findViewById(R.id.adhan_clock_text);
        TextView prayerTitle = findViewById(R.id.adhan_prayer_title);
        TextView cityMosque = findViewById(R.id.adhan_city_mosque);
        TextView reciterLabel = findViewById(R.id.adhan_reciter_label);
        Button stopBtn = findViewById(R.id.btn_stop_adhan);
        Button openAppBtn = findViewById(R.id.btn_open_mihrab);

        if (bgImage != null) {
            try {
                Bitmap safeBg = PrayerNotificationHelper.decodeSafeNotificationBitmap(
                    this,
                    mosque.drawableResId
                );
                if (safeBg != null) {
                    bgImage.setImageBitmap(safeBg);
                }
            } catch (Throwable ignored) {
                // fallback to solid dark background
            }
        }

        String displayClock;
        if (prayerTime12 != null && !prayerTime12.isEmpty() && !"--:--".equals(prayerTime12)) {
            displayClock = prayerTime12;
        } else {
            try {
                displayClock = new SimpleDateFormat("hh:mm a", Locale.forLanguageTag("ar"))
                    .format(new Date());
            } catch (Throwable ignored) {
                displayClock = "12:00";
            }
        }

        if (clockText != null) clockText.setText(displayClock);
        if (prayerTitle != null) prayerTitle.setText("صلاة " + prayerNameAr);
        if (cityMosque != null) cityMosque.setText(cityNameAr + " · " + mosque.titleAr);

        if (reciterLabel != null) {
            if (reciterNameAr != null && !reciterNameAr.isEmpty()) {
                reciterLabel.setText(reciterNameAr);
            } else {
                reciterLabel.setText("أذان " + prayerNameAr + " · مواقيت الصلاة - محراب");
            }
        }

        final String finalPrayerKey = prayerKey;
        final String finalPrayerName = prayerNameAr;

        if (stopBtn != null) {
            stopBtn.setOnClickListener(v -> {
                stopNativeAdhanAudio();
                finishSafely();
            });
        }

        if (openAppBtn != null) {
            openAppBtn.setOnClickListener(v -> {
                stopNativeAdhanAudio();
                try {
                    Intent launch = new Intent(this, MainActivity.class);
                    launch.setAction(Intent.ACTION_VIEW);
                    launch.putExtra("mihrab_shortcut_route", "times");
                    launch.putExtra("mihrab_open_adhan_prayer", finalPrayerKey);
                    launch.putExtra("mihrab_open_adhan_name", finalPrayerName);
                    launch.addFlags(
                        Intent.FLAG_ACTIVITY_NEW_TASK
                            | Intent.FLAG_ACTIVITY_CLEAR_TOP
                            | Intent.FLAG_ACTIVITY_SINGLE_TOP
                    );
                    startActivity(launch);
                } catch (Throwable ignored) {
                    // ignore
                }
                finishSafely();
            });
        }
    }

    private void finishSafely() {
        try {
            if (!isFinishing()) {
                finish();
            }
        } catch (Throwable ignored) {
            // ignore
        }
    }

    private void stopNativeAdhanAudio() {
        try {
            Intent stopIntent = new Intent(this, MihrabAudioService.class);
            stopIntent.setAction(MihrabAudioService.ACTION_STOP);
            startService(stopIntent);
        } catch (Throwable ignored) {
            // ignore
        }
        PrayerNotificationHelper.cancelAdhanNotification(this);
    }

    @Override
    protected void onDestroy() {
        autoDismissHandler.removeCallbacks(autoDismissRunnable);
        super.onDestroy();
    }
}
