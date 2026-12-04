package com.almawaqeet.mihrab;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.app.ServiceCompat;
import java.io.File;

public class MihrabAudioService extends Service {
    public static final String ACTION_PLAY_ADHAN = "com.almawaqeet.mihrab.SERVICE_PLAY_ADHAN";
    public static final String ACTION_PLAY_SALAWAT = "com.almawaqeet.mihrab.SERVICE_PLAY_SALAWAT";
    public static final String ACTION_PLAY_PRE_ADHAN = "com.almawaqeet.mihrab.SERVICE_PLAY_PRE_ADHAN";
    public static final String ACTION_PLAY_IQAMA = "com.almawaqeet.mihrab.SERVICE_PLAY_IQAMA";
    public static final String ACTION_PLAY_LAST_THIRD_VERSE = "com.almawaqeet.mihrab.SERVICE_PLAY_LAST_THIRD_VERSE";
    public static final String ACTION_PLAY_ASMA_ALLAH = "com.almawaqeet.mihrab.SERVICE_PLAY_ASMA_ALLAH";
    public static final String ACTION_TOGGLE_PAUSE_ASMA_ALLAH = "com.almawaqeet.mihrab.SERVICE_TOGGLE_PAUSE_ASMA_ALLAH";
    public static final String ACTION_SEEK_ASMA_ALLAH = "com.almawaqeet.mihrab.SERVICE_SEEK_ASMA_ALLAH";
    public static final String ACTION_TOGGLE_MUTE_ADHAN = "com.almawaqeet.mihrab.SERVICE_TOGGLE_MUTE_ADHAN";
    public static final String ACTION_SKIP_ADHAN_TO_DUA = "com.almawaqeet.mihrab.SERVICE_SKIP_ADHAN_TO_DUA";
    public static final String ACTION_REPLAY_ADHAN = "com.almawaqeet.mihrab.SERVICE_REPLAY_ADHAN";
    public static final String ACTION_STOP = "com.almawaqeet.mihrab.SERVICE_STOP";

    private static volatile boolean asmaModeActive = false;
    private static volatile boolean asmaPlaying = false;
    private static volatile boolean asmaPaused = false;
    private static volatile String activeAsmaVoiceId = "radio_tv";
    private static volatile int asmaPositionMs = 0;
    private static volatile int asmaDurationMs = (int) (AsmaAllahData.VOICE_RADIO_TV.expectedDurationSec * 1000.0);

    private static volatile boolean adhanModeActive = false;
    private static volatile String activeAdhanStage = "adhan";
    private static volatile String activeAdhanPrayerKey = "dhuhr";
    private static volatile String activeAdhanPrayerNameAr = "الصلاة";
    private static volatile String activeAdhanReciterNameAr = "";
    private static volatile boolean adhanPlaying = false;
    private static volatile boolean adhanMuted = false;
    private static volatile boolean adhanCompleted = false;
    private static volatile int adhanPositionMs = 0;
    private static volatile int adhanDurationMs = 0;
    private static volatile long adhanSessionId = 0L;
    private static volatile boolean salawatPlaying = false;
    private static volatile boolean prayerAlertPlaying = false;
    private static volatile boolean lastThirdPlaying = false;

    public static boolean isAsmaServiceActive() {
        return asmaModeActive;
    }

    public static boolean isAsmaPlaying() {
        return asmaModeActive && asmaPlaying;
    }

    public static boolean isAsmaPaused() {
        return asmaModeActive && asmaPaused;
    }

    public static String getAsmaVoiceId() {
        return activeAsmaVoiceId;
    }

    public static int getAsmaCurrentPositionMs() {
        return asmaPositionMs;
    }

    public static int getAsmaDurationMs() {
        return asmaDurationMs;
    }

    public static boolean isAdhanServiceActive() {
        return adhanModeActive;
    }

    public static String getAdhanStage() {
        return activeAdhanStage;
    }

    public static String getAdhanPrayerKey() {
        return activeAdhanPrayerKey;
    }

    public static String getAdhanPrayerNameAr() {
        return activeAdhanPrayerNameAr;
    }

    public static String getAdhanReciterNameAr() {
        return activeAdhanReciterNameAr;
    }

    public static boolean isAdhanPlaying() {
        return adhanModeActive && adhanPlaying;
    }

    public static boolean isAdhanMuted() {
        return adhanMuted;
    }

    public static boolean isAdhanCompleted() {
        return adhanCompleted;
    }

    public static int getAdhanPositionMs() {
        return adhanPositionMs;
    }

    public static int getAdhanDurationMs() {
        return adhanDurationMs;
    }

    public static long getAdhanSessionId() {
        return adhanSessionId;
    }

    public static boolean isSalawatPlaying() {
        return salawatPlaying;
    }

    public static boolean isPrayerAlertAudioActive() {
        return prayerAlertPlaying;
    }

    public static boolean isLastThirdPlaying() {
        return lastThirdPlaying;
    }

