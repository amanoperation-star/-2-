package com.almawaqeet.mihrab;

import android.Manifest;
import android.app.NotificationManager;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.Settings;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(
    name = "WidgetBridge",
    permissions = {
        @Permission(
            strings = { Manifest.permission.POST_NOTIFICATIONS },
            alias = "notifications"
        )
    }
)
public class WidgetBridgePlugin extends Plugin {
    private static final ExecutorService AUDIO_CACHE_EXECUTOR = Executors.newSingleThreadExecutor();
    private static volatile String pendingShortcutRoute = null;
    private static volatile String pendingAdhanPrayerKey = null;
    private static volatile String pendingAdhanPrayerName = null;
    private static volatile String pendingPeriodicReminderId = null;
    private static volatile String pendingAsmaVoiceId = null;

    public static File getCachedAudioFile(Context context, String rawAssetPath) {
        if (context == null || rawAssetPath == null) return null;
        String clean = rawAssetPath.trim();
        if (clean.isEmpty() || clean.startsWith("http://") || clean.startsWith("https://")) {
            return null;
        }
        while (clean.startsWith("/")) {
            clean = clean.substring(1);
        }
        if (clean.startsWith("public/")) {
            clean = clean.substring("public/".length());
        }
        if (clean.isEmpty()) return null;
        String safeName = clean.replaceAll("[^a-zA-Z0-9._-]", "_");
        File cacheDir = new File(context.getFilesDir(), "mihrab_audio_cache");
        return new File(cacheDir, safeName);
    }

    public static void setPendingShortcutRoute(String route) {
        if (route != null && !route.trim().isEmpty()) {
            pendingShortcutRoute = route.trim();
        }
    }

    public static void setPendingAdhanOpen(String prayerKey, String prayerNameAr) {
        if (prayerKey != null && !prayerKey.trim().isEmpty()) {
            pendingAdhanPrayerKey = prayerKey.trim();
            pendingAdhanPrayerName = prayerNameAr != null ? prayerNameAr.trim() : null;
        }
    }

    public static void setPendingPeriodicReminderId(String reminderId) {
        if (reminderId != null && !reminderId.trim().isEmpty()) {
            pendingPeriodicReminderId = reminderId.trim();
        }
    }

    public static void setPendingAsmaVoiceId(String voiceId) {
        if (voiceId != null && !voiceId.trim().isEmpty()) {
            pendingAsmaVoiceId = voiceId.trim();
        }
    }

    @PluginMethod
    public void syncWidgetData(PluginCall call) {
        String payload = call.getString("payload");
        if (payload == null || payload.isEmpty()) {
            call.reject("Missing widget payload");
            return;
        }
        Context context = getContext();
        PrayerWidgetHelper.savePayload(context, payload);
        PrayerWidgetHelper.updateAllWidgets(context);
        PrayerNotificationHelper.refreshOngoingNotification(context);
        BackgroundReminderScheduler.scheduleAll(context);

        JSObject res = new JSObject();
        res.put("synced", true);
        res.put("activeCount", PrayerWidgetHelper.getActiveWidgetCount(context));
        res.put(
            "notificationsGranted",
            PrayerNotificationHelper.hasNotificationPermission(context)
        );
        call.resolve(res);
    }

    @PluginMethod
    public void getNotificationPermissionStatus(PluginCall call) {
        Context context = getContext();
        boolean granted = PrayerNotificationHelper.hasNotificationPermission(context);
        JSObject res = new JSObject();
        res.put("granted", granted);
        res.put("requiresPrompt", Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && !granted);
        call.resolve(res);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        Context context = getContext();
        if (
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU
                || getPermissionState("notifications") == PermissionState.GRANTED
        ) {
            PrayerNotificationHelper.refreshOngoingNotification(context);
            BackgroundReminderScheduler.scheduleAll(context);
            JSObject res = new JSObject();
            res.put("granted", PrayerNotificationHelper.hasNotificationPermission(context));
            call.resolve(res);
            return;
        }
        requestPermissionForAlias("notifications", call, "notificationsPermissionCallback");
    }

