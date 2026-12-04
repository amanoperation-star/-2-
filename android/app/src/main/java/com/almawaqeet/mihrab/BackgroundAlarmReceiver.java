package com.almawaqeet.mihrab;

import android.app.Activity;
import android.app.ActivityOptions;
import android.app.KeyguardManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.PowerManager;
import android.os.Vibrator;
import android.os.VibrationEffect;
import android.os.Build;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;
import java.util.Random;
import org.json.JSONArray;
import org.json.JSONObject;

public class BackgroundAlarmReceiver extends BroadcastReceiver {
    public static final String ACTION_EXACT_ADHAN_ALARM = "com.almawaqeet.mihrab.ACTION_EXACT_ADHAN_ALARM";
    public static final String ACTION_PRE_ADHAN_ALARM = "com.almawaqeet.mihrab.ACTION_PRE_ADHAN_ALARM";
    public static final String ACTION_IQAMA_ALARM = "com.almawaqeet.mihrab.ACTION_IQAMA_ALARM";
    public static final String ACTION_SALAWAT_ALARM = "com.almawaqeet.mihrab.ACTION_SALAWAT_ALARM";
    public static final String ACTION_PERIODIC_REMINDER_ALARM = "com.almawaqeet.mihrab.ACTION_PERIODIC_REMINDER_ALARM";
    public static final String ACTION_LAST_THIRD_ALARM = "com.almawaqeet.mihrab.ACTION_LAST_THIRD_ALARM";
    public static final String ACTION_ASMA_ALLAH_ALARM = "com.almawaqeet.mihrab.ACTION_ASMA_ALLAH_ALARM";
    public static final String ACTION_STOP_AUDIO_SERVICE = "com.almawaqeet.mihrab.ACTION_STOP_AUDIO_SERVICE";

    private static final String KEY_SALAWAT_ROTATE_IDX = "salawat_rotate_idx";
    private static final String KEY_PRE_ADHAN_ROTATE_IDX = "pre_adhan_rotate_idx";
    private static final String KEY_IQAMA_ROTATE_IDX = "iqama_rotate_idx";
    private static final String KEY_ASMA_ROTATE_IDX = "asma_rotate_idx";
    private static final String KEY_LAST_PERIODIC_ID = "last_periodic_id";
    private static final String KEY_LAST_ADHAN_FIRED_KEY = "last_adhan_fired_epoch_key";
    private static final String KEY_LAST_PRE_ADHAN_FIRED_KEY = "last_pre_adhan_fired_epoch_key";
    private static final String KEY_LAST_IQAMA_FIRED_KEY = "last_iqama_fired_epoch_key";
    private static final String KEY_LAST_THIRD_FIRED_KEY = "last_third_fired_epoch_key";
    private static final String KEY_LAST_ASMA_FIRED_KEY = "last_asma_fired_epoch_key";