    public static boolean isAnyForegroundAudioBusy() {
        return adhanModeActive
            || asmaModeActive
            || salawatPlaying
            || prayerAlertPlaying
            || lastThirdPlaying;
    }

    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private Runnable stopSafetyRunnable;
    private Runnable asmaProgressRunnable;
    private Runnable adhanProgressRunnable;
    private int activePlaybackToken = 0;
    private int pendingStartSeekMs = 0;
    private String currentMode = "";
    private String currentPrayerKey = "dhuhr";
    private String currentPrayerNameAr = "الصلاة";
    private String currentPrayerTime12 = "";
    private String currentCityNameAr = "مواقيت الصلاة";
    private String currentReciterNameAr = "";
    private String currentMosqueTheme = "auto";
    private boolean autoDuaAfterAdhan = false;
    private boolean savedAutoDuaAfterAdhan = false;
    private String currentAdhanAsset = "/audio/adhan-makkah.mp3";
    private String[] currentAdhanRemoteUrls = null;
    private String currentAdhanFallbackAsset = "/audio/adhan-makkah.mp3";
    private String currentDuaAsset = "/audio/dua-shaarawy.mp3";
    private String[] currentDuaRemoteUrls = null;
    private String pendingDuaAssetPath = "";
    private String[] pendingDuaRemoteUrls = null;
    private float currentVolume = 1.0f;
    private boolean currentAdhanMuted = false;

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null || intent.getAction() == null) {
            stopSelfCleanly(false);
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopSelfCleanly(true);
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_SALAWAT.equals(action)) {
            boolean forceRestart = intent.getBooleanExtra("force_restart", false);
            boolean alreadyPlayingSalawat = salawatPlaying && "salawat".equals(currentMode);
            if (!alreadyPlayingSalawat) {
                try {
                    alreadyPlayingSalawat =
                        mediaPlayer != null
                            && mediaPlayer.isPlaying()
                            && "salawat".equals(currentMode);
                } catch (Exception ignored) {
                    alreadyPlayingSalawat = false;
                }
            }
            if (alreadyPlayingSalawat && !forceRestart) {
                return START_NOT_STICKY;
            }
        }

        if (ACTION_TOGGLE_PAUSE_ASMA_ALLAH.equals(action)) {
            handleTogglePauseAsma();
            return START_NOT_STICKY;
        }

        if (ACTION_SEEK_ASMA_ALLAH.equals(action)) {
            int seekPosMs = Math.max(0, intent.getIntExtra("seek_position_ms", 0));
            boolean resumeIfPaused = intent.getBooleanExtra("resume_if_paused", false);
            if ("asma_allah".equals(currentMode) && mediaPlayer != null) {
                handleSeekAsma(seekPosMs, resumeIfPaused);
                return START_NOT_STICKY;
            }
            // If not active yet, fall through into fresh Asma playback starting at seekPosMs
            intent.putExtra("voice_id", activeAsmaVoiceId);
            intent.putExtra("seek_position_ms", seekPosMs);
            action = ACTION_PLAY_ASMA_ALLAH;
        }

        if (ACTION_TOGGLE_MUTE_ADHAN.equals(action)) {
            if ("adhan".equals(currentMode) || "dua".equals(currentMode)) {
                boolean nextMuted = intent.hasExtra("muted")
                    ? intent.getBooleanExtra("muted", !currentAdhanMuted)
                    : !currentAdhanMuted;
                currentAdhanMuted = nextMuted;
                adhanMuted = nextMuted;
                if (mediaPlayer != null) {
                    try {
                        float eff = nextMuted ? 0f : currentVolume;
                        mediaPlayer.setVolume(eff, eff);
                    } catch (Exception ignored) {
                        // ignore volume errors
                    }
                }
            }
            return START_NOT_STICKY;
        }

        if (ACTION_SKIP_ADHAN_TO_DUA.equals(action)) {
            if ("adhan".equals(currentMode) || "dua".equals(currentMode)) {
                activePlaybackToken++;
                mainHandler.removeCallbacksAndMessages(null);
                stopSafetyRunnable = null;
                adhanProgressRunnable = null;
                autoDuaAfterAdhan = false;
                pendingDuaAssetPath = "";
                pendingDuaRemoteUrls = null;
                startDuaAfterAdhanPlayback(currentDuaAsset, currentDuaRemoteUrls);
            }
            return START_NOT_STICKY;
        }

        if (ACTION_REPLAY_ADHAN.equals(action)) {
            if ("adhan".equals(currentMode) || "dua".equals(currentMode) || adhanModeActive) {
                activePlaybackToken++;
                mainHandler.removeCallbacksAndMessages(null);
                stopSafetyRunnable = null;
                adhanProgressRunnable = null;
                String requestedStage = intent.getStringExtra("stage");
                if ("dua".equals(requestedStage)) {
                    autoDuaAfterAdhan = false;
                    startDuaAfterAdhanPlayback(currentDuaAsset, currentDuaRemoteUrls);
                } else {
                    startAdhanReplay();
                }
            }
            return START_NOT_STICKY;
        }

        activePlaybackToken++;
        mainHandler.removeCallbacksAndMessages(null);
        stopSafetyRunnable = null;
        asmaProgressRunnable = null;
        adhanProgressRunnable = null;
        pendingStartSeekMs = 0;
        if (!ACTION_PLAY_ASMA_ALLAH.equals(action)) {
            resetAsmaState();
        }
        if (!ACTION_PLAY_ADHAN.equals(action)) {
            resetAdhanState(false);
        }
        resetAuxPlaybackState();

        if (ACTION_PLAY_ADHAN.equals(action)) {
            currentMode = "adhan";
            PrayerNotificationHelper.cancelSalawatNotification(this);
            String prayerKey = intent.getStringExtra("prayer_key");
            String prayerNameAr = intent.getStringExtra("prayer_name");
            String prayerTime12 = intent.getStringExtra("prayer_time12");
            String cityNameAr = intent.getStringExtra("city_name");
            String reciterNameAr = intent.getStringExtra("reciter_name");
            String mosqueTheme = intent.getStringExtra("mosque_theme");
            boolean useFullScreen = intent.getBooleanExtra("use_fullscreen_intent", true);

            currentPrayerKey = prayerKey != null ? prayerKey : "dhuhr";
            currentPrayerNameAr = prayerNameAr != null ? prayerNameAr : "الصلاة";
            currentPrayerTime12 = prayerTime12 != null ? prayerTime12 : "";
            currentCityNameAr = cityNameAr != null ? cityNameAr : "مواقيت الصلاة";
            currentReciterNameAr = reciterNameAr != null ? reciterNameAr : "";
            currentMosqueTheme = mosqueTheme != null ? mosqueTheme : "auto";

            boolean alreadyNotified = intent.getBooleanExtra("already_notified", false);
            Notification notification = PrayerNotificationHelper.buildAdhanForegroundNotification(
                this,
                currentPrayerKey,
                currentPrayerNameAr,
                currentPrayerTime12,
                currentCityNameAr,
                currentReciterNameAr,
                currentMosqueTheme,
                useFullScreen,
                alreadyNotified
            );
            promoteForeground(PrayerNotificationHelper.ADHAN_ALERT_NOTIFICATION_ID, notification);

            String primaryAsset = intent.getStringExtra("asset_path");
            String[] remoteUrls = intent.getStringArrayExtra("remote_urls");
            String fallbackAsset = intent.getStringExtra("fallback_asset_path");
            currentAdhanAsset = (primaryAsset != null && !primaryAsset.isEmpty())
                ? primaryAsset
                : "/audio/adhan-makkah.mp3";
            currentAdhanRemoteUrls = remoteUrls;
            currentAdhanFallbackAsset = (fallbackAsset != null && !fallbackAsset.isEmpty())
                ? fallbackAsset
                : "/audio/adhan-makkah.mp3";

            pendingDuaAssetPath = intent.getStringExtra("dua_asset_path");
            pendingDuaRemoteUrls = intent.getStringArrayExtra("dua_remote_urls");
            currentDuaAsset = (pendingDuaAssetPath != null && !pendingDuaAssetPath.isEmpty())
                ? pendingDuaAssetPath
                : "/audio/dua-shaarawy.mp3";
            currentDuaRemoteUrls = pendingDuaRemoteUrls;
            autoDuaAfterAdhan = intent.getBooleanExtra("auto_dua", false);
            savedAutoDuaAfterAdhan = autoDuaAfterAdhan;
            currentVolume = Math.max(0.15f, Math.min(1.0f, intent.getFloatExtra("volume", 1.0f)));
            currentAdhanMuted = false;

            adhanSessionId++;
            adhanModeActive = true;
            activeAdhanStage = "adhan";
            activeAdhanPrayerKey = currentPrayerKey;
            activeAdhanPrayerNameAr = currentPrayerNameAr;
            activeAdhanReciterNameAr = currentReciterNameAr;
            adhanPlaying = true;
            adhanMuted = false;
            adhanCompleted = false;
            adhanPositionMs = 0;
            adhanDurationMs = 0;

            acquireTimedWakeLock(7 * 60 * 1000L);
            scheduleSafetyStop(7 * 60 * 1000L, false);
            startAdhanProgressTicker(activePlaybackToken);
            playAssetWithFallback(
                currentAdhanAsset,
                currentAdhanRemoteUrls,
                currentAdhanFallbackAsset,
                AudioAttributes.USAGE_ALARM,
                true
            );
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_SALAWAT.equals(action)) {
            currentMode = "salawat";
            salawatPlaying = true;
            String sheikhName = intent.getStringExtra("sheikh_name");
            String formulaAr = intent.getStringExtra("formula_text");
            String primaryAsset = intent.getStringExtra("asset_path");
            String[] remoteUrls = intent.getStringArrayExtra("remote_urls");
            String fallbackAsset = intent.getStringExtra("fallback_asset_path");
            autoDuaAfterAdhan = false;
            pendingDuaAssetPath = "";
            currentVolume = Math.max(0.15f, Math.min(1.0f, intent.getFloatExtra("volume", 0.9f)));

            PrayerNotificationHelper.cancelSalawatNotification(this);
            Notification notification = PrayerNotificationHelper.buildSalawatNotification(
                this,
                sheikhName,
                formulaAr
            );
            promoteForeground(PrayerNotificationHelper.SALAWAT_NOTIFICATION_ID, notification);

            acquireTimedWakeLock(10 * 60 * 1000L);
            scheduleSafetyStop(9 * 60 * 1000L, false);
            playAssetWithFallback(primaryAsset, remoteUrls, fallbackAsset, AudioAttributes.USAGE_MEDIA, false);
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_PRE_ADHAN.equals(action)) {
            currentMode = "pre_adhan";
            prayerAlertPlaying = true;
            String prayerNameAr = intent.getStringExtra("prayer_name");
            int reminderMinutes = intent.getIntExtra("reminder_minutes", 10);
            String cityNameAr = intent.getStringExtra("city_name");
            String sheikhName = intent.getStringExtra("sheikh_name");
            String primaryAsset = intent.getStringExtra("asset_path");
            String[] remoteUrls = intent.getStringArrayExtra("remote_urls");
            String fallbackAsset = intent.getStringExtra("fallback_asset_path");
            autoDuaAfterAdhan = false;
            pendingDuaAssetPath = "";
            currentVolume = Math.max(0.15f, Math.min(1.0f, intent.getFloatExtra("volume", 1.0f)));

            PrayerNotificationHelper.cancelPreAdhanNotification(this);
            Notification notification = PrayerNotificationHelper.buildPreAdhanNotification(
                this,
                prayerNameAr != null ? prayerNameAr : "الصلاة",
                reminderMinutes,
                cityNameAr != null ? cityNameAr : "مواقيت الصلاة",
                sheikhName != null ? sheikhName : ""
            );
            promoteForeground(PrayerNotificationHelper.PRE_ADHAN_NOTIFICATION_ID, notification);

            acquireTimedWakeLock(90 * 1000L);
            scheduleSafetyStop(65 * 1000L, false);
            playAssetWithFallback(primaryAsset, remoteUrls, fallbackAsset, AudioAttributes.USAGE_ALARM, false);
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_IQAMA.equals(action)) {
            currentMode = "iqama";
            prayerAlertPlaying = true;
            String prayerKey = intent.getStringExtra("prayer_key");
            String prayerNameAr = intent.getStringExtra("prayer_name");
            String cityNameAr = intent.getStringExtra("city_name");
            String sheikhName = intent.getStringExtra("sheikh_name");
            String mosqueTheme = intent.getStringExtra("mosque_theme");
            String primaryAsset = intent.getStringExtra("asset_path");
            String fallbackAsset = intent.getStringExtra("fallback_asset_path");
            autoDuaAfterAdhan = false;
            pendingDuaAssetPath = "";
            currentVolume = Math.max(0.15f, Math.min(1.0f, intent.getFloatExtra("volume", 1.0f)));

            PrayerNotificationHelper.cancelIqamaNotification(this);
            Notification notification = PrayerNotificationHelper.buildIqamaNotification(
                this,
                prayerKey != null ? prayerKey : "dhuhr",
                prayerNameAr != null ? prayerNameAr : "الصلاة",
                cityNameAr != null ? cityNameAr : "مواقيت الصلاة",
                sheikhName != null ? sheikhName : "",
                mosqueTheme != null ? mosqueTheme : "auto"
            );
            promoteForeground(PrayerNotificationHelper.IQAMA_NOTIFICATION_ID, notification);

            acquireTimedWakeLock(2 * 60 * 1000L);
            scheduleSafetyStop(95 * 1000L, false);
            playAssetWithFallback(primaryAsset, fallbackAsset, AudioAttributes.USAGE_ALARM, false);
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_LAST_THIRD_VERSE.equals(action)) {
            currentMode = "last_third";
            lastThirdPlaying = true;
            String verseText = intent.getStringExtra("verse_text");
            String surah = intent.getStringExtra("verse_surah");
            String reciterNameAr = intent.getStringExtra("reciter_name");
            String fajrTime12 = intent.getStringExtra("fajr_time12");
            String[] assetPaths = intent.getStringArrayExtra("asset_paths");
            String primaryAsset = intent.getStringExtra("asset_path");
            String fallbackAsset = intent.getStringExtra("fallback_asset_path");
            autoDuaAfterAdhan = false;
            pendingDuaAssetPath = "";
            currentVolume = Math.max(0.15f, Math.min(1.0f, intent.getFloatExtra("volume", 0.95f)));

            PrayerNotificationHelper.cancelLastThirdNotification(this);
            Notification notification = PrayerNotificationHelper.buildLastThirdNotification(
                this,
                verseText,
                surah,
                reciterNameAr,
                fajrTime12
            );
            promoteForeground(PrayerNotificationHelper.LAST_THIRD_NOTIFICATION_ID, notification);

            acquireTimedWakeLock(2 * 60 * 1000L);
            scheduleSafetyStop(110 * 1000L, false);
            if (assetPaths != null && assetPaths.length > 0) {
                playPlaylistWithFallback(assetPaths, 0, fallbackAsset, AudioAttributes.USAGE_ALARM);
            } else {
                playAssetWithFallback(primaryAsset, fallbackAsset, AudioAttributes.USAGE_ALARM, false);
            }
            return START_NOT_STICKY;
        }

        if (ACTION_PLAY_ASMA_ALLAH.equals(action)) {
            startAsmaPlayback(intent);
            return START_NOT_STICKY;
        }

        stopSelfCleanly(false);
        return START_NOT_STICKY;
    }

    private void startAsmaPlayback(Intent intent) {
        currentMode = "asma_allah";
        String voiceId = intent.getStringExtra("voice_id");
        AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(voiceId);
        activeAsmaVoiceId = profile.id;
        asmaModeActive = true;
        asmaPlaying = true;
        asmaPaused = false;
        pendingStartSeekMs = Math.max(0, intent.getIntExtra("seek_position_ms", 0));
        asmaPositionMs = pendingStartSeekMs;
        asmaDurationMs = (int) Math.round(profile.expectedDurationSec * 1000.0);

        autoDuaAfterAdhan = false;
        pendingDuaAssetPath = "";
        pendingDuaRemoteUrls = null;
        currentVolume = Math.max(0.15f, Math.min(1.0f, intent.getFloatExtra("volume", 0.92f)));

        boolean useFullScreen = intent.getBooleanExtra("use_fullscreen_intent", true);
        boolean alreadyNotified = intent.getBooleanExtra("already_notified", false);
        Notification notification = PrayerNotificationHelper.buildAsmaAllahNotification(
            this,
            profile.id,
            profile.nameAr,
            useFullScreen,
            alreadyNotified
        );
        promoteForeground(PrayerNotificationHelper.ASMA_ALLAH_NOTIFICATION_ID, notification);

        acquireTimedWakeLock(7 * 60 * 1000L);
        scheduleSafetyStop(7 * 60 * 1000L, false);
        startAsmaProgressTicker(activePlaybackToken);
        playAssetWithFallback(
            profile.assetPath,
            profile.remoteUrls,
            "/audio/asma-radio-tv.mp3",
            AudioAttributes.USAGE_MEDIA,
            false
        );
    }

    private void handleTogglePauseAsma() {
        if (!"asma_allah".equals(currentMode) || mediaPlayer == null) {
            Intent restartIntent = new Intent(this, MihrabAudioService.class);
            restartIntent.setAction(ACTION_PLAY_ASMA_ALLAH);
            restartIntent.putExtra("voice_id", activeAsmaVoiceId);
            restartIntent.putExtra("already_notified", true);
            activePlaybackToken++;
            mainHandler.removeCallbacksAndMessages(null);
            stopSafetyRunnable = null;
            asmaProgressRunnable = null;
            startAsmaPlayback(restartIntent);
            return;
        }
        try {
            if (mediaPlayer.isPlaying()) {
                mediaPlayer.pause();
                asmaPlaying = false;
                asmaPaused = true;
                try {
                    asmaPositionMs = Math.max(0, mediaPlayer.getCurrentPosition());
                } catch (Exception ignored) {
                    // keep previous
                }
                if (stopSafetyRunnable != null) {
                    mainHandler.removeCallbacks(stopSafetyRunnable);
                    stopSafetyRunnable = null;
                }
                releaseWakeLock();
                scheduleSafetyStop(15 * 60 * 1000L, false);
            } else {
                requestShortAudioFocus();
                mediaPlayer.start();
                asmaPlaying = true;
                asmaPaused = false;
                int cur = 0;
                int dur = asmaDurationMs;
                try {
                    cur = Math.max(0, mediaPlayer.getCurrentPosition());
                    if (mediaPlayer.getDuration() > 0) {
                        dur = mediaPlayer.getDuration();
                    }
                } catch (Exception ignored) {
                    // keep previous
                }
                asmaPositionMs = cur;
                asmaDurationMs = dur;
                long remainingMs = Math.max(45_000L, (dur - cur) + 20_000L);
                acquireTimedWakeLock(remainingMs + 15_000L);
                scheduleSafetyStop(remainingMs, false);
                startAsmaProgressTicker(activePlaybackToken);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void handleSeekAsma(int seekPosMs, boolean resumeIfPaused) {
        if (mediaPlayer == null) return;
        try {
            int dur = mediaPlayer.getDuration();
            if (dur > 0) {
                asmaDurationMs = dur;
            } else {
                dur = asmaDurationMs;
            }
            int safeTarget = Math.max(0, Math.min(Math.max(0, dur - 300), seekPosMs));
            mediaPlayer.seekTo(safeTarget);
            asmaPositionMs = safeTarget;
            if (resumeIfPaused && !mediaPlayer.isPlaying()) {
                requestShortAudioFocus();
                mediaPlayer.start();
                asmaPlaying = true;
                asmaPaused = false;
                long remainingMs = Math.max(45_000L, (dur - safeTarget) + 20_000L);
                acquireTimedWakeLock(remainingMs + 15_000L);
                scheduleSafetyStop(remainingMs, false);
                startAsmaProgressTicker(activePlaybackToken);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void startAsmaProgressTicker(final int expectedToken) {
        if (asmaProgressRunnable != null) {
            mainHandler.removeCallbacks(asmaProgressRunnable);
        }
        asmaProgressRunnable = new Runnable() {
            @Override
            public void run() {
                if (expectedToken != activePlaybackToken || !"asma_allah".equals(currentMode)) {
                    return;
                }
                if (mediaPlayer != null) {
                    try {
                        int dur = mediaPlayer.getDuration();
                        if (dur > 0) {
                            asmaDurationMs = dur;
                        }
                        asmaPositionMs = Math.max(0, mediaPlayer.getCurrentPosition());
                        boolean playingNow = mediaPlayer.isPlaying();
                        asmaPlaying = playingNow;
                        asmaPaused = !playingNow && asmaModeActive;
                    } catch (Exception ignored) {
                        // ignore transient state errors
                    }
                }
                mainHandler.postDelayed(this, 200L);
            }
        };
        mainHandler.post(asmaProgressRunnable);
    }

    private void resetAsmaState() {
        asmaModeActive = false;
        asmaPlaying = false;
        asmaPaused = false;
        asmaPositionMs = 0;
        pendingStartSeekMs = 0;
    }

    private void resetAdhanState(boolean completed) {
        adhanModeActive = false;
        adhanPlaying = false;
        adhanPositionMs = 0;
        adhanDurationMs = 0;
        adhanCompleted = completed;
    }

    private void resetAuxPlaybackState() {
        salawatPlaying = false;
        prayerAlertPlaying = false;
        lastThirdPlaying = false;
    }

    private void startAdhanReplay() {
        currentMode = "adhan";
        autoDuaAfterAdhan = savedAutoDuaAfterAdhan;
        pendingDuaAssetPath = currentDuaAsset;
        pendingDuaRemoteUrls = currentDuaRemoteUrls;
        adhanModeActive = true;
        activeAdhanStage = "adhan";
        adhanPlaying = true;
        adhanCompleted = false;
        adhanPositionMs = 0;
        adhanDurationMs = 0;

        acquireTimedWakeLock(7 * 60 * 1000L);
        scheduleSafetyStop(7 * 60 * 1000L, false);
        startAdhanProgressTicker(activePlaybackToken);
        playAssetWithFallback(
            currentAdhanAsset,
            currentAdhanRemoteUrls,
            currentAdhanFallbackAsset,
            AudioAttributes.USAGE_ALARM,
            true
        );
    }

    private void startAdhanProgressTicker(final int expectedToken) {
        if (adhanProgressRunnable != null) {
            mainHandler.removeCallbacks(adhanProgressRunnable);
        }
        adhanProgressRunnable = new Runnable() {
            @Override
            public void run() {
                if (
                    expectedToken != activePlaybackToken
                        || (!"adhan".equals(currentMode) && !"dua".equals(currentMode))
                ) {
                    return;
                }
                if (mediaPlayer != null) {
                    try {
                        int dur = mediaPlayer.getDuration();
                        if (dur > 0) {
                            adhanDurationMs = dur;
                        }
                        adhanPositionMs = Math.max(0, mediaPlayer.getCurrentPosition());
                        adhanPlaying = mediaPlayer.isPlaying();
                    } catch (Exception ignored) {
                        // ignore transient state errors
                    }
                }
                mainHandler.postDelayed(this, 200L);
            }
        };
        mainHandler.post(adhanProgressRunnable);
    }

    private float getEffectivePlaybackVolume() {
        if (("adhan".equals(currentMode) || "dua".equals(currentMode)) && currentAdhanMuted) {
            return 0f;
        }
        return currentVolume;
    }

    private void promoteForeground(int notificationId, Notification notification) {
        PrayerNotificationHelper.ensureChannels(this);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ServiceCompat.startForeground(
                    this,
                    notificationId,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                );
            } else {
                startForeground(notificationId, notification);
            }
        } catch (Throwable e) {
            try {
                startForeground(notificationId, notification);
            } catch (Throwable fallbackErr) {
                try {
                    Notification minimal = new androidx.core.app.NotificationCompat.Builder(
                        this,
                        PrayerNotificationHelper.CHANNEL_ADHAN_ID
                    )
                        .setSmallIcon(R.drawable.ic_stat_mihrab)
                        .setContentTitle("مواقيت الصلاة - محراب")
                        .setContentText("تشغيل التنبيه الصوتي")
                        .setPriority(androidx.core.app.NotificationCompat.PRIORITY_LOW)
                        .build();
                    startForeground(notificationId, minimal);
                } catch (Throwable ignoredMinimal) {
                    // ignore
                }
                stopSelf();
            }
        }
    }

    private void playAssetWithFallback(
        String primaryUrlOrPath,
        String fallbackAssetPath,
        int usage,
        boolean allowAutoDuaOnComplete
    ) {
        playAssetWithFallback(primaryUrlOrPath, null, fallbackAssetPath, usage, allowAutoDuaOnComplete);
    }

    private void playAssetWithFallback(
        String primaryUrlOrPath,
        String[] remoteUrls,
        String fallbackAssetPath,
        int usage,
        boolean allowAutoDuaOnComplete
    ) {
        releaseMediaPlayer();

        String normalizedPrimary = normalizePublicAssetPath(primaryUrlOrPath);
        String normalizedFallback = normalizePublicAssetPath(fallbackAssetPath);
        if (normalizedFallback == null || normalizedFallback.isEmpty()) {
            normalizedFallback = "public/audio/adhan-makkah.mp3";
        }

        // 1. Check native downloaded/cached Sheikh audio file in internal storage
        File cachedFile = WidgetBridgePlugin.getCachedAudioFile(this, primaryUrlOrPath);
        if (cachedFile != null && cachedFile.exists() && cachedFile.length() > 8192L) {
            if (tryStartLocalFile(cachedFile.getAbsolutePath(), usage, allowAutoDuaOnComplete, null)) {
                return;
            }
        }

        // 2. Check bundled APK asset inside assets/public/audio/
        if (tryStartLocalAsset(normalizedPrimary, usage, allowAutoDuaOnComplete, null)) {
            return;
        }

        // 3. Stream from verified remote Sheikh URLs if unbundled & not yet cached
        if (remoteUrls != null && remoteUrls.length > 0) {
            if (tryStartRemoteUrlChain(remoteUrls, 0, normalizedFallback, usage, allowAutoDuaOnComplete)) {
                return;
            }
        }

        // 4. Fall back to guaranteed bundled offline MP3
        if (!tryStartLocalAsset(normalizedFallback, usage, allowAutoDuaOnComplete, null)) {
            stopSelfCleanly(false);
        }
    }

    private void playPlaylistWithFallback(
        String[] assetPaths,
        int index,
        String fallbackAssetPath,
        int usage
    ) {
        releaseMediaPlayer();
        if (assetPaths == null || index >= assetPaths.length) {
            stopSelfCleanly(false);
            return;
        }

        String normalized = normalizePublicAssetPath(assetPaths[index]);
        Runnable onCompleteNext = (index + 1 < assetPaths.length)
            ? () -> playPlaylistWithFallback(assetPaths, index + 1, fallbackAssetPath, usage)
            : null;

        if (tryStartLocalAsset(normalized, usage, false, onCompleteNext)) {
            return;
        }

        if (index == 0) {
            String normalizedFallback = normalizePublicAssetPath(fallbackAssetPath);
            if (normalizedFallback == null || normalizedFallback.isEmpty()) {
                normalizedFallback = "public/audio/qiyam/qatami/032016.mp3";
            }
            if (!tryStartLocalAsset(normalizedFallback, usage, false, null)) {
                stopSelfCleanly(false);
            }
        } else {
            stopSelfCleanly(false);
        }
    }

    private void attachCompletionBehavior(
        MediaPlayer player,
        int expectedToken,
        boolean allowAutoDuaOnComplete,
        Runnable onCustomComplete
    ) {
        player.setOnCompletionListener(mp -> {
            if (expectedToken != activePlaybackToken) {
                return;
            }
            if (onCustomComplete != null) {
                onCustomComplete.run();
            } else if (
                allowAutoDuaOnComplete
                    && "adhan".equals(currentMode)
                    && autoDuaAfterAdhan
            ) {
                autoDuaAfterAdhan = false;
                final String rawDuaPath = pendingDuaAssetPath;
                final String[] rawDuaRemotes = pendingDuaRemoteUrls;
                pendingDuaAssetPath = "";
                pendingDuaRemoteUrls = null;
                mainHandler.postDelayed(() -> {
                    if (expectedToken != activePlaybackToken) {
                        return;
                    }
                    startDuaAfterAdhanPlayback(rawDuaPath, rawDuaRemotes);
                }, 350L);
            } else {
                stopSelfCleanly(false);
            }
        });
    }

    private boolean tryStartLocalFile(
        String filePath,
        int usage,
        boolean allowAutoDuaOnComplete,
        Runnable onCustomComplete
    ) {
        if (filePath == null || filePath.isEmpty()) return false;
        final int expectedToken = activePlaybackToken;
        try {
            MediaPlayer player = new MediaPlayer();
            player.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(usage)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            );
            float effVol = getEffectivePlaybackVolume();
            player.setVolume(effVol, effVol);
            player.setDataSource(filePath);
            attachCompletionBehavior(player, expectedToken, allowAutoDuaOnComplete, onCustomComplete);
            player.setOnErrorListener((mp, what, extra) -> {
                if (expectedToken == activePlaybackToken) {
                    stopSelfCleanly(false);
                }
                return true;
            });
            player.prepare();
            applyPendingStartSeekIfNeeded(player);
            adjustTimeoutsForPreparedPlayer(player, onCustomComplete != null);
            requestShortAudioFocus();
            player.start();
            mediaPlayer = player;
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean tryStartRemoteUrlChain(
        String[] remoteUrls,
        int index,
        String normalizedFallback,
        int usage,
        boolean allowAutoDuaOnComplete
    ) {
        if (remoteUrls == null || index >= remoteUrls.length) {
            return false;
        }
        final int expectedToken = activePlaybackToken;
        for (int i = index; i < remoteUrls.length; i++) {
            final int currentIdx = i;
            String rawUrl = remoteUrls[currentIdx];
            if (rawUrl == null) continue;
            String cleanUrl = rawUrl.trim();
            if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) continue;

            MediaPlayer player = null;
            try {
                releaseMediaPlayer();
                player = new MediaPlayer();
                player.setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setUsage(usage)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                );
                float effVol = getEffectivePlaybackVolume();
                player.setVolume(effVol, effVol);
                player.setDataSource(cleanUrl);
                attachCompletionBehavior(player, expectedToken, allowAutoDuaOnComplete, null);

                final boolean[] preparedOrAdvanced = new boolean[] { false };
                final Runnable advanceToNext = () -> {
                    if (preparedOrAdvanced[0] || expectedToken != activePlaybackToken) {
                        return;
                    }
                    preparedOrAdvanced[0] = true;
                    if (
                        !tryStartRemoteUrlChain(
                            remoteUrls,
                            currentIdx + 1,
                            normalizedFallback,
                            usage,
                            allowAutoDuaOnComplete
                        )
                    ) {
                        if (!tryStartLocalAsset(normalizedFallback, usage, allowAutoDuaOnComplete, null)) {
                            stopSelfCleanly(false);
                        }
                    }
                };

                final Runnable timeoutGuard = () -> advanceToNext.run();
                mainHandler.postDelayed(timeoutGuard, 15000L);

                player.setOnPreparedListener(mp -> {
                    mainHandler.removeCallbacks(timeoutGuard);
                    if (expectedToken != activePlaybackToken || preparedOrAdvanced[0]) {
                        try {
                            mp.release();
                        } catch (Exception ignored) {
                            // ignore
                        }
                        return;
                    }
                    preparedOrAdvanced[0] = true;
                    applyPendingStartSeekIfNeeded(mp);
                    adjustTimeoutsForPreparedPlayer(mp, false);
                    requestShortAudioFocus();
                    mp.start();
                });

                player.setOnErrorListener((mp, what, extra) -> {
                    mainHandler.removeCallbacks(timeoutGuard);
                    if (!preparedOrAdvanced[0]) {
                        mainHandler.post(advanceToNext);
                    } else if (expectedToken == activePlaybackToken) {
                        stopSelfCleanly(false);
                    }
                    return true;
                });

                mediaPlayer = player;
                player.prepareAsync();
                return true;
            } catch (Exception ignored) {
                if (player != null && player != mediaPlayer) {
                    try {
                        player.release();
                    } catch (Exception ignoredRelease) {
                        // ignore
                    }
                }
                mediaPlayer = null;
            }
        }
        return false;
    }

    private boolean tryStartLocalAsset(
        String assetRelativePath,
        int usage,
        boolean allowAutoDuaOnComplete,
        Runnable onCustomComplete
    ) {
        if (assetRelativePath == null || assetRelativePath.isEmpty()) return false;
        final int expectedToken = activePlaybackToken;
        AssetFileDescriptor afd = null;
        try {
            afd = getAssets().openFd(assetRelativePath);
            MediaPlayer player = new MediaPlayer();
            player.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(usage)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build()
            );
            float effVol = getEffectivePlaybackVolume();
            player.setVolume(effVol, effVol);
            player.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            afd = null;

            attachCompletionBehavior(player, expectedToken, allowAutoDuaOnComplete, onCustomComplete);

            player.setOnErrorListener((mp, what, extra) -> {
                if (expectedToken == activePlaybackToken) {
                    stopSelfCleanly(false);
                }
                return true;
            });

            player.prepare();
            applyPendingStartSeekIfNeeded(player);
            adjustTimeoutsForPreparedPlayer(player, onCustomComplete != null);
            requestShortAudioFocus();
            player.start();
            mediaPlayer = player;
            return true;
        } catch (Exception e) {
            if (afd != null) {
                try {
                    afd.close();
                } catch (Exception ignored) {
                    // ignore
                }
            }
            return false;
        }
    }

    private void startDuaAfterAdhanPlayback(String rawDuaPath, String[] duaRemoteUrls) {
        currentMode = "dua";
        adhanModeActive = true;
        activeAdhanStage = "dua";
        adhanPlaying = true;
        adhanCompleted = false;
        adhanPositionMs = 0;
        adhanDurationMs = 0;
        acquireTimedWakeLock(4 * 60 * 1000L);
        scheduleSafetyStop(4 * 60 * 1000L, false);
        startAdhanProgressTicker(activePlaybackToken);

        try {
            if (PrayerNotificationHelper.hasNotificationPermission(this)) {
                Notification duaNotification = PrayerNotificationHelper.buildDuaAfterAdhanNotification(
                    this,
                    currentPrayerKey,
                    currentPrayerNameAr,
                    currentCityNameAr,
                    currentMosqueTheme
                );
                NotificationManagerCompat.from(this).notify(
                    PrayerNotificationHelper.ADHAN_ALERT_NOTIFICATION_ID,
                    duaNotification
                );
            }
        } catch (Exception ignored) {
            // ignore
        }

        String normalizedDua = normalizePublicAssetPath(rawDuaPath);
        if (normalizedDua == null || normalizedDua.isEmpty()) {
            normalizedDua = "public/audio/dua-shaarawy.mp3";
        }
        String fallbackDua = "public/audio/dua-shaarawy.mp3".equals(normalizedDua)
            ? "public/audio/dua-after-adhan.mp3"
            : "public/audio/dua-shaarawy.mp3";

        playAssetWithFallback(normalizedDua, duaRemoteUrls, fallbackDua, AudioAttributes.USAGE_ALARM, false);
    }

    private String normalizePublicAssetPath(String rawPath) {
        if (rawPath == null || rawPath.trim().isEmpty()) return null;
        String clean = rawPath.trim();
        if (clean.startsWith("http://") || clean.startsWith("https://")) {
            return null;
        }
        if (clean.startsWith("/")) {
            clean = clean.substring(1);
        }
        if (clean.startsWith("public/")) {
            return clean;
        }
        return "public/" + clean;
    }

    private void requestShortAudioFocus() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                boolean isAlarmMode =
                    "adhan".equals(currentMode)
                        || "dua".equals(currentMode)
                        || "iqama".equals(currentMode)
                        || "pre_adhan".equals(currentMode)
                        || "last_third".equals(currentMode);
                am.requestAudioFocus(
                    null,
                    isAlarmMode ? AudioManager.STREAM_ALARM : AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT
                );
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void acquireTimedWakeLock(long timeoutMs) {
        try {
            releaseWakeLock();
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "mihrab:audio_playback");
                wakeLock.acquire(timeoutMs);
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private void applyPendingStartSeekIfNeeded(MediaPlayer player) {
        if (player == null) return;
        try {
            int dur = player.getDuration();
            if ("asma_allah".equals(currentMode) && dur > 0) {
                asmaDurationMs = dur;
            }
            if (pendingStartSeekMs > 0 && dur > 0) {
                int safeTarget = Math.max(0, Math.min(Math.max(0, dur - 300), pendingStartSeekMs));
                player.seekTo(safeTarget);
                if ("asma_allah".equals(currentMode)) {
                    asmaPositionMs = safeTarget;
                }
            }
        } catch (Exception ignored) {
            // ignore seek failures on streams without duration
        }
        pendingStartSeekMs = 0;
    }

    private void adjustTimeoutsForPreparedPlayer(MediaPlayer player, boolean isPlaylist) {
        if (player == null) return;
        try {
            int durationMs = player.getDuration();
            if (durationMs > 0) {
                long minWindowMs = isPlaylist ? 110_000L : 45_000L;
                long safeStopMs = Math.min(12L * 60_000L, Math.max(minWindowMs, durationMs + 20_000L));
                acquireTimedWakeLock(safeStopMs + 15_000L);
                scheduleSafetyStop(safeStopMs, false);
            }
        } catch (Exception ignored) {
            // Keep existing mode timeouts if duration is unavailable
        }
    }

    private void scheduleSafetyStop(long delayMs, boolean removeNotification) {
        if (stopSafetyRunnable != null) {
            mainHandler.removeCallbacks(stopSafetyRunnable);
        }
        stopSafetyRunnable = () -> stopSelfCleanly(removeNotification);
        mainHandler.postDelayed(stopSafetyRunnable, delayMs);
    }

    private void releaseMediaPlayer() {
        if (mediaPlayer != null) {
            try {
                if (mediaPlayer.isPlaying()) {
                    mediaPlayer.stop();
                }
            } catch (Exception ignored) {
                // ignore
            }
            try {
                mediaPlayer.release();
            } catch (Exception ignored) {
                // ignore
            }
            mediaPlayer = null;
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
                // ignore
            }
        }
        wakeLock = null;
    }

    private void stopSelfCleanly(boolean removeNotification) {
        boolean wasAdhanOrDua = "adhan".equals(currentMode) || "dua".equals(currentMode);
        boolean naturalAdhanFinish = !removeNotification && wasAdhanOrDua;
        activePlaybackToken++;
        mainHandler.removeCallbacksAndMessages(null);
        stopSafetyRunnable = null;
        asmaProgressRunnable = null;
        adhanProgressRunnable = null;
        resetAsmaState();
        resetAdhanState(naturalAdhanFinish);
        resetAuxPlaybackState();
        currentMode = "";
        releaseMediaPlayer();
        releaseWakeLock();
        try {
            ServiceCompat.stopForeground(
                this,
                removeNotification
                    ? ServiceCompat.STOP_FOREGROUND_REMOVE
                    : ServiceCompat.STOP_FOREGROUND_DETACH
            );
        } catch (Exception ignored) {
            // ignore
        }
        if (wasAdhanOrDua) {
            BackgroundReminderScheduler.markAdhanSessionCompleted(this, 0L);
            boolean shouldDeliverDeferred = naturalAdhanFinish
                ? BackgroundReminderScheduler.isSalawatDueOrDeferred(this)
                : BackgroundReminderScheduler.isSalawatDeferredPending(this);
            if (!MainActivity.isAppInForeground && shouldDeliverDeferred) {
                BackgroundReminderScheduler.setSalawatDeferredPending(this, true);
                BackgroundReminderScheduler.scheduleDeferredSalawatAfterAdhan(this, 3_500L);
            }
        }
        stopSelf();
    }

    @Override
    public void onDestroy() {
        activePlaybackToken++;
        mainHandler.removeCallbacksAndMessages(null);
        stopSafetyRunnable = null;
        asmaProgressRunnable = null;
        adhanProgressRunnable = null;
        resetAsmaState();
        resetAdhanState(false);
        resetAuxPlaybackState();
        currentMode = "";
        releaseMediaPlayer();
        releaseWakeLock();
        super.onDestroy();
    }
}