    @PermissionCallback
    private void notificationsPermissionCallback(PluginCall call) {
        Context context = getContext();
        boolean granted = PrayerNotificationHelper.hasNotificationPermission(context);
        if (granted) {
            PrayerNotificationHelper.refreshOngoingNotification(context);
            BackgroundReminderScheduler.scheduleAll(context);
        }
        JSObject res = new JSObject();
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void getBackgroundReliabilityStatus(PluginCall call) {
        Context context = getContext();
        boolean notificationsGranted = PrayerNotificationHelper.hasNotificationPermission(context);
        boolean exactAlarmsGranted = BackgroundReminderScheduler.canScheduleExactAlarms(context);
        boolean fullScreenIntentGranted = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            fullScreenIntentGranted = nm == null || nm.canUseFullScreenIntent();
        }
        boolean batteryIgnored = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            batteryIgnored = pm == null || pm.isIgnoringBatteryOptimizations(context.getPackageName());
        }
        boolean overlayGranted = canDrawOverlays(context);

        JSObject res = new JSObject();
        res.put("notificationsGranted", notificationsGranted);
        res.put("exactAlarmsGranted", exactAlarmsGranted);
        res.put("fullScreenIntentGranted", fullScreenIntentGranted);
        res.put("batteryOptimizationIgnored", batteryIgnored);
        res.put("overlayGranted", overlayGranted);
        res.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(res);
    }

    public static boolean canDrawOverlays(Context context) {
        if (context == null) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        return Settings.canDrawOverlays(context);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        Context context = getContext();
        boolean granted = BackgroundReminderScheduler.canScheduleExactAlarms(context);
        boolean opened = false;
        if (!granted && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            try {
                Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(Uri.parse("package:" + context.getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                opened = true;
            } catch (Exception ignored) {
                opened = false;
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void requestFullScreenIntentPermission(PluginCall call) {
        Context context = getContext();
        boolean granted = true;
        boolean opened = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            NotificationManager nm =
                (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            granted = nm == null || nm.canUseFullScreenIntent();
            if (!granted) {
                try {
                    Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                    intent.setData(Uri.parse("package:" + context.getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(intent);
                    opened = true;
                } catch (Exception ignored) {
                    opened = false;
                }
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void requestIgnoreBatteryOptimizations(PluginCall call) {
        Context context = getContext();
        boolean ignored = true;
        boolean opened = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            ignored = pm == null || pm.isIgnoringBatteryOptimizations(context.getPackageName());
            if (!ignored) {
                try {
                    Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                    intent.setData(Uri.parse("package:" + context.getPackageName()));
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(intent);
                    opened = true;
                } catch (Exception e) {
                    try {
                        Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                        fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        context.startActivity(fallback);
                        opened = true;
                    } catch (Exception ignoredEx) {
                        opened = false;
                    }
                }
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        res.put("ignored", ignored);
        call.resolve(res);
    }

    @PluginMethod
    public void requestOverlayPermission(PluginCall call) {
        Context context = getContext();
        boolean granted = canDrawOverlays(context);
        boolean opened = false;
        if (!granted && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                Intent intent = new Intent(
                    Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                    Uri.parse("package:" + context.getPackageName())
                );
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(intent);
                opened = true;
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    context.startActivity(fallback);
                    opened = true;
                } catch (Exception ignoredEx) {
                    opened = false;
                }
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void openAppDetailsSettings(PluginCall call) {
        Context context = getContext();
        boolean opened = false;
        try {
            Intent intent = new Intent(
                Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                Uri.parse("package:" + context.getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            opened = true;
        } catch (Exception ignored) {
            try {
                Intent fallback = new Intent(Settings.ACTION_MANAGE_APPLICATIONS_SETTINGS);
                fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                context.startActivity(fallback);
                opened = true;
            } catch (Exception ignoredEx) {
                opened = false;
            }
        }
        JSObject res = new JSObject();
        res.put("opened", opened);
        call.resolve(res);
    }

    @PluginMethod
    public void testBackgroundAlarmNow(PluginCall call) {
        boolean triggered = false;
        try {
            Context context = getActivity() != null ? getActivity() : getContext();
            String type = call.getString("type", "salawat");
            BackgroundAlarmReceiver.triggerTestFromUi(context, type);
            triggered = true;
        } catch (Throwable ignored) {
            triggered = false;
        }
        JSObject res = new JSObject();
        res.put("triggered", triggered);
        call.resolve(res);
    }

    @PluginMethod
    public void showTestPrayerNotification(PluginCall call) {
        Context context = getContext();
        String mosqueTheme = call.getString("mosqueTheme", "auto");
        PrayerNotificationHelper.showTestNotificationNow(context, mosqueTheme);

        JSObject res = new JSObject();
        res.put("shown", PrayerNotificationHelper.hasNotificationPermission(context));
        res.put("granted", PrayerNotificationHelper.hasNotificationPermission(context));
        call.resolve(res);
    }

    @PluginMethod
    public void showSalawatNotificationNow(PluginCall call) {
        Context context = getContext();
        String sheikhNameAr = call.getString("sheikhNameAr", "");
        String formulaAr = call.getString("formulaAr", "");
        PrayerNotificationHelper.showSalawatNotification(context, sheikhNameAr, formulaAr);

        boolean granted = PrayerNotificationHelper.hasNotificationPermission(context);
        JSObject res = new JSObject();
        res.put("shown", granted);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void cancelSalawatNotificationNow(PluginCall call) {
        Context context = getContext();
        try {
            PrayerNotificationHelper.cancelSalawatNotification(context);
            if (MihrabAudioService.isSalawatPlaying()) {
                Intent stopIntent = new Intent(context, MihrabAudioService.class);
                stopIntent.setAction(MihrabAudioService.ACTION_STOP);
                context.startService(stopIntent);
            }
        } catch (Throwable ignored) {
            // ignore
        }
        JSObject res = new JSObject();
        res.put("cancelled", true);
        call.resolve(res);
    }

    @PluginMethod
    public void showPreAdhanNotificationNow(PluginCall call) {
        Context context = getContext();
        String prayerNameAr = call.getString("prayerNameAr", "الصلاة");
        int reminderMinutes = call.getInt("reminderMinutes", 10);
        String cityNameAr = call.getString("cityNameAr", "مواقيت الصلاة");
        String sheikhNameAr = call.getString("sheikhNameAr", "");
        PrayerNotificationHelper.showPreAdhanNotification(
            context,
            prayerNameAr,
            reminderMinutes,
            cityNameAr,
            sheikhNameAr
        );

        boolean granted = PrayerNotificationHelper.hasNotificationPermission(context);
        JSObject res = new JSObject();
        res.put("shown", granted);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void showGeneralPrayerNotificationNow(PluginCall call) {
        Context context = getContext();
        String title = call.getString("title", "تنبيه مواقيت الصلاة");
        String body = call.getString("body", "");
        String prayerKey = call.getString("prayerKey", "dhuhr");
        String mosqueTheme = call.getString("mosqueTheme", "auto");
        PrayerNotificationHelper.showGeneralPrayerNotification(
            context,
            title,
            body,
            prayerKey,
            mosqueTheme
        );

        boolean granted = PrayerNotificationHelper.hasNotificationPermission(context);
        JSObject res = new JSObject();
        res.put("shown", granted);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void showLastThirdNotificationNow(PluginCall call) {
        Context context = getContext();
        String verseText = call.getString("verseText", "");
        String surah = call.getString("surah", "");
        String reciterNameAr = call.getString("reciterNameAr", "");
        String fajrTime12 = call.getString("fajrTime12", "");
        PrayerNotificationHelper.showLastThirdNotification(
            context,
            verseText,
            surah,
            reciterNameAr,
            fajrTime12
        );

        boolean granted = PrayerNotificationHelper.hasNotificationPermission(context);
        JSObject res = new JSObject();
        res.put("shown", granted);
        res.put("granted", granted);
        call.resolve(res);
    }

    @PluginMethod
    public void requestPinWidget(PluginCall call) {
        String size = call.getString("size", "medium");
        Context context = getContext();

        JSObject res = new JSObject();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            res.put("supported", false);
            res.put("requested", false);
            call.resolve(res);
            return;
        }

        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null || !manager.isRequestPinAppWidgetSupported()) {
            res.put("supported", false);
            res.put("requested", false);
            call.resolve(res);
            return;
        }

        Class<?> providerClass = PrayerWidgetMediumProvider.class;
        if ("small".equals(size) || "lock_pill".equals(size)) {
            providerClass = PrayerWidgetSmallProvider.class;
        } else if ("large".equals(size)) {
            providerClass = PrayerWidgetLargeProvider.class;
        } else if ("arch".equals(size) || "spiritual_card".equals(size)) {
            providerClass = PrayerWidgetArchProvider.class;
        }

        ComponentName provider = new ComponentName(context, providerClass);
        boolean requested = manager.requestPinAppWidget(provider, null, null);
        res.put("supported", true);
        res.put("requested", requested);
        call.resolve(res);
    }

    @PluginMethod
    public void getNativeInteractiveState(PluginCall call) {
        Context context = getContext();
        android.content.SharedPreferences prefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        JSObject res = new JSObject();
        res.put("tasbihDateKey", prefs.getString(PrayerWidgetHelper.KEY_TASBIH_DATE, ""));
        res.put("tasbihCount", Math.max(0, prefs.getInt(PrayerWidgetHelper.KEY_TASBIH_COUNT, 0)));
        res.put("tasbihUpdatedAtMs", prefs.getLong(PrayerWidgetHelper.KEY_TASBIH_UPDATED_MS, 0L));
        res.put(
            "quietOverrideSet",
            prefs.getBoolean(PrayerWidgetHelper.KEY_QUIET_OVERRIDE_SET, false)
        );
        res.put(
            "quietOverrideActive",
            prefs.getBoolean(PrayerWidgetHelper.KEY_QUIET_OVERRIDE_ACTIVE, false)
        );
        res.put("quietUpdatedAtMs", prefs.getLong(PrayerWidgetHelper.KEY_QUIET_UPDATED_MS, 0L));
        res.put("salawatLastFiredMs", BackgroundReminderScheduler.getSalawatLastFiredMs(context));
        res.put("asmaLastFiredMs", BackgroundReminderScheduler.getAsmaLastFiredMs(context));
        call.resolve(res);
    }

    @PluginMethod
    public void recordSalawatFired(PluginCall call) {
        Context context = getContext();
        long nowMs = System.currentTimeMillis();
        long firedAtMs = call.getData() != null ? call.getData().optLong("firedAtMs", nowMs) : nowMs;
        if (firedAtMs <= 0L) {
            firedAtMs = nowMs;
        }
        BackgroundReminderScheduler.recordSalawatFired(context, firedAtMs);
        JSObject res = new JSObject();
        res.put("recorded", true);
        call.resolve(res);
    }

    @PluginMethod
    public void recordAsmaFired(PluginCall call) {
        Context context = getContext();
        long nowMs = System.currentTimeMillis();
        long firedAtMs = call.getData() != null ? call.getData().optLong("firedAtMs", nowMs) : nowMs;
        if (firedAtMs <= 0L) {
            firedAtMs = nowMs;
        }
        BackgroundReminderScheduler.recordAsmaFired(context, firedAtMs);
        JSObject res = new JSObject();
        res.put("recorded", true);
        call.resolve(res);
    }

    @PluginMethod
    public void getWidgetStatus(PluginCall call) {
        Context context = getContext();
        boolean pinSupported = false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            pinSupported = manager != null && manager.isRequestPinAppWidgetSupported();
        }

        JSObject res = new JSObject();
        res.put("isSupported", true);
        res.put("pinSupported", pinSupported);
        res.put("activeCount", PrayerWidgetHelper.getActiveWidgetCount(context));
        call.resolve(res);
    }

    @PluginMethod
    public void consumeLaunchShortcut(PluginCall call) {
        String route = pendingShortcutRoute;
        pendingShortcutRoute = null;

        JSObject res = new JSObject();
        res.put("route", route);
        call.resolve(res);
    }

    @PluginMethod
    public void consumeLaunchAction(PluginCall call) {
        JSObject res = new JSObject();
        res.put("route", pendingShortcutRoute);
        res.put("adhanPrayerKey", pendingAdhanPrayerKey);
        res.put("adhanPrayerName", pendingAdhanPrayerName);
        res.put("periodicReminderId", pendingPeriodicReminderId);
        res.put("asmaVoiceId", pendingAsmaVoiceId);
        pendingShortcutRoute = null;
        pendingAdhanPrayerKey = null;
        pendingAdhanPrayerName = null;
        pendingPeriodicReminderId = null;
        pendingAsmaVoiceId = null;
        call.resolve(res);
    }

    @PluginMethod
    public void cacheNativeAudio(PluginCall call) {
        final Context context = getContext().getApplicationContext();
        final String assetPath = call.getString("assetPath", "");
        final JSArray urlsArr = call.getArray("urls");
        final File targetFile = getCachedAudioFile(context, assetPath);
        if (targetFile == null || urlsArr == null || urlsArr.length() == 0) {
            JSObject res = new JSObject();
            res.put("cached", false);
            call.resolve(res);
            return;
        }
        if (targetFile.exists() && targetFile.length() > 8192L) {
            JSObject res = new JSObject();
            res.put("cached", true);
            res.put("alreadyExists", true);
            call.resolve(res);
            return;
        }
        final List<String> candidateUrls = new ArrayList<>();
        for (int i = 0; i < urlsArr.length(); i++) {
            String u = urlsArr.optString(i, "");
            if (u != null && (u.startsWith("http://") || u.startsWith("https://"))) {
                candidateUrls.add(u);
            }
        }
        if (candidateUrls.isEmpty()) {
            JSObject res = new JSObject();
            res.put("cached", false);
            call.resolve(res);
            return;
        }

        AUDIO_CACHE_EXECUTOR.execute(() -> {
            boolean success = false;
            File parentDir = targetFile.getParentFile();
            if (parentDir != null && !parentDir.exists()) {
                parentDir.mkdirs();
            }
            for (String urlStr : candidateUrls) {
                HttpURLConnection conn = null;
                File tmpFile = new File(parentDir, targetFile.getName() + ".tmp");
                try {
                    URL url = new URL(urlStr);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(20000);
                    conn.setInstanceFollowRedirects(true);
                    conn.setRequestProperty("User-Agent", "AlMawaqeet-Android/1.0");
                    int code = conn.getResponseCode();
                    if (code < 200 || code >= 300) {
                        continue;
                    }
                    String contentType = conn.getContentType();
                    if (
                        contentType != null
                            && (contentType.toLowerCase().contains("text/html")
                                || contentType.toLowerCase().contains("application/xhtml"))
                    ) {
                        continue;
                    }
                    try (
                        InputStream in = new BufferedInputStream(conn.getInputStream());
                        FileOutputStream out = new FileOutputStream(tmpFile)
                    ) {
                        byte[] buf = new byte[8192];
                        int read;
                        long total = 0L;
                        boolean looksLikeHtml = false;
                        while ((read = in.read(buf)) != -1) {
                            if (total == 0L && read > 0) {
                                String head = new String(buf, 0, Math.min(read, 64)).trim().toLowerCase();
                                if (head.startsWith("<!doctype") || head.startsWith("<html")) {
                                    looksLikeHtml = true;
                                    break;
                                }
                            }
                            out.write(buf, 0, read);
                            total += read;
                        }
                        out.flush();
                        if (!looksLikeHtml && total > 8192L) {
                            if (targetFile.exists()) {
                                targetFile.delete();
                            }
                            if (tmpFile.renameTo(targetFile)) {
                                success = true;
                                break;
                            }
                        }
                    }
                } catch (Exception ignored) {
                    // try next candidate URL
                } finally {
                    if (!success && tmpFile.exists()) {
                        tmpFile.delete();
                    }
                    if (conn != null) {
                        conn.disconnect();
                    }
                }
            }
            JSObject res = new JSObject();
            res.put("cached", success);
            call.resolve(res);
        });
    }

    @PluginMethod
    public void removeNativeAudio(PluginCall call) {
        Context context = getContext().getApplicationContext();
        String assetPath = call.getString("assetPath", "");
        File targetFile = getCachedAudioFile(context, assetPath);
        boolean removed = targetFile != null && targetFile.exists() && targetFile.delete();
        JSObject res = new JSObject();
        res.put("removed", removed);
        call.resolve(res);
    }

    @PluginMethod
    public void getNativeAdhanPlaybackState(PluginCall call) {
        JSObject res = new JSObject();
        res.put("active", MihrabAudioService.isAdhanServiceActive());
        res.put("salawatActive", MihrabAudioService.isSalawatPlaying());
        res.put(
            "auxAudioBusy",
            MihrabAudioService.isPrayerAlertAudioActive()
                || MihrabAudioService.isAsmaServiceActive()
                || MihrabAudioService.isLastThirdPlaying()
        );
        res.put("stage", MihrabAudioService.getAdhanStage());
        res.put("prayerKey", MihrabAudioService.getAdhanPrayerKey());
        res.put("prayerNameAr", MihrabAudioService.getAdhanPrayerNameAr());
        res.put("reciterNameAr", MihrabAudioService.getAdhanReciterNameAr());
        res.put("isPlaying", MihrabAudioService.isAdhanPlaying());
        res.put("isMuted", MihrabAudioService.isAdhanMuted());
        res.put("completed", MihrabAudioService.isAdhanCompleted());
        res.put("positionMs", Math.max(0, MihrabAudioService.getAdhanPositionMs()));
        res.put("durationMs", Math.max(0, MihrabAudioService.getAdhanDurationMs()));
        res.put("sessionId", MihrabAudioService.getAdhanSessionId());
        call.resolve(res);
    }

    @PluginMethod
    public void controlNativeAdhan(PluginCall call) {
        Context context = getContext();
        String action = call.getString("action", "");
        String stage = call.getString("stage", "adhan");
        boolean ok = false;
        boolean resultMuted = MihrabAudioService.isAdhanMuted();

        try {
            if ("stop".equals(action)) {
                if (MihrabAudioService.isAdhanServiceActive()) {
                    Intent stopIntent = new Intent(context, MihrabAudioService.class);
                    stopIntent.setAction(MihrabAudioService.ACTION_STOP);
                    context.startService(stopIntent);
                }
                BackgroundReminderScheduler.markAdhanSessionCompleted(context, 0L);
                PrayerNotificationHelper.cancelAdhanNotification(context);
                ok = true;
            } else if (MihrabAudioService.isAdhanServiceActive()) {
                Intent svcIntent = new Intent(context, MihrabAudioService.class);
                if ("toggle_mute".equals(action)) {
                    boolean targetMuted =
                        call.getData() != null && call.getData().has("muted")
                            ? Boolean.TRUE.equals(call.getBoolean("muted", !resultMuted))
                            : !resultMuted;
                    svcIntent.setAction(MihrabAudioService.ACTION_TOGGLE_MUTE_ADHAN);
                    svcIntent.putExtra("muted", targetMuted);
                    context.startService(svcIntent);
                    resultMuted = targetMuted;
                    ok = true;
                } else if ("skip_to_dua".equals(action)) {
                    svcIntent.setAction(MihrabAudioService.ACTION_SKIP_ADHAN_TO_DUA);
                    context.startService(svcIntent);
                    ok = true;
                } else if ("replay".equals(action)) {
                    svcIntent.setAction(MihrabAudioService.ACTION_REPLAY_ADHAN);
                    svcIntent.putExtra("stage", stage);
                    context.startService(svcIntent);
                    ok = true;
                }
            }
        } catch (Throwable ignored) {
            ok = false;
        }

        JSObject res = new JSObject();
        res.put("ok", ok);
        res.put("isMuted", resultMuted);
        call.resolve(res);
    }
}