    private static final SalawatPreset[] SALAWAT_PRESETS = new SalawatPreset[] {
        new SalawatPreset(
            "mishary",
            "الشيخ مشاري راشد العفاسي",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-mishary.mp3",
            new String[] { "https://everyayah.com/data/Alafasy_128kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "dosari",
            "الشيخ ياسر الدوسري",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-dosari.mp3",
            new String[] { "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "muaiqly",
            "الشيخ ماهر المعيقلي",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-muaiqly.mp3",
            new String[] { "https://everyayah.com/data/MaherAlMuaiqly128kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "abdulbasit",
            "الشيخ عبد الباسط عبد الصمد",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-abdulbasit.mp3",
            new String[] { "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "minshawi",
            "الشيخ محمد صديق المنشاوي",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-minshawi.mp3",
            new String[] { "https://everyayah.com/data/Minshawy_Murattal_128kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "qatami",
            "الشيخ ناصر القطامي",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-qatami.mp3",
            new String[] { "https://everyayah.com/data/Nasser_Alqatami_128kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "husary",
            "الشيخ محمود خليل الحصري",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-husary.mp3",
            new String[] { "https://everyayah.com/data/Husary_128kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "ghamdi",
            "الشيخ سعد الغامدي",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-ghamdi.mp3",
            new String[] { "https://everyayah.com/data/Ghamadi_40kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "abbad",
            "الشيخ فارس عباد",
            "﴿إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ ۚ يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا﴾",
            "/audio/salawat-abbad.mp3",
            new String[] { "https://everyayah.com/data/Fares_Abbad_64kbps/033056.mp3" }
        ),
        new SalawatPreset(
            "naqshabandi_radio",
            "الشيخ سيد النقشبندي (إذاعة القرآن الكريم)",
            "اللَّهُمَّ صَلِّ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ وَسَلِّمْ",
            "/audio/salawat-naqshabandi-radio.mp3",
            new String[] { "https://archive.org/download/K.I.S.S1/%D8%A7%D9%84%D9%84%D9%87%D9%85%20%D8%B5%D9%84%D9%8A%20%D9%88%D8%B3%D9%84%D9%85%20%D8%B9%D9%84%D9%89%20%D9%86%D8%A8%D9%8A%D9%86%D8%A7%20%D9%85%D8%AD%D9%85%D8%AF100%D9%85%D8%B1%D9%87%20%D9%85%D9%83%D8%B1%D8%B1%D9%87%20%20%20%D8%A8%D8%B5%D9%88%D8%AA%20%D8%A7%D9%84%D9%86%D9%82%D8%B4%D8%A8%D9%86%D8%AF%D9%8A.mp3" }
        ),
    };

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null || intent.getAction() == null) return;
        String action = intent.getAction();

        if (ACTION_STOP_AUDIO_SERVICE.equals(action)) {
            stopAudioServiceAndAlerts(context);
            return;
        }

        if (ACTION_EXACT_ADHAN_ALARM.equals(action)) {
            handleAdhanAlarm(context, intent, false);
            return;
        }

        if (ACTION_PRE_ADHAN_ALARM.equals(action)) {
            handlePreAdhanAlarm(context, intent, false);
            return;
        }

        if (ACTION_IQAMA_ALARM.equals(action)) {
            handleIqamaAlarm(context, intent, false);
            return;
        }

        if (ACTION_SALAWAT_ALARM.equals(action)) {
            handleSalawatAlarm(context, false);
            return;
        }

        if (ACTION_PERIODIC_REMINDER_ALARM.equals(action)) {
            handlePeriodicReminderAlarm(context, false);
            return;
        }

        if (ACTION_LAST_THIRD_ALARM.equals(action)) {
            handleLastThirdAlarm(context, intent, false);
            return;
        }

        if (ACTION_ASMA_ALLAH_ALARM.equals(action)) {
            handleAsmaAllahAlarm(context, intent, false);
            return;
        }

        if (
            Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_LOCKED_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
        ) {
            PrayerWidgetHelper.updateAllWidgets(context);
            PrayerNotificationHelper.refreshOngoingNotification(context);
            BackgroundReminderScheduler.scheduleAll(context);
        }
    }

    public static void triggerTestFromUi(Context context, String type) {
        if (context == null || type == null) return;
        try {
            if ("adhan".equals(type)) {
                PrayerNotificationHelper.NotificationState st =
                    PrayerNotificationHelper.buildNotificationState(context);
                Intent fake = new Intent(ACTION_EXACT_ADHAN_ALARM);
                fake.putExtra("prayer_key", st.nextPrayerKey);
                fake.putExtra("prayer_name", st.nextPrayerNameAr);
                fake.putExtra("prayer_time12", st.nextPrayerTime12);
                fake.putExtra("city_name", st.cityNameAr);
                fake.putExtra("mosque_theme", st.mosqueTheme);
                fake.putExtra("target_epoch_ms", System.currentTimeMillis());
                handleAdhanAlarm(context, fake, true);
            } else if ("salawat".equals(type)) {
                handleSalawatAlarm(context, true);
            } else if ("periodic".equals(type)) {
                handlePeriodicReminderAlarm(context, true);
            } else if ("last_third".equals(type)) {
                Intent fake = new Intent(ACTION_LAST_THIRD_ALARM);
                fake.putExtra("target_epoch_ms", System.currentTimeMillis());
                handleLastThirdAlarm(context, fake, true);
            } else if ("iqama".equals(type)) {
                PrayerNotificationHelper.NotificationState st =
                    PrayerNotificationHelper.buildNotificationState(context);
                Intent fake = new Intent(ACTION_IQAMA_ALARM);
                fake.putExtra("prayer_key", st.nextPrayerKey);
                fake.putExtra("prayer_name", st.nextPrayerNameAr);
                fake.putExtra("city_name", st.cityNameAr);
                fake.putExtra("mosque_theme", st.mosqueTheme);
                fake.putExtra("target_epoch_ms", System.currentTimeMillis());
                handleIqamaAlarm(context, fake, true);
            } else if ("pre_adhan".equals(type)) {
                PrayerNotificationHelper.NotificationState st =
                    PrayerNotificationHelper.buildNotificationState(context);
                Intent fake = new Intent(ACTION_PRE_ADHAN_ALARM);
                fake.putExtra("prayer_key", st.nextPrayerKey);
                fake.putExtra("prayer_name", st.nextPrayerNameAr);
                fake.putExtra("reminder_minutes", 10);
                fake.putExtra("city_name", st.cityNameAr);
                fake.putExtra("mosque_theme", st.mosqueTheme);
                fake.putExtra("target_epoch_ms", System.currentTimeMillis());
                handlePreAdhanAlarm(context, fake, true);
            } else if ("asma_allah".equals(type)) {
                Intent fake = new Intent(ACTION_ASMA_ALLAH_ALARM);
                fake.putExtra("target_epoch_ms", System.currentTimeMillis());
                handleAsmaAllahAlarm(context, fake, true);
            }
        } catch (Throwable ignored) {
            // Never crash the app process on UI preview test
        }
    }

    private static void stopAudioServiceAndAlerts(Context context) {
        try {
            Intent stopIntent = new Intent(context, MihrabAudioService.class);
            stopIntent.setAction(MihrabAudioService.ACTION_STOP);
            context.startService(stopIntent);
        } catch (Exception ignored) {
            // ignore
        }
        PrayerNotificationHelper.cancelAdhanNotification(context);
        PrayerNotificationHelper.cancelSalawatNotification(context);
        PrayerNotificationHelper.cancelPreAdhanNotification(context);
        PrayerNotificationHelper.cancelIqamaNotification(context);
        PrayerNotificationHelper.cancelLastThirdNotification(context);
        PrayerNotificationHelper.cancelAsmaAllahNotification(context);
    }

    private static void handleAdhanAlarm(Context context, Intent intent, boolean isTest) {
        acquireBroadcastHandoffWakeLock(context);
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        String prayerKey = intent.getStringExtra("prayer_key");
        String prayerNameAr = intent.getStringExtra("prayer_name");
        String prayerTime12 = intent.getStringExtra("prayer_time12");
        String cityNameAr = intent.getStringExtra("city_name");
        String mosqueTheme = intent.getStringExtra("mosque_theme");
        long targetEpochMs = intent.getLongExtra("target_epoch_ms", 0L);

        if (prayerKey == null || prayerKey.isEmpty()) prayerKey = "dhuhr";
        if (prayerNameAr == null || prayerNameAr.isEmpty()) prayerNameAr = "الظهر";
        if (cityNameAr == null || cityNameAr.isEmpty()) cityNameAr = "القاهرة";
        if (mosqueTheme == null || mosqueTheme.isEmpty()) mosqueTheme = "auto";

        if (!isTest) {
            // Deduplicate if alarm + transition fire close together
            SharedPreferences statePrefs = context.getSharedPreferences(
                BackgroundReminderScheduler.STATE_PREFS,
                Context.MODE_PRIVATE
            );
            String dedupeKey = prayerKey + "_" + targetEpochMs;
            String lastFired = statePrefs.getString(KEY_LAST_ADHAN_FIRED_KEY, "");
            if (targetEpochMs > 0L && dedupeKey.equals(lastFired)) {
                PrayerWidgetHelper.updateAllWidgets(context);
                PrayerNotificationHelper.refreshOngoingNotification(context);
                BackgroundReminderScheduler.scheduleAll(context);
                return;
            }
            SharedPreferences.Editor editor = statePrefs.edit()
                .putString(KEY_LAST_ADHAN_FIRED_KEY, dedupeKey);
            if (targetEpochMs > 0L) {
                editor.putLong(BackgroundReminderScheduler.KEY_LAST_ADHAN_TARGET_MS, targetEpochMs);
            }
            editor.commit();
        }

        boolean notificationsEnabled = true;
        boolean adhanBannerEnabled = true;
        boolean meetingMode = false;
        boolean fajrBoost = true;
        boolean autoDua = true;
        float volume = 1.0f;
        String adhanAsset = "/audio/adhan-makkah.mp3";
        String fajrAsset = "/audio/adhan-fajr-makkah.mp3";
        String duaAsset = "/audio/dua-shaarawy.mp3";
        String reciterNameAr = "";

        String[] adhanRemoteUrls = new String[0];
        String[] fajrRemoteUrls = new String[0];
        String[] duaRemoteUrls = new String[0];
        String[] perPrayerRemoteUrls = null;
        String perPrayerAsset = "";
        String perPrayerNameAr = "";

        if (root != null) {
            JSONObject notifSettings = root.optJSONObject("notificationSettings");
            if (notifSettings != null) {
                adhanBannerEnabled = notifSettings.optBoolean("adhanBannerEnabled", true);
            }
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                notificationsEnabled = audio.optBoolean("notificationsEnabled", true);
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
                fajrBoost = audio.optBoolean("fajrBoostVolume", true);
                autoDua = audio.optBoolean("autoDuaAfterAdhan", true);
                volume = (float) audio.optDouble("volume", 1.0);
                adhanAsset = audio.optString("adhanAssetUrl", adhanAsset);
                fajrAsset = audio.optString("fajrAdhanAssetUrl", fajrAsset);
                duaAsset = audio.optString("duaAssetUrl", duaAsset);
                adhanRemoteUrls = jsonArrayToStringArray(audio.optJSONArray("adhanRemoteUrls"));
                fajrRemoteUrls = jsonArrayToStringArray(audio.optJSONArray("fajrAdhanRemoteUrls"));
                duaRemoteUrls = jsonArrayToStringArray(audio.optJSONArray("duaRemoteUrls"));
                reciterNameAr = "fajr".equals(prayerKey)
                    ? audio.optString("fajrAdhanReciterNameAr", "")
                    : audio.optString("adhanReciterNameAr", "");

                JSONObject prayerReciters = audio.optJSONObject("prayerReciters");
                JSONObject prayerReciterObj = prayerReciters != null ? prayerReciters.optJSONObject(prayerKey) : null;
                if (prayerReciterObj != null) {
                    perPrayerAsset = prayerReciterObj.optString("assetUrl", "");
                    perPrayerNameAr = prayerReciterObj.optString("nameAr", "");
                    perPrayerRemoteUrls = jsonArrayToStringArray(prayerReciterObj.optJSONArray("remoteUrls"));
                }
            }
        }

        String effectiveReciterNameAr = !perPrayerNameAr.isEmpty() ? perPrayerNameAr : reciterNameAr;

        if (!isTest) {
            boolean quietSuppressed = isQuietModeSuppressingPrayer(root, prayerKey, System.currentTimeMillis());
            if (!notificationsEnabled || "sunrise".equals(prayerKey) || quietSuppressed) {
                PrayerWidgetHelper.updateAllWidgets(context);
                PrayerNotificationHelper.refreshOngoingNotification(context);
                BackgroundReminderScheduler.scheduleAll(context);
                return;
            }
        }

        // Dismiss any active Salawat, Pre-Adhan, Last Third, Asma notification or floating overlay immediately when Adhan triggers
        PrayerNotificationHelper.cancelSalawatNotification(context);
        PrayerNotificationHelper.cancelPreAdhanNotification(context);
        PrayerNotificationHelper.cancelLastThirdNotification(context);
        PrayerNotificationHelper.cancelAsmaAllahNotification(context);
        PeriodicOverlayService.dismissIfActive();

        boolean screenOffOrLocked = isScreenOffOrLocked(context);

        // If user is actively viewing Mihrab with screen unlocked right now, hand off to React FullScreenAdhanModal
        if (!isTest && MainActivity.isAppInForeground && !screenOffOrLocked) {
            if (
                MihrabAudioService.isSalawatPlaying()
                    || MihrabAudioService.isAsmaServiceActive()
                    || MihrabAudioService.isLastThirdPlaying()
                    || MihrabAudioService.isPrayerAlertAudioActive()
            ) {
                try {
                    Intent stopAux = new Intent(context, MihrabAudioService.class);
                    stopAux.setAction(MihrabAudioService.ACTION_STOP);
                    context.startService(stopAux);
                } catch (Exception ignored) {
                    // ignore
                }
            }
            if (adhanBannerEnabled) {
                PrayerNotificationHelper.showAdhanFullScreenNotification(
                    context,
                    prayerKey,
                    prayerNameAr,
                    prayerTime12,
                    cityNameAr,
                    meetingMode ? "وضع الاجتماع نشط (تنبيه صامت)" : effectiveReciterNameAr,
                    mosqueTheme,
                    false,
                    false
                );
            }
            MainActivity.dispatchForegroundAdhanEvent(prayerKey, prayerNameAr);
            PrayerWidgetHelper.updateAllWidgets(context);
            PrayerNotificationHelper.refreshOngoingNotification(context);
            BackgroundReminderScheduler.scheduleAll(context);
            return;
        }

        if (meetingMode && !isTest) {
            if (
                MihrabAudioService.isSalawatPlaying()
                    || MihrabAudioService.isAsmaServiceActive()
                    || MihrabAudioService.isLastThirdPlaying()
                    || MihrabAudioService.isPrayerAlertAudioActive()
            ) {
                try {
                    Intent stopAux = new Intent(context, MihrabAudioService.class);
                    stopAux.setAction(MihrabAudioService.ACTION_STOP);
                    context.startService(stopAux);
                } catch (Exception ignored) {
                    // ignore
                }
            }
            triggerGentleVibration(context);
            PrayerNotificationHelper.showAdhanFullScreenNotification(
                context,
                prayerKey,
                prayerNameAr,
                prayerTime12,
                cityNameAr,
                "وضع الاجتماع نشط (تنبيه صامت)",
                mosqueTheme,
                false,
                false
            );
        } else {
            boolean isFajr = "fajr".equals(prayerKey);
            String chosenAsset = !perPrayerAsset.isEmpty()
                ? perPrayerAsset
                : (isFajr ? fajrAsset : adhanAsset);
            String[] chosenRemoteUrls = (perPrayerRemoteUrls != null && perPrayerRemoteUrls.length > 0)
                ? perPrayerRemoteUrls
                : (isFajr ? fajrRemoteUrls : adhanRemoteUrls);
            String fallbackAsset = isFajr ? "/audio/adhan-fajr-makkah.mp3" : "/audio/adhan-makkah.mp3";
            float effectiveVol = (isFajr && fajrBoost) ? 1.0f : volume;

            String resolvedAdhanTitleName = isTest ? ("معاينة " + prayerNameAr) : prayerNameAr;
            reciterNameAr = effectiveReciterNameAr;

            if (screenOffOrLocked) {
                wakeScreenBrieflyIfOff(context);
            }

            // Post high-priority notification immediately so fullScreenIntent & heads-up trigger at t=0ms
            // even on OEMs (ColorOS/MIUI/OneUI) where Service.startForeground suppresses fullScreenIntent.
            boolean postedEarlyNotif = false;
            if ((notificationsEnabled || isTest) && PrayerNotificationHelper.hasNotificationPermission(context)) {
                PrayerNotificationHelper.showAdhanFullScreenNotification(
                    context,
                    prayerKey,
                    prayerNameAr,
                    prayerTime12,
                    cityNameAr,
                    reciterNameAr,
                    mosqueTheme,
                    true,
                    isTest
                );
                postedEarlyNotif = true;
            }

            Intent serviceIntent = new Intent(context, MihrabAudioService.class);
            serviceIntent.setAction(MihrabAudioService.ACTION_PLAY_ADHAN);
            serviceIntent.putExtra("prayer_key", prayerKey);
            serviceIntent.putExtra("prayer_name", resolvedAdhanTitleName);
            serviceIntent.putExtra("prayer_time12", prayerTime12);
            serviceIntent.putExtra("city_name", cityNameAr);
            serviceIntent.putExtra("reciter_name", reciterNameAr);
            serviceIntent.putExtra("mosque_theme", mosqueTheme);
            serviceIntent.putExtra("asset_path", chosenAsset);
            serviceIntent.putExtra("remote_urls", chosenRemoteUrls);
            serviceIntent.putExtra("fallback_asset_path", fallbackAsset);
            serviceIntent.putExtra("dua_asset_path", duaAsset);
            serviceIntent.putExtra("dua_remote_urls", duaRemoteUrls);
            serviceIntent.putExtra("auto_dua", autoDua);
            serviceIntent.putExtra("volume", effectiveVol);
            serviceIntent.putExtra("use_fullscreen_intent", true);
            serviceIntent.putExtra("already_notified", postedEarlyNotif);

            try {
                ContextCompat.startForegroundService(context, serviceIntent);
            } catch (Exception ignored) {
                triggerGentleVibration(context);
                if (!postedEarlyNotif) {
                    PrayerNotificationHelper.showAdhanFullScreenNotification(
                        context,
                        prayerKey,
                        prayerNameAr,
                        prayerTime12,
                        cityNameAr,
                        reciterNameAr,
                        mosqueTheme,
                        true,
                        isTest
                    );
                }
            }

            // Bring AdhanAlarmActivity forward when testing, overlay permission is granted, or screen is off/locked
            if (isTest || WidgetBridgePlugin.canDrawOverlays(context) || screenOffOrLocked) {
                launchAdhanAlarmActivityCompat(
                    context,
                    prayerKey,
                    resolvedAdhanTitleName,
                    prayerTime12,
                    cityNameAr,
                    reciterNameAr,
                    mosqueTheme
                );
            }
        }

        if (!isTest) {
            PrayerWidgetHelper.updateAllWidgets(context);
            PrayerNotificationHelper.refreshOngoingNotification(context);
            BackgroundReminderScheduler.scheduleAll(context);
        }
    }

    private static void handleSalawatAlarm(Context context, boolean isTest) {
        acquireBroadcastHandoffWakeLock(context);
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        boolean enabled = true;
        boolean meetingMode = false;
        int intervalMins = 10;
        String voiceMode = "rotate";
        float volume = 0.9f;

        if (root != null) {
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg != null) {
                enabled = bg.optBoolean("salawatEnabled", true);
                intervalMins = Math.max(1, bg.optInt("salawatIntervalMinutes", 10));
                voiceMode = bg.optString("salawatVoiceMode", "rotate");
            }
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
                volume = (float) audio.optDouble("volume", 0.9);
            }
        }

        long nowMs = System.currentTimeMillis();

        if (
            !isTest
                && (
                    !enabled
                        || meetingMode
                        || isQuietModeSuppressingGeneral(root, nowMs)
                        || !BackgroundReminderScheduler.isNowWithinSalawatAllowedHours(context)
                )
        ) {
            BackgroundReminderScheduler.setSalawatDeferredPending(context, false);
            BackgroundReminderScheduler.scheduleNextSalawatNoAdvance(context);
            return;
        }

        // Prevent overlap if inside 5-minute pre-Adhan guard window, active Adhan/Dua, Asma, Last Third, Salawat, or Pre-Adhan/Iqama audio
        if (!isTest) {
            if (MihrabAudioService.isSalawatPlaying()) {
                BackgroundReminderScheduler.scheduleNextSalawatNoAdvance(context);
                return;
            }
            boolean adhanOrPrayerAudioBusy =
                MihrabAudioService.isAdhanServiceActive()
                    || MihrabAudioService.isPrayerAlertAudioActive()
                    || MihrabAudioService.isAsmaServiceActive()
                    || MihrabAudioService.isLastThirdPlaying();
            long[] conflictWindow = BackgroundReminderScheduler.findActiveAdhanConflictWindow(
                context,
                root,
                nowMs
            );
            if (adhanOrPrayerAudioBusy || conflictWindow != null) {
                BackgroundReminderScheduler.setSalawatDeferredPending(context, true);
                PrayerNotificationHelper.cancelSalawatNotification(context);
                long fallbackRetryAt = conflictWindow != null
                    ? conflictWindow[1]
                    : (MihrabAudioService.isAdhanServiceActive() ? (nowMs + 90_000L) : (nowMs + 45_000L));
                BackgroundReminderScheduler.scheduleSalawatRetryAt(context, fallbackRetryAt);
                return;
            }
        }

        // If user is currently actively looking inside Mihrab, React handles the in-app Salawat voice & toast
        if (!isTest && MainActivity.isAppInForeground) {
            BackgroundReminderScheduler.scheduleNextSalawatNoAdvance(context);
            return;
        }

        if (!isTest) {
            boolean wasDeferred = BackgroundReminderScheduler.isSalawatDeferredPending(context);
            long baselineMs = BackgroundReminderScheduler.getSalawatBaselineMs(context, root);
            long minIntervalMs = intervalMins * 60_000L;
            if (!wasDeferred && baselineMs > 0L && nowMs < baselineMs + minIntervalMs - 15_000L) {
                BackgroundReminderScheduler.scheduleNextSalawatNoAdvance(context);
                return;
            }
            BackgroundReminderScheduler.setSalawatDeferredPending(context, false);
            BackgroundReminderScheduler.recordSalawatFired(context, nowMs);
        }

        MainActivity.dispatchNativeSalawatStartedEvent();

        SalawatPreset preset = resolveSalawatPreset(context, voiceMode);
        Intent serviceIntent = new Intent(context, MihrabAudioService.class);
        serviceIntent.setAction(MihrabAudioService.ACTION_PLAY_SALAWAT);
        serviceIntent.putExtra("sheikh_name", preset.sheikhNameAr);
        serviceIntent.putExtra("formula_text", preset.formulaAr);
        serviceIntent.putExtra("asset_path", preset.assetPath);
        serviceIntent.putExtra("remote_urls", preset.remoteUrls);
        serviceIntent.putExtra("fallback_asset_path", "/audio/salawat-mishary.mp3");
        serviceIntent.putExtra("force_restart", isTest);
        serviceIntent.putExtra("volume", volume);

        try {
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (Exception ignored) {
            // fallback to posting visual notification if foreground service blocked
            PrayerNotificationHelper.showSalawatNotification(
                context,
                preset.sheikhNameAr,
                preset.formulaAr
            );
        }
    }

    private static void handlePeriodicReminderAlarm(Context context, boolean isTest) {
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        if (!isTest) {
            BackgroundReminderScheduler.scheduleNextPeriodicReminder(context);
        }

        boolean enabled = true;
        boolean overlayEnabled = true;
        boolean soundEnabled = false;
        boolean meetingMode = false;
        String contentType = "both";
        JSONArray pool = null;
        if (root != null) {
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg != null) {
                enabled = bg.optBoolean("periodicReminderEnabled", true);
                contentType = bg.optString("periodicReminderContentType", "both");
                overlayEnabled = bg.optBoolean("periodicOverlayEnabled", true);
                soundEnabled = bg.optBoolean("periodicReminderSoundEnabled", false);
                pool = bg.optJSONArray("periodicPool");
            }
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
            }
        }

        if (!isTest && !enabled) return;
        if (!isTest && isQuietModeSuppressingGeneral(root, System.currentTimeMillis())) return;
        if (!isTest && BackgroundReminderScheduler.isNowWithinPeriodicQuietHours(context)) return;
        if (!isTest && MainActivity.isAppInForeground) return;

        boolean audioBusy = !isTest && MihrabAudioService.isAnyForegroundAudioBusy();
        boolean effectiveSound = soundEnabled && !meetingMode && !audioBusy;
        JSONObject picked = pickPeriodicItem(context, pool, contentType, null);
        String itemId = picked.optString("id", "verse_1");
        String itemType = picked.optString("type", "quran");
        String text = picked.optString("text", "﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾");
        String source = picked.optString("source", "سورة الرعد • الآية ٢٨");
        String reflection = picked.optString("reflection", "");

        boolean canShowFloatingOverlay =
            overlayEnabled
                && WidgetBridgePlugin.canDrawOverlays(context)
                && (isTest || (!MihrabAudioService.isAdhanServiceActive() && !MihrabAudioService.isAsmaServiceActive()))
                && (isTest || isDeviceUnlockedAndInteractive(context));

        if (canShowFloatingOverlay) {
            try {
                Intent overlayIntent = new Intent(context, PeriodicOverlayService.class);
                overlayIntent.setAction(PeriodicOverlayService.ACTION_SHOW_PERIODIC_OVERLAY);
                overlayIntent.putExtra("item_id", itemId);
                overlayIntent.putExtra("item_type", itemType);
                overlayIntent.putExtra("item_text", text);
                overlayIntent.putExtra("item_source", source);
                overlayIntent.putExtra("item_reflection", reflection);
                overlayIntent.putExtra("content_type", contentType);
                overlayIntent.putExtra("sound_enabled", effectiveSound);
                context.startService(overlayIntent);
                return;
            } catch (Exception ignored) {
                // Fall back to expandable notification if background service start restricted on OEM
            }
        }

        PrayerNotificationHelper.showPeriodicReminderNotification(
            context,
            itemId,
            itemType,
            text,
            source,
            reflection,
            effectiveSound
        );
    }

    private static boolean isDeviceUnlockedAndInteractive(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                return false;
            }
            KeyguardManager km = (KeyguardManager) context.getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardLocked()) {
                return false;
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public static JSONObject pickPeriodicItem(
        Context context,
        JSONArray pool,
        String contentType,
        String excludeId
    ) {
        SharedPreferences state = context.getSharedPreferences(
            BackgroundReminderScheduler.STATE_PREFS,
            Context.MODE_PRIVATE
        );
        String lastId = (excludeId != null && !excludeId.isEmpty())
            ? excludeId
            : state.getString(KEY_LAST_PERIODIC_ID, "");

        List<JSONObject> matching = new ArrayList<>();
        if (pool != null) {
            for (int i = 0; i < pool.length(); i++) {
                JSONObject obj = pool.optJSONObject(i);
                if (obj == null) continue;
                String t = obj.optString("type", "quran");
                if ("both".equals(contentType) || contentType.equals(t)) {
                    matching.add(obj);
                }
            }
        }

        if (matching.isEmpty() && pool != null) {
            for (int i = 0; i < pool.length(); i++) {
                JSONObject obj = pool.optJSONObject(i);
                if (obj != null) matching.add(obj);
            }
        }

        if (matching.isEmpty()) {
            JSONObject fallback = new JSONObject();
            try {
                fallback.put("id", "verse_1");
                fallback.put("type", "quran");
                fallback.put("text", "﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾");
                fallback.put("source", "سورة الرعد • الآية ٢٨");
                fallback.put("reflection", "سكينة القلب وانشراح الصدر لا يُنال إلا بدوام ذكر الله.");
            } catch (Exception ignored) {
                // ignore
            }
            return fallback;
        }

        List<JSONObject> candidates = new ArrayList<>();
        for (JSONObject item : matching) {
            if (!lastId.equals(item.optString("id", ""))) {
                candidates.add(item);
            }
        }
        if (candidates.isEmpty()) {
            candidates = matching;
        }

        JSONObject chosen = candidates.get(new Random().nextInt(candidates.size()));
        state.edit().putString(KEY_LAST_PERIODIC_ID, chosen.optString("id", "")).apply();
        return chosen;
    }

    private static final SalawatPreset[] PRE_ADHAN_PRESETS = new SalawatPreset[] {
        new SalawatPreset(
            "mishary",
            "الشيخ مشاري راشد العفاسي",
            "",
            "/audio/prayer-alert-mishary.mp3",
            new String[] { "https://everyayah.com/data/Alafasy_128kbps/002238.mp3" }
        ),
        new SalawatPreset(
            "dosari",
            "الشيخ ياسر الدوسري",
            "",
            "/audio/prayer-alert-dosari.mp3",
            new String[] { "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/002238.mp3" }
        ),
        new SalawatPreset(
            "muaiqly",
            "الشيخ ماهر المعيقلي",
            "",
            "/audio/prayer-alert-muaiqly.mp3",
            new String[] { "https://everyayah.com/data/MaherAlMuaiqly128kbps/002238.mp3" }
        ),
        new SalawatPreset(
            "minshawi",
            "الشيخ محمد صديق المنشاوي",
            "",
            "/audio/prayer-alert-minshawi.mp3",
            new String[] { "https://everyayah.com/data/Minshawy_Murattal_128kbps/002238.mp3" }
        ),
        new SalawatPreset(
            "abdulbasit",
            "الشيخ عبد الباسط عبد الصمد",
            "",
            "/audio/prayer-alert-abdulbasit.mp3",
            new String[] { "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/002238.mp3" }
        ),
        new SalawatPreset(
            "qatami",
            "الشيخ ناصر القطامي",
            "",
            "/audio/prayer-alert-qatami.mp3",
            new String[] { "https://everyayah.com/data/Nasser_Alqatami_128kbps/002238.mp3" }
        ),
    };

    private static final SalawatPreset[] IQAMA_PRESETS = new SalawatPreset[] {
        new SalawatPreset("basnawi", "الشيخ أحمد بصنوي (الحرم المكي)", "", "/audio/iqama-basnawi.mp3"),
        new SalawatPreset("hadrawi", "الشيخ فاروق حضراوي (الحرم المكي)", "", "/audio/iqama-hadrawi.mp3"),
        new SalawatPreset("majed_abbas", "الشيخ ماجد العباس (الحرم المكي)", "", "/audio/iqama-majed-abbas.mp3"),
        new SalawatPreset("madinah_haram", "إقامة المسجد النبوي الشريف", "", "/audio/iqama-madinah.m4a"),
        new SalawatPreset("faisal_labban", "الشيخ فيصل اللبان", "", "/audio/iqama-faisal-labban.mp3"),
        new SalawatPreset("makkah_classic", "إقامة الحرمين المأثورة", "", "/audio/iqama-classic.mp3"),
    };

    private static void handlePreAdhanAlarm(Context context, Intent intent, boolean isTest) {
        acquireBroadcastHandoffWakeLock(context);
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        long targetEpochMs = intent.getLongExtra("target_epoch_ms", 0L);
        if (!isTest) {
            BackgroundReminderScheduler.scheduleNextPreAdhanAfter(context, targetEpochMs);
        }

        String prayerKey = intent.getStringExtra("prayer_key");
        String prayerNameAr = intent.getStringExtra("prayer_name");
        int reminderMins = intent.getIntExtra("reminder_minutes", 10);
        String cityNameAr = intent.getStringExtra("city_name");

        if (prayerKey == null || prayerKey.isEmpty()) prayerKey = "dhuhr";
        if (prayerNameAr == null || prayerNameAr.isEmpty()) prayerNameAr = "الصلاة";
        if (cityNameAr == null || cityNameAr.isEmpty()) cityNameAr = "القاهرة";

        if (!isTest) {
            SharedPreferences statePrefs = context.getSharedPreferences(
                BackgroundReminderScheduler.STATE_PREFS,
                Context.MODE_PRIVATE
            );
            String dedupeKey = prayerKey + "_" + targetEpochMs;
            if (targetEpochMs > 0L && dedupeKey.equals(statePrefs.getString(KEY_LAST_PRE_ADHAN_FIRED_KEY, ""))) {
                return;
            }
            statePrefs.edit().putString(KEY_LAST_PRE_ADHAN_FIRED_KEY, dedupeKey).apply();
        }

        boolean notificationsEnabled = true;
        boolean meetingMode = false;
        boolean soundEnabled = true;
        String voiceMode = "rotate";
        float volume = 1.0f;

        if (root != null) {
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                notificationsEnabled = audio.optBoolean("notificationsEnabled", true);
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
                volume = (float) audio.optDouble("volume", 1.0);
            }
            JSONObject preAdhan = root.optJSONObject("preAdhanSettings");
            if (preAdhan != null) {
                soundEnabled = preAdhan.optBoolean("soundEnabled", true);
                voiceMode = preAdhan.optString("voiceMode", "rotate");
            }
        }

        if (
            !isTest
                && (
                    (!notificationsEnabled && !soundEnabled)
                        || isQuietModeSuppressingPrayer(root, prayerKey, System.currentTimeMillis())
                )
        ) {
            return;
        }

        if (!isTest && MainActivity.isAppInForeground) {
            return;
        }

        SalawatPreset preset = resolveRotatingPreset(
            context,
            voiceMode,
            PRE_ADHAN_PRESETS,
            KEY_PRE_ADHAN_ROTATE_IDX
        );

        if ((meetingMode || !soundEnabled || (!isTest && MihrabAudioService.isAdhanServiceActive())) && !isTest) {
            if (meetingMode && !MihrabAudioService.isAdhanServiceActive()) {
                triggerGentleVibration(context);
            }
            if (notificationsEnabled) {
                PrayerNotificationHelper.showPreAdhanNotification(
                    context,
                    prayerNameAr,
                    reminderMins,
                    cityNameAr,
                    meetingMode ? "وضع الاجتماع الصامت" : ""
                );
            }
            return;
        }

        Intent serviceIntent = new Intent(context, MihrabAudioService.class);
        serviceIntent.setAction(MihrabAudioService.ACTION_PLAY_PRE_ADHAN);
        serviceIntent.putExtra("prayer_name", prayerNameAr);
        serviceIntent.putExtra("reminder_minutes", reminderMins);
        serviceIntent.putExtra("city_name", cityNameAr);
        serviceIntent.putExtra("sheikh_name", preset.sheikhNameAr);
        serviceIntent.putExtra("asset_path", preset.assetPath);
        serviceIntent.putExtra("remote_urls", preset.remoteUrls);
        serviceIntent.putExtra("fallback_asset_path", "/audio/prayer-alert-mishary.mp3");
        serviceIntent.putExtra("volume", volume);

        try {
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (Exception ignored) {
            triggerGentleVibration(context);
            if (notificationsEnabled || isTest) {
                PrayerNotificationHelper.showPreAdhanNotification(
                    context,
                    prayerNameAr,
                    reminderMins,
                    cityNameAr,
                    preset.sheikhNameAr
                );
            }
        }
    }

    private static void handleIqamaAlarm(Context context, Intent intent, boolean isTest) {
        acquireBroadcastHandoffWakeLock(context);
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        if (!isTest) {
            BackgroundReminderScheduler.scheduleNextIqama(context);
        }

        String prayerKey = intent.getStringExtra("prayer_key");
        String prayerNameAr = intent.getStringExtra("prayer_name");
        String cityNameAr = intent.getStringExtra("city_name");
        String mosqueTheme = intent.getStringExtra("mosque_theme");
        long targetEpochMs = intent.getLongExtra("target_epoch_ms", 0L);

        if (prayerKey == null || prayerKey.isEmpty()) prayerKey = "dhuhr";
        if (prayerNameAr == null || prayerNameAr.isEmpty()) prayerNameAr = "الصلاة";
        if (cityNameAr == null || cityNameAr.isEmpty()) cityNameAr = "القاهرة";
        if (mosqueTheme == null || mosqueTheme.isEmpty()) mosqueTheme = "auto";

        if (!isTest) {
            SharedPreferences statePrefs = context.getSharedPreferences(
                BackgroundReminderScheduler.STATE_PREFS,
                Context.MODE_PRIVATE
            );
            String dedupeKey = prayerKey + "_" + targetEpochMs;
            if (targetEpochMs > 0L && dedupeKey.equals(statePrefs.getString(KEY_LAST_IQAMA_FIRED_KEY, ""))) {
                return;
            }
            statePrefs.edit().putString(KEY_LAST_IQAMA_FIRED_KEY, dedupeKey).apply();
        }

        boolean notificationsEnabled = true;
        boolean meetingMode = false;
        boolean autoPlayEnabled = true;
        String voiceMode = "rotate";
        float volume = 1.0f;

        if (root != null) {
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                notificationsEnabled = audio.optBoolean("notificationsEnabled", true);
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
                volume = (float) audio.optDouble("volume", 1.0);
            }
            JSONObject iqama = root.optJSONObject("iqamaSettings");
            if (iqama != null) {
                autoPlayEnabled = iqama.optBoolean("autoPlayEnabled", true);
                voiceMode = iqama.optString("voiceMode", "rotate");
            }
        }

        long nowMs = System.currentTimeMillis();
        boolean iqamaQuietSuppressed = isQuietModeSuppressingPrayer(root, prayerKey, nowMs);
        if (!iqamaQuietSuppressed && root != null) {
            JSONObject qm = root.optJSONObject("quietMode");
            if (isQuietNow(qm, nowMs) && qm != null && !qm.optBoolean("exemptIqama", true)) {
                iqamaQuietSuppressed = true;
            }
        }
        if (
            !isTest
                && (
                    (!notificationsEnabled && !autoPlayEnabled)
                        || iqamaQuietSuppressed
                )
        ) {
            return;
        }

        if (!isTest && MainActivity.isAppInForeground) {
            return;
        }

        SalawatPreset preset = resolveRotatingPreset(
            context,
            voiceMode,
            IQAMA_PRESETS,
            KEY_IQAMA_ROTATE_IDX
        );

        if ((meetingMode || !autoPlayEnabled || (!isTest && MihrabAudioService.isAdhanServiceActive())) && !isTest) {
            if (meetingMode && !MihrabAudioService.isAdhanServiceActive()) {
                triggerGentleVibration(context);
            }
            if (notificationsEnabled && PrayerNotificationHelper.hasNotificationPermission(context)) {
                PrayerNotificationHelper.cancelIqamaNotification(context);
                androidx.core.app.NotificationManagerCompat.from(context).notify(
                    PrayerNotificationHelper.IQAMA_NOTIFICATION_ID,
                    PrayerNotificationHelper.buildIqamaNotification(
                        context,
                        prayerKey,
                        prayerNameAr,
                        cityNameAr,
                        meetingMode ? "وضع الاجتماع الصامت" : preset.sheikhNameAr,
                        mosqueTheme
                    )
                );
            }
            return;
        }

        Intent serviceIntent = new Intent(context, MihrabAudioService.class);
        serviceIntent.setAction(MihrabAudioService.ACTION_PLAY_IQAMA);
        serviceIntent.putExtra("prayer_key", prayerKey);
        serviceIntent.putExtra("prayer_name", isTest ? ("معاينة " + prayerNameAr) : prayerNameAr);
        serviceIntent.putExtra("city_name", cityNameAr);
        serviceIntent.putExtra("sheikh_name", preset.sheikhNameAr);
        serviceIntent.putExtra("mosque_theme", mosqueTheme);
        serviceIntent.putExtra("asset_path", preset.assetPath);
        serviceIntent.putExtra("fallback_asset_path", "/audio/iqama-classic.mp3");
        serviceIntent.putExtra("volume", volume);

        try {
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (Exception ignored) {
            triggerGentleVibration(context);
            if ((notificationsEnabled || isTest) && PrayerNotificationHelper.hasNotificationPermission(context)) {
                PrayerNotificationHelper.cancelIqamaNotification(context);
                androidx.core.app.NotificationManagerCompat.from(context).notify(
                    PrayerNotificationHelper.IQAMA_NOTIFICATION_ID,
                    PrayerNotificationHelper.buildIqamaNotification(
                        context,
                        prayerKey,
                        isTest ? ("معاينة " + prayerNameAr) : prayerNameAr,
                        cityNameAr,
                        preset.sheikhNameAr,
                        mosqueTheme
                    )
                );
            }
        }
    }

    private static void handleLastThirdAlarm(Context context, Intent intent, boolean isTest) {
        acquireBroadcastHandoffWakeLock(context);
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        if (!isTest) {
            BackgroundReminderScheduler.scheduleNextLastThird(context);
        }

        long targetEpochMs = intent.getLongExtra("target_epoch_ms", 0L);
        String fajrTime12 = intent.getStringExtra("fajr_time12");
        if (!isTest && targetEpochMs > 0L) {
            long nowMs = System.currentTimeMillis();
            if (nowMs < targetEpochMs - 60_000L || nowMs - targetEpochMs > 10 * 60_000L) {
                return;
            }
            SharedPreferences statePrefs = context.getSharedPreferences(
                BackgroundReminderScheduler.STATE_PREFS,
                Context.MODE_PRIVATE
            );
            String dedupeKey = "last_third_" + targetEpochMs;
            if (dedupeKey.equals(statePrefs.getString(KEY_LAST_THIRD_FIRED_KEY, ""))) {
                return;
            }
            statePrefs.edit().putString(KEY_LAST_THIRD_FIRED_KEY, dedupeKey).apply();
        }

        boolean enabled = true;
        boolean notificationsEnabled = true;
        boolean meetingMode = false;
        float volume = 0.95f;

        String verseText = "﴿ تَتَجَافَىٰ جُنُوبُهُمْ عَنِ الْمَضَاجِعِ يَدْعُونَ رَبَّهُمْ خَوْفًا وَطَمَعًا وَمِمَّا رَزَقْنَاهُمْ يُنفِقُونَ ﴾";
        String verseSurah = "سورة السجدة • الآية ١٦";
        String reciterNameAr = "الشيخ ناصر القطامي";
        String[] assetPaths = new String[] { "/audio/qiyam/qatami/032016.mp3" };
        String fallbackAsset = "/audio/qiyam/qatami/032016.mp3";

        if (root != null) {
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                notificationsEnabled = audio.optBoolean("notificationsEnabled", true);
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
                volume = (float) audio.optDouble("volume", 0.95);
            }
            JSONObject lastThird = root.optJSONObject("lastThirdSettings");
            if (lastThird != null) {
                enabled = lastThird.optBoolean("enabled", true);
                String tVerse = lastThird.optString("verseText", "");
                if (!tVerse.isEmpty()) verseText = tVerse;
                String tSurah = lastThird.optString("verseSurah", "");
                if (!tSurah.isEmpty()) verseSurah = tSurah;
                String tReciter = lastThird.optString("reciterNameAr", "");
                if (!tReciter.isEmpty()) reciterNameAr = tReciter;
                String tFallback = lastThird.optString("fallbackAssetPath", "");
                if (!tFallback.isEmpty()) fallbackAsset = tFallback;
                JSONArray pathsJson = lastThird.optJSONArray("verseAssetPaths");
                if (pathsJson != null && pathsJson.length() > 0) {
                    List<String> list = new ArrayList<>();
                    for (int i = 0; i < pathsJson.length(); i++) {
                        String p = pathsJson.optString(i, "");
                        if (!p.isEmpty()) list.add(p);
                    }
                    if (!list.isEmpty()) {
                        assetPaths = list.toArray(new String[0]);
                    }
                }
            }
        }

        if (!isTest && (!enabled || isQuietModeSuppressingGeneral(root, System.currentTimeMillis()))) {
            return;
        }

        // If user is already inside Mihrab right now (and not testing background behavior), let React show toast & audio cleanly
        if (!isTest && MainActivity.isAppInForeground) {
            if (notificationsEnabled) {
                PrayerNotificationHelper.showLastThirdNotification(
                    context,
                    verseText,
                    verseSurah,
                    reciterNameAr,
                    fajrTime12
                );
            }
            return;
        }

        if ((meetingMode || (!isTest && (MihrabAudioService.isAdhanServiceActive() || MihrabAudioService.isPrayerAlertAudioActive()))) && !isTest) {
            if (meetingMode && !MihrabAudioService.isAdhanServiceActive()) {
                triggerGentleVibration(context);
            }
            if (notificationsEnabled) {
                PrayerNotificationHelper.showLastThirdNotification(
                    context,
                    verseText,
                    verseSurah,
                    meetingMode ? "وضع الاجتماع الصامت" : reciterNameAr,
                    fajrTime12
                );
            }
            return;
        }

        Intent serviceIntent = new Intent(context, MihrabAudioService.class);
        serviceIntent.setAction(MihrabAudioService.ACTION_PLAY_LAST_THIRD_VERSE);
        serviceIntent.putExtra("verse_text", verseText);
        serviceIntent.putExtra("verse_surah", verseSurah);
        serviceIntent.putExtra("reciter_name", reciterNameAr);
        serviceIntent.putExtra("fajr_time12", fajrTime12 != null ? fajrTime12 : "");
        serviceIntent.putExtra("asset_paths", assetPaths);
        serviceIntent.putExtra("asset_path", assetPaths[0]);
        serviceIntent.putExtra("fallback_asset_path", fallbackAsset);
        serviceIntent.putExtra("volume", volume);

        try {
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (Exception ignored) {
            if (notificationsEnabled || isTest) {
                PrayerNotificationHelper.showLastThirdNotification(
                    context,
                    verseText,
                    verseSurah,
                    reciterNameAr,
                    fajrTime12
                );
            }
        }
    }

    private static AsmaAllahData.VoiceProfile resolveAsmaVoiceProfile(
        Context context,
        String voiceMode
    ) {
        if ("radio_tv".equals(voiceMode) || "calm_sheikh".equals(voiceMode)) {
            return AsmaAllahData.getVoiceProfile(voiceMode);
        }
        SharedPreferences state = context.getSharedPreferences(
            BackgroundReminderScheduler.STATE_PREFS,
            Context.MODE_PRIVATE
        );
        int idx = state.getInt(KEY_ASMA_ROTATE_IDX, 0);
        AsmaAllahData.VoiceProfile chosen =
            AsmaAllahData.VOICES[Math.abs(idx) % AsmaAllahData.VOICES.length];
        state.edit().putInt(KEY_ASMA_ROTATE_IDX, (idx + 1) % AsmaAllahData.VOICES.length).apply();
        return chosen;
    }

    private static void handleAsmaAllahAlarm(Context context, Intent intent, boolean isTest) {
        acquireBroadcastHandoffWakeLock(context);
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        try {
            if (rawJson != null && !rawJson.isEmpty()) {
                root = new JSONObject(rawJson);
            }
        } catch (Exception ignored) {
            // ignore
        }

        boolean enabled = true;
        boolean notificationsEnabled = true;
        boolean meetingMode = false;
        String scheduleMode = "daily";
        int intervalHours = 4;
        String voiceMode = "rotate";
        float volume = 0.92f;

        if (root != null) {
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg != null) {
                enabled = bg.optBoolean("asmaAllahEnabled", true);
                scheduleMode = bg.optString("asmaAllahScheduleMode", "daily");
                intervalHours = Math.max(1, Math.min(24, bg.optInt("asmaAllahIntervalHours", 4)));
                voiceMode = bg.optString("asmaAllahVoiceMode", "rotate");
            }
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                notificationsEnabled = audio.optBoolean("notificationsEnabled", true);
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
                volume = (float) audio.optDouble("volume", 0.92);
            }
        }

        long nowMs = System.currentTimeMillis();
        long targetEpochMs = intent != null ? intent.getLongExtra("target_epoch_ms", 0L) : 0L;

        if (!isTest) {
            if (
                !enabled
                    || meetingMode
                    || isQuietModeSuppressingGeneral(root, nowMs)
                    || !BackgroundReminderScheduler.isNowWithinAsmaAllowedHours(context)
            ) {
                BackgroundReminderScheduler.scheduleNextAsmaNoAdvance(context);
                return;
            }

            SharedPreferences statePrefs = context.getSharedPreferences(
                BackgroundReminderScheduler.STATE_PREFS,
                Context.MODE_PRIVATE
            );
            String dedupeKey = targetEpochMs > 0L ? ("asma_" + targetEpochMs) : "";
            String lastFiredKey = statePrefs.getString(KEY_LAST_ASMA_FIRED_KEY, "");
            if (!dedupeKey.isEmpty() && dedupeKey.equals(lastFiredKey)) {
                BackgroundReminderScheduler.scheduleNextAsmaNoAdvance(context);
                return;
            }

            long lastFiredMs = BackgroundReminderScheduler.getAsmaLastFiredMs(context);
            if (lastFiredMs > 0L && Math.abs(nowMs - lastFiredMs) < 90_000L) {
                BackgroundReminderScheduler.scheduleNextAsmaNoAdvance(context);
                return;
            }

            if ("interval".equals(scheduleMode)) {
                long baselineMs = BackgroundReminderScheduler.getAsmaBaselineMs(context, root);
                long minIntervalMs = intervalHours * 3_600_000L;
                if (baselineMs > 0L && nowMs < baselineMs + minIntervalMs - 15_000L) {
                    BackgroundReminderScheduler.scheduleNextAsmaNoAdvance(context);
                    return;
                }
            }

            boolean foregroundAudioBusy = MihrabAudioService.isAnyForegroundAudioBusy();
            long[] conflictWindow = BackgroundReminderScheduler.findActiveAdhanConflictWindow(
                context,
                root,
                nowMs
            );
            if (foregroundAudioBusy || conflictWindow != null) {
                long retryAtMs = conflictWindow != null
                    ? conflictWindow[1]
                    : (MihrabAudioService.isAdhanServiceActive() ? (nowMs + 90_000L) : (nowMs + 45_000L));
                BackgroundReminderScheduler.scheduleAsmaRetryAt(context, retryAtMs);
                return;
            }

            if (!dedupeKey.isEmpty()) {
                statePrefs.edit().putString(KEY_LAST_ASMA_FIRED_KEY, dedupeKey).commit();
            }
            BackgroundReminderScheduler.recordAsmaFired(context, nowMs);
        }

        AsmaAllahData.VoiceProfile profile = resolveAsmaVoiceProfile(context, voiceMode);
        boolean screenOffOrLocked = isScreenOffOrLocked(context);

        if (!isTest && MainActivity.isAppInForeground && !screenOffOrLocked) {
            MainActivity.dispatchForegroundAsmaEvent(profile.id);
            return;
        }

        if (screenOffOrLocked) {
            wakeScreenBrieflyIfOff(context);
        }

        boolean postedEarlyNotif = false;
        if ((notificationsEnabled || isTest) && PrayerNotificationHelper.hasNotificationPermission(context)) {
            PrayerNotificationHelper.showAsmaAllahNotification(
                context,
                profile.id,
                profile.nameAr,
                true,
                isTest
            );
            postedEarlyNotif = true;
        }

        Intent serviceIntent = new Intent(context, MihrabAudioService.class);
        serviceIntent.setAction(MihrabAudioService.ACTION_PLAY_ASMA_ALLAH);
        serviceIntent.putExtra("voice_id", profile.id);
        serviceIntent.putExtra("volume", volume);
        serviceIntent.putExtra("use_fullscreen_intent", true);
        serviceIntent.putExtra("already_notified", postedEarlyNotif);

        try {
            ContextCompat.startForegroundService(context, serviceIntent);
        } catch (Exception ignored) {
            if (!postedEarlyNotif && (notificationsEnabled || isTest)) {
                PrayerNotificationHelper.showAsmaAllahNotification(
                    context,
                    profile.id,
                    profile.nameAr,
                    true,
                    isTest
                );
            }
        }

        if (isTest || WidgetBridgePlugin.canDrawOverlays(context) || screenOffOrLocked) {
            launchAsmaActivityCompat(context, profile.id);
        }
    }

    private static void launchAsmaActivityCompat(Context context, String voiceId) {
        if (context == null) return;
        String safeVoiceId = (voiceId != null && !voiceId.isEmpty()) ? voiceId : "radio_tv";
        if (context instanceof Activity) {
            final Activity hostActivity = (Activity) context;
            hostActivity.runOnUiThread(() -> {
                try {
                    Intent uiIntent = new Intent(hostActivity, AsmaAllahAlarmActivity.class);
                    uiIntent.putExtra("voice_id", safeVoiceId);
                    uiIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    hostActivity.startActivity(uiIntent);
                } catch (Throwable ignored) {
                    // ignore UI launch failure
                }
            });
            return;
        }
        try {
            PendingIntent fullPi = PrayerNotificationHelper.buildAsmaFullScreenPendingIntent(
                context,
                safeVoiceId
            );
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                android.os.Bundle options = ActivityOptions.makeBasic()
                    .setPendingIntentBackgroundActivityStartMode(
                        ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
                    )
                    .toBundle();
                fullPi.send(context, 0, null, null, null, null, options);
            } else {
                fullPi.send();
            }
            return;
        } catch (Throwable ignored) {
            // Fallback to direct startActivity
        }
        try {
            Intent fullIntent = new Intent(context, AsmaAllahAlarmActivity.class);
            fullIntent.putExtra("voice_id", safeVoiceId);
            fullIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
            );
            context.startActivity(fullIntent);
        } catch (Throwable ignored) {
            // fullScreenIntent / heads-up notification will still present it cleanly
        }
    }

    private static boolean isQuietNow(JSONObject quietMode, long nowMs) {
        if (quietMode == null) return false;
        if (quietMode.optBoolean("manualActive", false)) return true;
        long pauseUntilMs = quietMode.optLong("pauseUntilMs", 0L);
        if (pauseUntilMs > nowMs) return true;
        JSONArray schedules = quietMode.optJSONArray("schedules");
        if (schedules != null) {
            Calendar cal = Calendar.getInstance();
            cal.setTimeInMillis(nowMs);
            int nowMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
            for (int i = 0; i < schedules.length(); i++) {
                JSONObject slot = schedules.optJSONObject(i);
                if (slot == null || !slot.optBoolean("enabled", false)) continue;
                int startMin = parseQuietHHmm(slot.optString("startTime", "23:00"), 23 * 60);
                int endMin = parseQuietHHmm(slot.optString("endTime", "06:00"), 6 * 60);
                if (startMin == endMin) return true;
                if (startMin < endMin) {
                    if (nowMin >= startMin && nowMin < endMin) return true;
                } else {
                    if (nowMin >= startMin || nowMin < endMin) return true;
                }
            }
        }
        return false;
    }

    private static int parseQuietHHmm(String hhmm, int fallback) {
        if (hhmm == null || !hhmm.contains(":")) return fallback;
        try {
            String[] parts = hhmm.trim().split(":");
            int h = Math.max(0, Math.min(23, Integer.parseInt(parts[0])));
            int m = Math.max(0, Math.min(59, Integer.parseInt(parts[1])));
            return h * 60 + m;
        } catch (Exception e) {
            return fallback;
        }
    }

    public static boolean isQuietModeSuppressingGeneral(JSONObject root, long nowMs) {
        if (root == null) return false;
        JSONObject quietMode = root.optJSONObject("quietMode");
        return isQuietNow(quietMode, nowMs);
    }

    public static boolean isQuietModeSuppressingPrayer(JSONObject root, String prayerKey, long nowMs) {
        if (root == null) return false;
        JSONObject quietMode = root.optJSONObject("quietMode");
        if (!isQuietNow(quietMode, nowMs)) return false;
        String policy = quietMode != null ? quietMode.optString("exceptionPolicy", "fajr_only") : "fajr_only";
        if ("all_adhan".equals(policy)) {
            return "sunrise".equals(prayerKey);
        }
        if ("fajr_only".equals(policy)) {
            return !"fajr".equals(prayerKey);
        }
        if ("custom".equals(policy)) {
            if ("sunrise".equals(prayerKey)) return true;
            JSONArray customArr = quietMode != null ? quietMode.optJSONArray("customExemptPrayers") : null;
            if (customArr == null || customArr.length() == 0) return true;
            for (int i = 0; i < customArr.length(); i++) {
                if (prayerKey != null && prayerKey.equals(customArr.optString(i, ""))) {
                    return false;
                }
            }
            return true;
        }
        return true;
    }

    private static SalawatPreset resolveRotatingPreset(
        Context context,
        String voiceMode,
        SalawatPreset[] presets,
        String prefsKey
    ) {
        if (voiceMode != null && !"rotate".equals(voiceMode)) {
            for (SalawatPreset preset : presets) {
                if (preset.id.equals(voiceMode)) {
                    return preset;
                }
            }
        }
        SharedPreferences state = context.getSharedPreferences(
            BackgroundReminderScheduler.STATE_PREFS,
            Context.MODE_PRIVATE
        );
        int idx = state.getInt(prefsKey, 0);
        SalawatPreset chosen = presets[Math.abs(idx) % presets.length];
        state.edit().putInt(prefsKey, (idx + 1) % presets.length).apply();
        return chosen;
    }

    private static SalawatPreset resolveSalawatPreset(Context context, String voiceMode) {
        return resolveRotatingPreset(context, voiceMode, SALAWAT_PRESETS, KEY_SALAWAT_ROTATE_IDX);
    }

    private static boolean isScreenOffOrLocked(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                return true;
            }
            KeyguardManager km = (KeyguardManager) context.getSystemService(Context.KEYGUARD_SERVICE);
            if (km != null && km.isKeyguardLocked()) {
                return true;
            }
        } catch (Exception ignored) {
            // ignore
        }
        return false;
    }

    @SuppressWarnings("deprecation")
    private static void wakeScreenBrieflyIfOff(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null && !pm.isInteractive()) {
                PowerManager.WakeLock screenWl = pm.newWakeLock(
                    PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                        | PowerManager.ACQUIRE_CAUSES_WAKEUP
                        | PowerManager.ON_AFTER_RELEASE,
                    "mihrab:adhan_screen_wake"
                );
                screenWl.setReferenceCounted(false);
                screenWl.acquire(6_000L);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private static void launchAdhanAlarmActivityCompat(
        Context context,
        String prayerKey,
        String prayerNameAr,
        String prayerTime12,
        String cityNameAr,
        String reciterNameAr,
        String mosqueTheme
    ) {
        if (context == null) return;
        if (context instanceof Activity) {
            final Activity hostActivity = (Activity) context;
            hostActivity.runOnUiThread(() -> {
                try {
                    Intent uiIntent = new Intent(hostActivity, AdhanAlarmActivity.class);
                    uiIntent.putExtra("prayer_key", prayerKey);
                    uiIntent.putExtra("prayer_name", prayerNameAr);
                    uiIntent.putExtra("prayer_time12", prayerTime12);
                    uiIntent.putExtra("city_name", cityNameAr);
                    uiIntent.putExtra("reciter_name", reciterNameAr);
                    uiIntent.putExtra("mosque_theme", mosqueTheme);
                    uiIntent.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
                    hostActivity.startActivity(uiIntent);
                } catch (Throwable ignored) {
                    // ignore UI launch failure
                }
            });
            return;
        }
        try {
            PendingIntent fullPi = PrayerNotificationHelper.buildAdhanFullScreenPendingIntent(
                context,
                prayerKey,
                prayerNameAr,
                prayerTime12,
                cityNameAr,
                reciterNameAr,
                mosqueTheme
            );
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                android.os.Bundle options = ActivityOptions.makeBasic()
                    .setPendingIntentBackgroundActivityStartMode(
                        ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
                    )
                    .toBundle();
                fullPi.send(context, 0, null, null, null, null, options);
            } else {
                fullPi.send();
            }
            return;
        } catch (Throwable ignored) {
            // Fallback to direct startActivity
        }
        try {
            Intent fullIntent = new Intent(context, AdhanAlarmActivity.class);
            fullIntent.putExtra("prayer_key", prayerKey);
            fullIntent.putExtra("prayer_name", prayerNameAr);
            fullIntent.putExtra("prayer_time12", prayerTime12);
            fullIntent.putExtra("city_name", cityNameAr);
            fullIntent.putExtra("reciter_name", reciterNameAr);
            fullIntent.putExtra("mosque_theme", mosqueTheme);
            fullIntent.addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
            );
            context.startActivity(fullIntent);
        } catch (Throwable ignored) {
            // fullScreenIntent / heads-up notification will still present it cleanly
        }
    }

    private static void acquireBroadcastHandoffWakeLock(Context context) {
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                PowerManager.WakeLock wl = pm.newWakeLock(
                    PowerManager.PARTIAL_WAKE_LOCK,
                    "mihrab:alarm_handoff"
                );
                wl.setReferenceCounted(false);
                wl.acquire(8_000L);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private static void triggerGentleVibration(Context context) {
        try {
            Vibrator v = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            if (v == null || !v.hasVibrator()) return;
            long[] pattern = new long[] { 0, 300, 150, 300 };
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                v.vibrate(VibrationEffect.createWaveform(pattern, -1));
            } else {
                v.vibrate(pattern, -1);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private static final class SalawatPreset {
        final String id;
        final String sheikhNameAr;
        final String formulaAr;
        final String assetPath;
        final String[] remoteUrls;

        SalawatPreset(String id, String sheikhNameAr, String formulaAr, String assetPath) {
            this(id, sheikhNameAr, formulaAr, assetPath, new String[0]);
        }

        SalawatPreset(
            String id,
            String sheikhNameAr,
            String formulaAr,
            String assetPath,
            String[] remoteUrls
        ) {
            this.id = id;
            this.sheikhNameAr = sheikhNameAr;
            this.formulaAr = formulaAr;
            this.assetPath = assetPath;
            this.remoteUrls = remoteUrls != null ? remoteUrls : new String[0];
        }
    }

    private static String[] jsonArrayToStringArray(JSONArray arr) {
        if (arr == null || arr.length() == 0) return new String[0];
        List<String> list = new ArrayList<>();
        for (int i = 0; i < arr.length(); i++) {
            String item = arr.optString(i, "");
            if (item != null && !item.trim().isEmpty()) {
                list.add(item.trim());
            }
        }
        return list.toArray(new String[0]);
    }
}
