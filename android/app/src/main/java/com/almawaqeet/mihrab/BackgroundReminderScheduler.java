package com.almawaqeet.mihrab;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

public final class BackgroundReminderScheduler {
    public static final String STATE_PREFS = "mihrab_bg_alarm_state";
    public static final String KEY_LAST_ADHAN_TARGET_MS = "last_adhan_target_epoch_ms";
    public static final long SALAWAT_PRE_ADHAN_GUARD_MS = 5 * 60_000L;
    public static final long SALAWAT_POST_ADHAN_FALLBACK_MS = 6 * 60_000L;
    private static final String KEY_SALAWAT_NEXT_MS = "salawat_next_epoch_ms";
    private static final String KEY_SALAWAT_INTERVAL_MIN = "salawat_interval_mins";
    private static final String KEY_SALAWAT_CONFIG_SIG = "salawat_config_sig";
    private static final String KEY_SALAWAT_ANCHOR_MS = "salawat_anchor_epoch_ms";
    private static final String KEY_SALAWAT_LAST_FIRED_MS = "salawat_last_fired_epoch_ms";
    private static final String KEY_SALAWAT_DEFERRED_PENDING = "salawat_deferred_pending";
    private static final String KEY_LAST_COMPLETED_ADHAN_TARGET_MS = "last_completed_adhan_target_epoch_ms";
    private static final String KEY_PERIODIC_NEXT_MS = "periodic_next_epoch_ms";
    private static final String KEY_PERIODIC_INTERVAL_MIN = "periodic_interval_mins";
    private static final String KEY_PERIODIC_CONFIG_SIG = "periodic_config_sig";
    private static final String KEY_ASMA_NEXT_MS = "asma_next_epoch_ms";
    private static final String KEY_ASMA_CONFIG_SIG = "asma_config_sig";
    private static final String KEY_ASMA_ANCHOR_MS = "asma_anchor_epoch_ms";
    private static final String KEY_ASMA_LAST_FIRED_MS = "asma_last_fired_epoch_ms";

    private static final int REQ_EXACT_ADHAN = 6101;
    private static final int REQ_SALAWAT = 6102;
    private static final int REQ_PERIODIC = 6103;
    private static final int REQ_SHOW_CLOCK_APP = 6104;
    private static final int REQ_PRE_ADHAN = 6105;
    private static final int REQ_IQAMA = 6106;
    private static final int REQ_LAST_THIRD = 6107;
    private static final int REQ_ASMA_ALLAH = 6108;

    private BackgroundReminderScheduler() {}

    public static boolean canScheduleExactAlarms(Context context) {
        if (context == null) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    public static void scheduleAll(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;

        try {
            JSONObject root = new JSONObject(rawJson);
            scheduleNextPrayerAdhan(context, root);
            scheduleNextPreAdhan(context, root, 0L);
            scheduleNextIqama(context, root);
            scheduleNextLastThird(context, root);
            scheduleSalawatFromRoot(context, root, false);
            schedulePeriodicFromRoot(context, root, false);
            scheduleAsmaFromRoot(context, root, false);
        } catch (Exception ignored) {
            // ignore malformed JSON
        }
    }

    public static void scheduleNextPreAdhan(Context context) {
        scheduleNextPreAdhanAfter(context, 0L);
    }

    public static void scheduleNextPreAdhanAfter(Context context, long minAfterEpochMs) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleNextPreAdhan(context, new JSONObject(rawJson), minAfterEpochMs);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleNextIqama(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleNextIqama(context, new JSONObject(rawJson));
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleNextLastThird(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleNextLastThird(context, new JSONObject(rawJson));
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleNextSalawat(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleSalawatFromRoot(context, new JSONObject(rawJson), true);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleNextSalawatNoAdvance(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleSalawatFromRoot(context, new JSONObject(rawJson), false);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void recordSalawatFired(Context context, long firedAtMs) {
        if (context == null || firedAtMs <= 0L) return;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long existing = state.getLong(KEY_SALAWAT_LAST_FIRED_MS, 0L);
        long effectiveFired = Math.max(existing, firedAtMs);
        state.edit()
            .putLong(KEY_SALAWAT_LAST_FIRED_MS, effectiveFired)
            .putBoolean(KEY_SALAWAT_DEFERRED_PENDING, false)
            .remove(KEY_SALAWAT_NEXT_MS)
            .commit();

        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleSalawatFromRoot(context, new JSONObject(rawJson), false);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void setSalawatDeferredPending(Context context, boolean pending) {
        if (context == null) return;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        state.edit().putBoolean(KEY_SALAWAT_DEFERRED_PENDING, pending).apply();
    }

    public static boolean isSalawatDeferredPending(Context context) {
        if (context == null) return false;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        return state.getBoolean(KEY_SALAWAT_DEFERRED_PENDING, false);
    }

    public static void markAdhanSessionCompleted(Context context, long targetEpochMs) {
        if (context == null) return;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long resolvedTarget = targetEpochMs > 0L
            ? targetEpochMs
            : state.getLong(KEY_LAST_ADHAN_TARGET_MS, 0L);
        if (resolvedTarget > 0L) {
            state.edit().putLong(KEY_LAST_COMPLETED_ADHAN_TARGET_MS, resolvedTarget).commit();
        }
    }

    public static long[] findActiveAdhanConflictWindow(Context context, JSONObject root, long epochMs) {
        if (context == null || epochMs <= 0L) return null;
        JSONObject resolvedRoot = root;
        if (resolvedRoot == null) {
            SharedPreferences widgetPrefs = context.getSharedPreferences(
                PrayerWidgetHelper.PREFS_NAME,
                Context.MODE_PRIVATE
            );
            String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
            if (rawJson != null && !rawJson.isEmpty()) {
                try {
                    resolvedRoot = new JSONObject(rawJson);
                } catch (Exception ignored) {
                    resolvedRoot = null;
                }
            }
        }
        if (resolvedRoot == null) return null;

        JSONObject audioSettings = resolvedRoot.optJSONObject("audioSettings");
        boolean notificationsEnabled = audioSettings == null || audioSettings.optBoolean("notificationsEnabled", true);
        if (!notificationsEnabled) return null;

        JSONObject prayerAdhanEnabled = audioSettings != null
            ? audioSettings.optJSONObject("prayerAdhanEnabled")
            : null;

        String nowDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(epochMs));
        String tomorrowDateKey = resolvedRoot.optString("tomorrowDateKey", "");
        JSONArray todaySchedule = resolvedRoot.optJSONArray("todaySchedule");
        JSONArray tomorrowSchedule = resolvedRoot.optJSONArray("tomorrowSchedule");

        JSONArray activeSchedule = todaySchedule;
        JSONArray nextSchedule = tomorrowSchedule != null ? tomorrowSchedule : todaySchedule;
        if (!tomorrowDateKey.isEmpty() && tomorrowDateKey.equals(nowDateKey) && tomorrowSchedule != null) {
            activeSchedule = tomorrowSchedule;
            nextSchedule = tomorrowSchedule;
        } else if (activeSchedule == null) {
            activeSchedule = resolvedRoot.optJSONArray("dailyPrayers");
            nextSchedule = activeSchedule;
        }

        Calendar baseCal = Calendar.getInstance();
        baseCal.setTimeInMillis(epochMs);

        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long completedTargetMs = state.getLong(KEY_LAST_COMPLETED_ADHAN_TARGET_MS, 0L);

        int[] dayOffsets = new int[] { -1, 0, 1 };
        for (int dayOffset : dayOffsets) {
            JSONArray fallbackSched = dayOffset == 1 ? nextSchedule : activeSchedule;
            JSONArray sched = resolveScheduleForDayOffset(resolvedRoot, baseCal, dayOffset, fallbackSched);
            if (sched == null) continue;
            for (int i = 0; i < sched.length(); i++) {
                JSONObject item = sched.optJSONObject(i);
                if (item == null) continue;
                String key = item.optString("key", "");
                if (key.isEmpty() || "sunrise".equals(key)) continue;
                if (prayerAdhanEnabled != null && !prayerAdhanEnabled.optBoolean(key, true)) continue;
                long adhanEpoch = PrayerNotificationHelper.parseTimeTodayEpoch(
                    baseCal,
                    item.optString("time24", ""),
                    dayOffset
                );
                if (adhanEpoch <= 0L) continue;
                if (BackgroundAlarmReceiver.isQuietModeSuppressingPrayer(resolvedRoot, key, adhanEpoch)) {
                    continue;
                }
                if (completedTargetMs > 0L && Math.abs(completedTargetMs - adhanEpoch) < 60_000L) {
                    continue;
                }
                long guardStart = adhanEpoch - SALAWAT_PRE_ADHAN_GUARD_MS;
                long fallbackEnd = adhanEpoch + SALAWAT_POST_ADHAN_FALLBACK_MS;
                if (epochMs >= guardStart && epochMs < fallbackEnd) {
                    return new long[] { adhanEpoch, fallbackEnd };
                }
            }
        }
        return null;
    }

    public static boolean isSalawatDueOrDeferred(Context context) {
        if (context == null) return false;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        JSONObject root = null;
        if (rawJson != null && !rawJson.isEmpty()) {
            try {
                root = new JSONObject(rawJson);
            } catch (Exception ignored) {
                root = null;
            }
        }

        boolean enabled = true;
        boolean meetingMode = false;
        int intervalMins = 10;
        if (root != null) {
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg != null) {
                enabled = bg.optBoolean("salawatEnabled", true);
                intervalMins = Math.max(1, bg.optInt("salawatIntervalMinutes", 10));
            }
            JSONObject audio = root.optJSONObject("audioSettings");
            if (audio != null) {
                meetingMode = audio.optBoolean("meetingModeEnabled", false);
            }
        }

        long nowMs = System.currentTimeMillis();
        if (
            !enabled
                || meetingMode
                || BackgroundAlarmReceiver.isQuietModeSuppressingGeneral(root, nowMs)
                || !isNowWithinSalawatAllowedHours(context)
        ) {
            return false;
        }

        if (isSalawatDeferredPending(context)) {
            return true;
        }
        long baselineMs = getSalawatBaselineMs(context, root);
        return baselineMs > 0L && nowMs >= baselineMs + (intervalMins * 60_000L) - 15_000L;
    }

    public static void scheduleDeferredSalawatAfterAdhan(Context context, long delayMs) {
        long safeDelay = Math.max(1_500L, delayMs);
        scheduleSalawatRetryAt(context, System.currentTimeMillis() + safeDelay);
    }

    public static void scheduleSalawatRetryAt(Context context, long triggerAtMs) {
        if (context == null) return;
        long nowMs = System.currentTimeMillis();
        long safeTrigger = Math.max(nowMs + 1_500L, triggerAtMs);
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        state.edit().putLong(KEY_SALAWAT_NEXT_MS, safeTrigger).apply();

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_SALAWAT_ALARM);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_SALAWAT,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            scheduleAllowWhileIdleFallback(am, safeTrigger, pi, canScheduleExactAlarms(context));
        }
    }

    public static long getSalawatLastFiredMs(Context context) {
        if (context == null) return 0L;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        return Math.max(0L, state.getLong(KEY_SALAWAT_LAST_FIRED_MS, 0L));
    }

    public static long getSalawatBaselineMs(Context context, JSONObject root) {
        if (context == null) return 0L;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long anchorMs = state.getLong(KEY_SALAWAT_ANCHOR_MS, 0L);
        long lastFiredMs = state.getLong(KEY_SALAWAT_LAST_FIRED_MS, 0L);
        if (root != null) {
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg != null) {
                anchorMs = Math.max(anchorMs, bg.optLong("salawatAnchorMs", 0L));
                lastFiredMs = Math.max(lastFiredMs, bg.optLong("salawatLastFiredMs", 0L));
            }
        }
        return Math.max(anchorMs, lastFiredMs);
    }

    public static void scheduleNextPeriodicReminder(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            schedulePeriodicFromRoot(context, new JSONObject(rawJson), true);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleNextAsma(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleAsmaFromRoot(context, new JSONObject(rawJson), true);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleNextAsmaNoAdvance(Context context) {
        if (context == null) return;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleAsmaFromRoot(context, new JSONObject(rawJson), false);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static void scheduleAsmaRetryAt(Context context, long triggerAtMs) {
        if (context == null) return;
        long nowMs = System.currentTimeMillis();
        long safeTrigger = Math.max(nowMs + 1_500L, triggerAtMs);
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        state.edit().putLong(KEY_ASMA_NEXT_MS, safeTrigger).apply();

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_ASMA_ALLAH_ALARM);
        intent.putExtra("target_epoch_ms", safeTrigger);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_ASMA_ALLAH,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            scheduleAllowWhileIdleFallback(am, safeTrigger, pi, canScheduleExactAlarms(context));
        }
    }

    public static void recordAsmaFired(Context context, long firedAtMs) {
        if (context == null || firedAtMs <= 0L) return;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long existing = state.getLong(KEY_ASMA_LAST_FIRED_MS, 0L);
        long effectiveFired = Math.max(existing, firedAtMs);
        state.edit()
            .putLong(KEY_ASMA_LAST_FIRED_MS, effectiveFired)
            .remove(KEY_ASMA_NEXT_MS)
            .commit();

        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return;
        try {
            scheduleAsmaFromRoot(context, new JSONObject(rawJson), false);
        } catch (Exception ignored) {
            // ignore
        }
    }

    public static long getAsmaLastFiredMs(Context context) {
        if (context == null) return 0L;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        return Math.max(0L, state.getLong(KEY_ASMA_LAST_FIRED_MS, 0L));
    }

    public static long getAsmaBaselineMs(Context context, JSONObject root) {
        if (context == null) return 0L;
        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long anchorMs = state.getLong(KEY_ASMA_ANCHOR_MS, 0L);
        long lastFiredMs = state.getLong(KEY_ASMA_LAST_FIRED_MS, 0L);
        if (root != null) {
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg != null) {
                anchorMs = Math.max(anchorMs, bg.optLong("asmaAllahAnchorMs", 0L));
                lastFiredMs = Math.max(lastFiredMs, bg.optLong("asmaAllahLastFiredMs", 0L));
            }
        }
        return Math.max(anchorMs, lastFiredMs);
    }

    public static boolean isNowWithinAsmaAllowedHours(Context context) {
        if (context == null) return true;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return true;
        try {
            JSONObject root = new JSONObject(rawJson);
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg == null) return true;
            boolean respectQuiet = bg.optBoolean("asmaAllahRespectQuietHours", true);
            boolean quietEnabled = bg.optBoolean("periodicQuietHoursEnabled", true);
            if (!respectQuiet || !quietEnabled) return true;
            String quietStart = bg.optString("periodicQuietStart", "23:00");
            String quietEnd = bg.optString("periodicQuietEnd", "06:00");
            return !isTimestampWithinQuietHours(System.currentTimeMillis(), quietStart, quietEnd);
        } catch (Exception ignored) {
            return true;
        }
    }

    private static void scheduleNextPrayerAdhan(Context context, JSONObject root) {
        JSONObject audioSettings = root.optJSONObject("audioSettings");
        boolean notificationsEnabled = audioSettings == null || audioSettings.optBoolean("notificationsEnabled", true);
        if (!notificationsEnabled) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_EXACT_ADHAN_ALARM, REQ_EXACT_ADHAN);
            return;
        }

        long nowMs = System.currentTimeMillis();
        String cityNameAr = root.optString("cityNameAr", "القاهرة");
        JSONObject notifSettings = root.optJSONObject("notificationSettings");
        String mosqueTheme = notifSettings != null ? notifSettings.optString("mosqueTheme", "auto") : "auto";

        String nowDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(nowMs));
        String tomorrowDateKey = root.optString("tomorrowDateKey", "");
        JSONArray todaySchedule = root.optJSONArray("todaySchedule");
        JSONArray tomorrowSchedule = root.optJSONArray("tomorrowSchedule");

        JSONArray activeSchedule = todaySchedule;
        JSONArray nextSchedule = tomorrowSchedule != null ? tomorrowSchedule : todaySchedule;
        if (!tomorrowDateKey.isEmpty() && tomorrowDateKey.equals(nowDateKey) && tomorrowSchedule != null) {
            activeSchedule = tomorrowSchedule;
            nextSchedule = tomorrowSchedule;
        } else if (activeSchedule == null) {
            activeSchedule = root.optJSONArray("dailyPrayers");
            nextSchedule = activeSchedule;
        }

        Calendar nowCal = Calendar.getInstance();
        nowCal.setTimeInMillis(nowMs);
        activeSchedule = resolveScheduleForDayOffset(root, nowCal, 0, activeSchedule);
        nextSchedule = resolveScheduleForDayOffset(root, nowCal, 1, nextSchedule);

        if (activeSchedule == null || activeSchedule.length() == 0) return;

        SharedPreferences statePrefs = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        long lastFiredTargetMs = statePrefs.getLong(KEY_LAST_ADHAN_TARGET_MS, 0L);

        JSONObject prayerAdhanEnabled = audioSettings != null ? audioSettings.optJSONObject("prayerAdhanEnabled") : null;

        JSONObject matchedPrayer = null;
        long matchedEpoch = 0L;

        for (int i = 0; i < activeSchedule.length(); i++) {
            JSONObject item = activeSchedule.optJSONObject(i);
            if (item == null) continue;
            String key = item.optString("key", "");
            if ("sunrise".equals(key)) continue;
            if (prayerAdhanEnabled != null && !prayerAdhanEnabled.optBoolean(key, true)) continue;
            long candidate = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, item.optString("time24", ""), 0);
            if (
                candidate > nowMs
                    && (lastFiredTargetMs <= 0L || Math.abs(candidate - lastFiredTargetMs) >= 60_000L)
            ) {
                matchedPrayer = item;
                matchedEpoch = candidate;
                break;
            }
        }

        if (matchedPrayer == null && nextSchedule != null) {
            for (int i = 0; i < nextSchedule.length(); i++) {
                JSONObject item = nextSchedule.optJSONObject(i);
                if (item == null) continue;
                String key = item.optString("key", "");
                if ("sunrise".equals(key)) continue;
                if (prayerAdhanEnabled != null && !prayerAdhanEnabled.optBoolean(key, true)) continue;
                long candidate = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, item.optString("time24", ""), 1);
                if (
                    candidate > nowMs
                        && (lastFiredTargetMs <= 0L || Math.abs(candidate - lastFiredTargetMs) >= 60_000L)
                ) {
                    matchedPrayer = item;
                    matchedEpoch = candidate;
                    break;
                }
            }
        }

        if (matchedPrayer == null || matchedEpoch <= nowMs) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_EXACT_ADHAN_ALARM, REQ_EXACT_ADHAN);
            return;
        }

        String pKey = matchedPrayer.optString("key", "dhuhr");
        Calendar targetCal = Calendar.getInstance();
        targetCal.setTimeInMillis(matchedEpoch);
        String pName = matchedPrayer.optString("nameAr", "الصلاة");
        if ("dhuhr".equals(pKey)) {
            pName = (targetCal.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY) ? "الجمعة" : "الظهر";
        }
        String pTime12 = matchedPrayer.optString("time12", "");

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_EXACT_ADHAN_ALARM);
        intent.putExtra("prayer_key", pKey);
        intent.putExtra("prayer_name", pName);
        intent.putExtra("prayer_time12", pTime12);
        intent.putExtra("city_name", cityNameAr);
        intent.putExtra("mosque_theme", mosqueTheme);
        intent.putExtra("target_epoch_ms", matchedEpoch);

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_EXACT_ADHAN,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            Intent showIntent = new Intent(context, MainActivity.class);
            showIntent.putExtra("mihrab_shortcut_route", "times");
            PendingIntent showPi = PendingIntent.getActivity(
                context,
                REQ_SHOW_CLOCK_APP,
                showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(matchedEpoch, showPi);
            am.setAlarmClock(clockInfo, pi);
        } catch (SecurityException secEx) {
            scheduleAllowWhileIdleFallback(am, matchedEpoch, pi, false);
        } catch (Exception ignored) {
            scheduleAllowWhileIdleFallback(am, matchedEpoch, pi, false);
        }
    }

    private static void scheduleNextPreAdhan(Context context, JSONObject root, long minAfterEpochMs) {
        JSONObject audioSettings = root.optJSONObject("audioSettings");
        boolean notificationsEnabled = audioSettings == null || audioSettings.optBoolean("notificationsEnabled", true);
        JSONObject prayerAdhanEnabled = audioSettings != null ? audioSettings.optJSONObject("prayerAdhanEnabled") : null;
        JSONObject preAdhan = root.optJSONObject("preAdhanSettings");
        int reminderMins = preAdhan != null ? preAdhan.optInt("minutes", 10) : 10;
        boolean soundEnabled = preAdhan == null || preAdhan.optBoolean("soundEnabled", true);

        if (reminderMins <= 0 || (!notificationsEnabled && !soundEnabled)) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_PRE_ADHAN_ALARM, REQ_PRE_ADHAN);
            return;
        }

        long nowMs = System.currentTimeMillis();
        long minThresholdMs = Math.max(nowMs + 1000L, minAfterEpochMs > 0L ? minAfterEpochMs + 2000L : 0L);
        String cityNameAr = root.optString("cityNameAr", "القاهرة");
        JSONObject notifSettings = root.optJSONObject("notificationSettings");
        String mosqueTheme = notifSettings != null ? notifSettings.optString("mosqueTheme", "auto") : "auto";

        String nowDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(nowMs));
        String tomorrowDateKey = root.optString("tomorrowDateKey", "");
        JSONArray todaySchedule = root.optJSONArray("todaySchedule");
        JSONArray tomorrowSchedule = root.optJSONArray("tomorrowSchedule");

        JSONArray activeSchedule = todaySchedule;
        JSONArray nextSchedule = tomorrowSchedule != null ? tomorrowSchedule : todaySchedule;
        if (!tomorrowDateKey.isEmpty() && tomorrowDateKey.equals(nowDateKey) && tomorrowSchedule != null) {
            activeSchedule = tomorrowSchedule;
            nextSchedule = tomorrowSchedule;
        } else if (activeSchedule == null) {
            activeSchedule = root.optJSONArray("dailyPrayers");
            nextSchedule = activeSchedule;
        }
        Calendar nowCal = Calendar.getInstance();
        nowCal.setTimeInMillis(nowMs);
        activeSchedule = resolveScheduleForDayOffset(root, nowCal, 0, activeSchedule);
        nextSchedule = resolveScheduleForDayOffset(root, nowCal, 1, nextSchedule);
        if (activeSchedule == null || activeSchedule.length() == 0) return;

        JSONObject matchedPrayer = null;
        long matchedAdhanEpoch = 0L;
        long matchedTriggerEpoch = 0L;

        for (int dayOffset = 0; dayOffset <= 1; dayOffset++) {
            JSONArray sched = dayOffset == 0 ? activeSchedule : nextSchedule;
            if (sched == null) continue;
            for (int i = 0; i < sched.length(); i++) {
                JSONObject item = sched.optJSONObject(i);
                if (item == null) continue;
                String key = item.optString("key", "");
                if ("sunrise".equals(key)) continue;
                if (prayerAdhanEnabled != null && !prayerAdhanEnabled.optBoolean(key, true)) continue;
                long adhanEpoch = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, item.optString("time24", ""), dayOffset);
                if (adhanEpoch <= 0L) continue;
                long triggerEpoch = adhanEpoch - reminderMins * 60_000L;
                if (triggerEpoch > minThresholdMs && (matchedTriggerEpoch == 0L || triggerEpoch < matchedTriggerEpoch)) {
                    matchedPrayer = item;
                    matchedAdhanEpoch = adhanEpoch;
                    matchedTriggerEpoch = triggerEpoch;
                }
            }
            if (matchedPrayer != null) break;
        }

        if (matchedPrayer == null || matchedTriggerEpoch <= nowMs) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_PRE_ADHAN_ALARM, REQ_PRE_ADHAN);
            return;
        }

        String pKey = matchedPrayer.optString("key", "dhuhr");
        Calendar targetCal = Calendar.getInstance();
        targetCal.setTimeInMillis(matchedAdhanEpoch);
        String pName = matchedPrayer.optString("nameAr", "الصلاة");
        if ("dhuhr".equals(pKey)) {
            pName = (targetCal.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY) ? "الجمعة" : "الظهر";
        }

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_PRE_ADHAN_ALARM);
        intent.putExtra("prayer_key", pKey);
        intent.putExtra("prayer_name", pName);
        intent.putExtra("reminder_minutes", reminderMins);
        intent.putExtra("city_name", cityNameAr);
        intent.putExtra("mosque_theme", mosqueTheme);
        intent.putExtra("target_epoch_ms", matchedTriggerEpoch);

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_PRE_ADHAN,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            Intent showIntent = new Intent(context, MainActivity.class);
            showIntent.putExtra("mihrab_shortcut_route", "times");
            PendingIntent showPi = PendingIntent.getActivity(
                context,
                REQ_SHOW_CLOCK_APP,
                showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(matchedTriggerEpoch, showPi);
            am.setAlarmClock(clockInfo, pi);
        } catch (SecurityException secEx) {
            scheduleAllowWhileIdleFallback(am, matchedTriggerEpoch, pi, canScheduleExactAlarms(context));
        } catch (Exception ignored) {
            scheduleAllowWhileIdleFallback(am, matchedTriggerEpoch, pi, canScheduleExactAlarms(context));
        }
    }

    private static void scheduleNextIqama(Context context, JSONObject root) {
        JSONObject audioSettings = root.optJSONObject("audioSettings");
        boolean notificationsEnabled = audioSettings == null || audioSettings.optBoolean("notificationsEnabled", true);
        JSONObject iqamaSettings = root.optJSONObject("iqamaSettings");
        boolean autoPlayEnabled = iqamaSettings == null || iqamaSettings.optBoolean("autoPlayEnabled", true);

        if (!notificationsEnabled && !autoPlayEnabled) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_IQAMA_ALARM, REQ_IQAMA);
            return;
        }

        JSONObject minutesObj = iqamaSettings != null ? iqamaSettings.optJSONObject("minutes") : null;
        long nowMs = System.currentTimeMillis();
        String cityNameAr = root.optString("cityNameAr", "القاهرة");
        JSONObject notifSettings = root.optJSONObject("notificationSettings");
        String mosqueTheme = notifSettings != null ? notifSettings.optString("mosqueTheme", "auto") : "auto";

        String nowDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(nowMs));
        String tomorrowDateKey = root.optString("tomorrowDateKey", "");
        JSONArray todaySchedule = root.optJSONArray("todaySchedule");
        JSONArray tomorrowSchedule = root.optJSONArray("tomorrowSchedule");

        JSONArray activeSchedule = todaySchedule;
        JSONArray nextSchedule = tomorrowSchedule != null ? tomorrowSchedule : todaySchedule;
        if (!tomorrowDateKey.isEmpty() && tomorrowDateKey.equals(nowDateKey) && tomorrowSchedule != null) {
            activeSchedule = tomorrowSchedule;
            nextSchedule = tomorrowSchedule;
        } else if (activeSchedule == null) {
            activeSchedule = root.optJSONArray("dailyPrayers");
            nextSchedule = activeSchedule;
        }
        Calendar nowCal = Calendar.getInstance();
        nowCal.setTimeInMillis(nowMs);
        activeSchedule = resolveScheduleForDayOffset(root, nowCal, 0, activeSchedule);
        nextSchedule = resolveScheduleForDayOffset(root, nowCal, 1, nextSchedule);
        if (activeSchedule == null || activeSchedule.length() == 0) return;

        JSONObject matchedPrayer = null;
        long matchedAdhanEpoch = 0L;
        long matchedIqamaEpoch = 0L;

        int[] dayOffsets = new int[] { -1, 0, 1 };
        for (int dayOffset : dayOffsets) {
            JSONArray sched = resolveScheduleForDayOffset(
                root,
                nowCal,
                dayOffset,
                dayOffset == 1 ? nextSchedule : activeSchedule
            );
            if (sched == null) continue;
            for (int i = 0; i < sched.length(); i++) {
                JSONObject item = sched.optJSONObject(i);
                if (item == null) continue;
                String key = item.optString("key", "");
                if ("sunrise".equals(key)) continue;
                int offsetMins = minutesObj != null ? Math.max(1, minutesObj.optInt(key, 15)) : 15;
                long adhanEpoch = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, item.optString("time24", ""), dayOffset);
                if (adhanEpoch <= 0L) continue;
                long iqamaEpoch = adhanEpoch + offsetMins * 60_000L;
                if (iqamaEpoch > nowMs + 1000L && (matchedIqamaEpoch == 0L || iqamaEpoch < matchedIqamaEpoch)) {
                    matchedPrayer = item;
                    matchedAdhanEpoch = adhanEpoch;
                    matchedIqamaEpoch = iqamaEpoch;
                }
            }
        }

        if (matchedPrayer == null || matchedIqamaEpoch <= nowMs) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_IQAMA_ALARM, REQ_IQAMA);
            return;
        }

        String pKey = matchedPrayer.optString("key", "dhuhr");
        Calendar targetCal = Calendar.getInstance();
        targetCal.setTimeInMillis(matchedAdhanEpoch);
        String pName = matchedPrayer.optString("nameAr", "الصلاة");
        if ("dhuhr".equals(pKey)) {
            pName = (targetCal.get(Calendar.DAY_OF_WEEK) == Calendar.FRIDAY) ? "الجمعة" : "الظهر";
        }

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_IQAMA_ALARM);
        intent.putExtra("prayer_key", pKey);
        intent.putExtra("prayer_name", pName);
        intent.putExtra("city_name", cityNameAr);
        intent.putExtra("mosque_theme", mosqueTheme);
        intent.putExtra("target_epoch_ms", matchedIqamaEpoch);

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_IQAMA,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            Intent showIntent = new Intent(context, MainActivity.class);
            showIntent.putExtra("mihrab_shortcut_route", "times");
            PendingIntent showPi = PendingIntent.getActivity(
                context,
                REQ_SHOW_CLOCK_APP,
                showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(matchedIqamaEpoch, showPi);
            am.setAlarmClock(clockInfo, pi);
        } catch (SecurityException secEx) {
            scheduleAllowWhileIdleFallback(am, matchedIqamaEpoch, pi, canScheduleExactAlarms(context));
        } catch (Exception ignored) {
            scheduleAllowWhileIdleFallback(am, matchedIqamaEpoch, pi, canScheduleExactAlarms(context));
        }
    }

    private static String findScheduleTime24(JSONArray schedule, String prayerKey, String fallback) {
        if (schedule != null) {
            for (int i = 0; i < schedule.length(); i++) {
                JSONObject item = schedule.optJSONObject(i);
                if (item != null && prayerKey.equals(item.optString("key", ""))) {
                    String t = item.optString("time24", "");
                    if (!t.isEmpty()) return t;
                }
            }
        }
        return fallback;
    }

    private static String findScheduleTime12(JSONArray schedule, String prayerKey, String fallback) {
        if (schedule != null) {
            for (int i = 0; i < schedule.length(); i++) {
                JSONObject item = schedule.optJSONObject(i);
                if (item != null && prayerKey.equals(item.optString("key", ""))) {
                    String t = item.optString("time12", "");
                    if (!t.isEmpty()) return t;
                }
            }
        }
        return fallback;
    }

    private static void scheduleNextLastThird(Context context, JSONObject root) {
        JSONObject lastThird = root.optJSONObject("lastThirdSettings");
        boolean enabled = lastThird == null || lastThird.optBoolean("enabled", true);
        if (!enabled) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_LAST_THIRD_ALARM, REQ_LAST_THIRD);
            return;
        }

        String mode = lastThird != null ? lastThird.optString("mode", "astronomical") : "astronomical";
        int beforeFajrMins = lastThird != null ? Math.max(5, lastThird.optInt("beforeFajrMinutes", 30)) : 30;
        String customTime = lastThird != null ? lastThird.optString("customTime", "03:00") : "03:00";

        long nowMs = System.currentTimeMillis();
        String nowDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(nowMs));
        String tomorrowDateKey = root.optString("tomorrowDateKey", "");
        JSONArray todaySchedule = root.optJSONArray("todaySchedule");
        JSONArray tomorrowSchedule = root.optJSONArray("tomorrowSchedule");

        JSONArray activeSchedule = todaySchedule;
        JSONArray nextSchedule = tomorrowSchedule != null ? tomorrowSchedule : todaySchedule;
        if (!tomorrowDateKey.isEmpty() && tomorrowDateKey.equals(nowDateKey) && tomorrowSchedule != null) {
            activeSchedule = tomorrowSchedule;
            nextSchedule = tomorrowSchedule;
        } else if (activeSchedule == null) {
            activeSchedule = root.optJSONArray("dailyPrayers");
            nextSchedule = activeSchedule;
        }

        Calendar nowCal = Calendar.getInstance();
        nowCal.setTimeInMillis(nowMs);
        activeSchedule = resolveScheduleForDayOffset(root, nowCal, 0, activeSchedule);
        nextSchedule = resolveScheduleForDayOffset(root, nowCal, 1, nextSchedule);

        String fallbackMaghrib = lastThird != null ? lastThird.optString("maghribTime24", "18:00") : "18:00";
        String fallbackFajr = lastThird != null ? lastThird.optString("fajrTime24", "05:00") : "05:00";
        String todayMaghrib24 = findScheduleTime24(activeSchedule, "maghrib", fallbackMaghrib);
        String nextMaghrib24 = findScheduleTime24(nextSchedule, "maghrib", todayMaghrib24);
        String todayFajr24 = findScheduleTime24(activeSchedule, "fajr", fallbackFajr);
        String nextFajr24 = findScheduleTime24(nextSchedule, "fajr", todayFajr24);
        String fajrTime12 = findScheduleTime12(nextSchedule, "fajr", findScheduleTime12(activeSchedule, "fajr", ""));

        long matchedTriggerEpoch = 0L;
        int[] nightOffsets = new int[] { -1, 0, 1 };
        for (int nightOffset : nightOffsets) {
            String mTime = (nightOffset >= 1) ? nextMaghrib24 : todayMaghrib24;
            String fTime = (nightOffset >= 0) ? nextFajr24 : todayFajr24;

            long maghribEpoch = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, mTime, nightOffset);
            long fajrEpoch = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, fTime, nightOffset + 1);
            if (maghribEpoch <= 0L || fajrEpoch <= maghribEpoch) continue;

            long triggerEpoch;
            if ("before_fajr".equals(mode)) {
                triggerEpoch = fajrEpoch - beforeFajrMins * 60_000L;
            } else if ("custom".equals(mode)) {
                triggerEpoch = PrayerNotificationHelper.parseTimeTodayEpoch(nowCal, customTime, nightOffset);
                if (triggerEpoch < maghribEpoch) {
                    triggerEpoch += 24L * 60L * 60L * 1000L;
                }
            } else {
                long nightDurationMs = fajrEpoch - maghribEpoch;
                triggerEpoch = maghribEpoch + (2L * nightDurationMs) / 3L;
            }

            if (triggerEpoch < maghribEpoch || triggerEpoch >= fajrEpoch) {
                continue;
            }

            if (triggerEpoch > nowMs + 1000L && (matchedTriggerEpoch == 0L || triggerEpoch < matchedTriggerEpoch)) {
                matchedTriggerEpoch = triggerEpoch;
            }
        }

        if (matchedTriggerEpoch <= nowMs) {
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_LAST_THIRD_ALARM, REQ_LAST_THIRD);
            return;
        }

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_LAST_THIRD_ALARM);
        intent.putExtra("target_epoch_ms", matchedTriggerEpoch);
        intent.putExtra("fajr_time12", fajrTime12);

        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_LAST_THIRD,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;

        try {
            Intent showIntent = new Intent(context, MainActivity.class);
            showIntent.putExtra("mihrab_shortcut_route", "times");
            PendingIntent showPi = PendingIntent.getActivity(
                context,
                REQ_SHOW_CLOCK_APP,
                showIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            AlarmManager.AlarmClockInfo clockInfo = new AlarmManager.AlarmClockInfo(matchedTriggerEpoch, showPi);
            am.setAlarmClock(clockInfo, pi);
        } catch (SecurityException secEx) {
            scheduleAllowWhileIdleFallback(am, matchedTriggerEpoch, pi, canScheduleExactAlarms(context));
        } catch (Exception ignored) {
            scheduleAllowWhileIdleFallback(am, matchedTriggerEpoch, pi, canScheduleExactAlarms(context));
        }
    }

    private static void scheduleSalawatFromRoot(Context context, JSONObject root, boolean forceAdvance) {
        JSONObject bg = root.optJSONObject("backgroundReminders");
        JSONObject audio = root.optJSONObject("audioSettings");
        boolean meetingMode = audio != null && audio.optBoolean("meetingModeEnabled", false);
        boolean enabled = bg == null || bg.optBoolean("salawatEnabled", true);
        int intervalMins = bg != null ? Math.max(1, bg.optInt("salawatIntervalMinutes", 10)) : 10;
        boolean quietEnabled = bg == null || bg.optBoolean("periodicQuietHoursEnabled", true);
        String quietStart = bg != null ? bg.optString("periodicQuietStart", "23:00") : "23:00";
        String quietEnd = bg != null ? bg.optString("periodicQuietEnd", "06:00") : "06:00";
        boolean scheduleEnabled = bg != null && bg.optBoolean("salawatScheduleEnabled", false);
        String schedStart = bg != null ? bg.optString("salawatStartTime", "07:00") : "07:00";
        String schedEnd = bg != null ? bg.optString("salawatEndTime", "22:00") : "22:00";
        long payloadAnchorMs = bg != null ? Math.max(0L, bg.optLong("salawatAnchorMs", 0L)) : 0L;
        long payloadLastFiredMs = bg != null ? Math.max(0L, bg.optLong("salawatLastFiredMs", 0L)) : 0L;

        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        if (!enabled || meetingMode) {
            state.edit()
                .putBoolean(KEY_SALAWAT_DEFERRED_PENDING, false)
                .remove(KEY_SALAWAT_NEXT_MS)
                .remove(KEY_SALAWAT_CONFIG_SIG)
                .apply();
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_SALAWAT_ALARM, REQ_SALAWAT);
            return;
        }

        long now = System.currentTimeMillis();
        long storedAnchorMs = state.getLong(KEY_SALAWAT_ANCHOR_MS, 0L);
        long storedLastFiredMs = state.getLong(KEY_SALAWAT_LAST_FIRED_MS, 0L);
        boolean anchorAdvanced = payloadAnchorMs > storedAnchorMs;

        long effectiveAnchorMs = Math.max(payloadAnchorMs, storedAnchorMs);
        long effectiveLastFiredMs = Math.max(payloadLastFiredMs, storedLastFiredMs);
        if (effectiveAnchorMs <= 0L && effectiveLastFiredMs <= 0L) {
            effectiveAnchorMs = now;
        }

        if (effectiveAnchorMs != storedAnchorMs || effectiveLastFiredMs != storedLastFiredMs) {
            state.edit()
                .putLong(KEY_SALAWAT_ANCHOR_MS, effectiveAnchorMs)
                .putLong(KEY_SALAWAT_LAST_FIRED_MS, effectiveLastFiredMs)
                .apply();
        }

        String configSig =
            intervalMins
                + "|"
                + quietEnabled
                + "|"
                + quietStart
                + "|"
                + quietEnd
                + "|"
                + scheduleEnabled
                + "|"
                + schedStart
                + "|"
                + schedEnd;

        boolean deferredPending = state.getBoolean(KEY_SALAWAT_DEFERRED_PENDING, false);
        long savedNext = state.getLong(KEY_SALAWAT_NEXT_MS, 0L);
        int savedInterval = state.getInt(KEY_SALAWAT_INTERVAL_MIN, -1);
        String savedSig = state.getString(KEY_SALAWAT_CONFIG_SIG, "");
        long intervalMs = intervalMins * 60_000L;
        long baselineMs = Math.max(effectiveAnchorMs, effectiveLastFiredMs);
        if (forceAdvance) {
            baselineMs = Math.max(baselineMs, now);
            deferredPending = false;
            state.edit().putBoolean(KEY_SALAWAT_DEFERRED_PENDING, false).apply();
        }

        long nextTrigger;
        boolean sigMatches = configSig.equals(savedSig) && savedInterval == intervalMins;
        if (
            !forceAdvance
                && !anchorAdvanced
                && !deferredPending
                && sigMatches
                && savedNext > now + 2000L
                && savedNext >= baselineMs + intervalMs - 1000L
                && isTimestampAllowedForSalawat(
                    savedNext,
                    quietEnabled,
                    quietStart,
                    quietEnd,
                    scheduleEnabled,
                    schedStart,
                    schedEnd
                )
        ) {
            nextTrigger = savedNext;
        } else {
            nextTrigger = computeNextSalawatTargetEpoch(
                now,
                baselineMs,
                intervalMins,
                quietEnabled,
                quietStart,
                quietEnd,
                scheduleEnabled,
                schedStart,
                schedEnd
            );
            if (nextTrigger <= now) {
                state.edit().remove(KEY_SALAWAT_NEXT_MS).remove(KEY_SALAWAT_CONFIG_SIG).apply();
                cancelAlarm(context, BackgroundAlarmReceiver.ACTION_SALAWAT_ALARM, REQ_SALAWAT);
                return;
            }
            state.edit()
                .putLong(KEY_SALAWAT_NEXT_MS, nextTrigger)
                .putInt(KEY_SALAWAT_INTERVAL_MIN, intervalMins)
                .putString(KEY_SALAWAT_CONFIG_SIG, configSig)
                .apply();
        }

        long[] conflictWindow = findActiveAdhanConflictWindow(context, root, nextTrigger);
        if (conflictWindow != null) {
            if (baselineMs > 0L && baselineMs + intervalMs <= now + 5_000L) {
                state.edit().putBoolean(KEY_SALAWAT_DEFERRED_PENDING, true).apply();
            }
            long deferredTrigger = Math.max(now + 90_000L, conflictWindow[1]);
            if (
                !isTimestampAllowedForSalawat(
                    deferredTrigger,
                    quietEnabled,
                    quietStart,
                    quietEnd,
                    scheduleEnabled,
                    schedStart,
                    schedEnd
                )
            ) {
                deferredTrigger = computeNextSalawatTargetEpoch(
                    deferredTrigger,
                    deferredTrigger,
                    1,
                    quietEnabled,
                    quietStart,
                    quietEnd,
                    scheduleEnabled,
                    schedStart,
                    schedEnd
                );
            }
            if (deferredTrigger <= now) {
                state.edit().remove(KEY_SALAWAT_NEXT_MS).remove(KEY_SALAWAT_CONFIG_SIG).apply();
                cancelAlarm(context, BackgroundAlarmReceiver.ACTION_SALAWAT_ALARM, REQ_SALAWAT);
                return;
            }
            nextTrigger = deferredTrigger;
            state.edit()
                .putLong(KEY_SALAWAT_NEXT_MS, nextTrigger)
                .putInt(KEY_SALAWAT_INTERVAL_MIN, intervalMins)
                .putString(KEY_SALAWAT_CONFIG_SIG, configSig)
                .apply();
        }

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_SALAWAT_ALARM);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_SALAWAT,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            scheduleAllowWhileIdleFallback(am, nextTrigger, pi, canScheduleExactAlarms(context));
        }
    }

    public static boolean isNowWithinSalawatAllowedHours(Context context) {
        if (context == null) return true;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return true;
        try {
            JSONObject root = new JSONObject(rawJson);
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg == null) return true;
            boolean quietEnabled = bg.optBoolean("periodicQuietHoursEnabled", true);
            String quietStart = bg.optString("periodicQuietStart", "23:00");
            String quietEnd = bg.optString("periodicQuietEnd", "06:00");
            boolean scheduleEnabled = bg.optBoolean("salawatScheduleEnabled", false);
            String schedStart = bg.optString("salawatStartTime", "07:00");
            String schedEnd = bg.optString("salawatEndTime", "22:00");
            return isTimestampAllowedForSalawat(
                System.currentTimeMillis(),
                quietEnabled,
                quietStart,
                quietEnd,
                scheduleEnabled,
                schedStart,
                schedEnd
            );
        } catch (Exception ignored) {
            return true;
        }
    }

    public static boolean isNowWithinPeriodicQuietHours(Context context) {
        if (context == null) return false;
        SharedPreferences widgetPrefs = context.getSharedPreferences(
            PrayerWidgetHelper.PREFS_NAME,
            Context.MODE_PRIVATE
        );
        String rawJson = widgetPrefs.getString(PrayerWidgetHelper.KEY_PAYLOAD_JSON, null);
        if (rawJson == null || rawJson.isEmpty()) return false;
        try {
            JSONObject root = new JSONObject(rawJson);
            JSONObject bg = root.optJSONObject("backgroundReminders");
            if (bg == null) return false;
            boolean quietEnabled = bg.optBoolean("periodicQuietHoursEnabled", true);
            if (!quietEnabled) return false;
            String start = bg.optString("periodicQuietStart", "23:00");
            String end = bg.optString("periodicQuietEnd", "06:00");
            return isTimestampWithinQuietHours(System.currentTimeMillis(), start, end);
        } catch (Exception ignored) {
            return false;
        }
    }

    private static void schedulePeriodicFromRoot(Context context, JSONObject root, boolean forceAdvance) {
        JSONObject bg = root.optJSONObject("backgroundReminders");
        boolean enabled = bg == null || bg.optBoolean("periodicReminderEnabled", true);
        int intervalMins = bg != null ? Math.max(1, bg.optInt("periodicReminderInterval", 15)) : 15;
        boolean quietEnabled = bg == null || bg.optBoolean("periodicQuietHoursEnabled", true);
        String quietStart = bg != null ? bg.optString("periodicQuietStart", "23:00") : "23:00";
        String quietEnd = bg != null ? bg.optString("periodicQuietEnd", "06:00") : "06:00";

        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        if (!enabled) {
            state.edit().remove(KEY_PERIODIC_NEXT_MS).remove(KEY_PERIODIC_CONFIG_SIG).apply();
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_PERIODIC_REMINDER_ALARM, REQ_PERIODIC);
            return;
        }

        String configSig = intervalMins + "|" + quietEnabled + "|" + quietStart + "|" + quietEnd;
        long now = System.currentTimeMillis();
        long savedNext = state.getLong(KEY_PERIODIC_NEXT_MS, 0L);
        int savedInterval = state.getInt(KEY_PERIODIC_INTERVAL_MIN, -1);
        String savedSig = state.getString(KEY_PERIODIC_CONFIG_SIG, "");

        long nextTrigger;
        boolean sigMatches = configSig.equals(savedSig) && savedInterval == intervalMins;
        if (
            !forceAdvance
                && sigMatches
                && savedNext > now + 5000L
                && (!quietEnabled || !isTimestampWithinQuietHours(savedNext, quietStart, quietEnd))
        ) {
            nextTrigger = savedNext;
        } else {
            nextTrigger = now + intervalMins * 60_000L;
            if (quietEnabled && isTimestampWithinQuietHours(nextTrigger, quietStart, quietEnd)) {
                nextTrigger = getNextTimeAfterQuietHours(nextTrigger, quietStart, quietEnd);
            }
            state.edit()
                .putLong(KEY_PERIODIC_NEXT_MS, nextTrigger)
                .putInt(KEY_PERIODIC_INTERVAL_MIN, intervalMins)
                .putString(KEY_PERIODIC_CONFIG_SIG, configSig)
                .apply();
        }

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_PERIODIC_REMINDER_ALARM);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_PERIODIC,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            scheduleAllowWhileIdleFallback(am, nextTrigger, pi, canScheduleExactAlarms(context));
        }
    }

    private static void scheduleAsmaFromRoot(Context context, JSONObject root, boolean forceAdvance) {
        JSONObject bg = root.optJSONObject("backgroundReminders");
        JSONObject audio = root.optJSONObject("audioSettings");
        boolean meetingMode = audio != null && audio.optBoolean("meetingModeEnabled", false);
        boolean enabled = bg == null || bg.optBoolean("asmaAllahEnabled", true);
        String scheduleMode = bg != null ? bg.optString("asmaAllahScheduleMode", "daily") : "daily";
        if (!"interval".equals(scheduleMode)) {
            scheduleMode = "daily";
        }
        String dailyTime = bg != null ? bg.optString("asmaAllahDailyTime", "08:00") : "08:00";
        int intervalHours = bg != null ? Math.max(1, Math.min(24, bg.optInt("asmaAllahIntervalHours", 4))) : 4;
        boolean respectQuiet = bg == null || bg.optBoolean("asmaAllahRespectQuietHours", true);
        boolean quietEnabled = bg == null || bg.optBoolean("periodicQuietHoursEnabled", true);
        boolean effectiveQuiet = respectQuiet && quietEnabled;
        String quietStart = bg != null ? bg.optString("periodicQuietStart", "23:00") : "23:00";
        String quietEnd = bg != null ? bg.optString("periodicQuietEnd", "06:00") : "06:00";
        long payloadAnchorMs = bg != null ? Math.max(0L, bg.optLong("asmaAllahAnchorMs", 0L)) : 0L;
        long payloadLastFiredMs = bg != null ? Math.max(0L, bg.optLong("asmaAllahLastFiredMs", 0L)) : 0L;

        SharedPreferences state = context.getSharedPreferences(STATE_PREFS, Context.MODE_PRIVATE);
        if (!enabled || meetingMode) {
            state.edit().remove(KEY_ASMA_NEXT_MS).remove(KEY_ASMA_CONFIG_SIG).apply();
            cancelAlarm(context, BackgroundAlarmReceiver.ACTION_ASMA_ALLAH_ALARM, REQ_ASMA_ALLAH);
            return;
        }

        long now = System.currentTimeMillis();
        long storedAnchorMs = state.getLong(KEY_ASMA_ANCHOR_MS, 0L);
        long storedLastFiredMs = state.getLong(KEY_ASMA_LAST_FIRED_MS, 0L);
        boolean anchorAdvanced = payloadAnchorMs > storedAnchorMs;

        long effectiveAnchorMs = Math.max(payloadAnchorMs, storedAnchorMs);
        long effectiveLastFiredMs = Math.max(payloadLastFiredMs, storedLastFiredMs);
        if (effectiveAnchorMs <= 0L && effectiveLastFiredMs <= 0L) {
            effectiveAnchorMs = now;
        }

        if (effectiveAnchorMs != storedAnchorMs || effectiveLastFiredMs != storedLastFiredMs) {
            state.edit()
                .putLong(KEY_ASMA_ANCHOR_MS, effectiveAnchorMs)
                .putLong(KEY_ASMA_LAST_FIRED_MS, effectiveLastFiredMs)
                .apply();
        }

        String configSig =
            scheduleMode
                + "|"
                + dailyTime
                + "|"
                + intervalHours
                + "|"
                + effectiveQuiet
                + "|"
                + quietStart
                + "|"
                + quietEnd;

        long savedNext = state.getLong(KEY_ASMA_NEXT_MS, 0L);
        String savedSig = state.getString(KEY_ASMA_CONFIG_SIG, "");
        long intervalMs = intervalHours * 3_600_000L;
        long baselineMs = Math.max(effectiveAnchorMs, effectiveLastFiredMs);
        if (forceAdvance) {
            baselineMs = Math.max(baselineMs, now);
        }

        boolean savedValid =
            !forceAdvance
                && !anchorAdvanced
                && configSig.equals(savedSig)
                && savedNext > now + 2000L
                && (!effectiveQuiet || !isTimestampWithinQuietHours(savedNext, quietStart, quietEnd));

        if (savedValid && "interval".equals(scheduleMode)) {
            savedValid = savedNext >= baselineMs + intervalMs - 1000L;
        } else if (savedValid && "daily".equals(scheduleMode) && effectiveLastFiredMs > 0L) {
            savedValid = Math.abs(savedNext - effectiveLastFiredMs) >= 120_000L;
        }

        long nextTrigger;
        if (savedValid) {
            nextTrigger = savedNext;
        } else {
            nextTrigger = computeNextAsmaTargetEpoch(
                now,
                scheduleMode,
                dailyTime,
                intervalHours,
                baselineMs,
                effectiveLastFiredMs,
                effectiveQuiet,
                quietStart,
                quietEnd
            );
            if (nextTrigger <= now) {
                state.edit().remove(KEY_ASMA_NEXT_MS).remove(KEY_ASMA_CONFIG_SIG).apply();
                cancelAlarm(context, BackgroundAlarmReceiver.ACTION_ASMA_ALLAH_ALARM, REQ_ASMA_ALLAH);
                return;
            }
            state.edit()
                .putLong(KEY_ASMA_NEXT_MS, nextTrigger)
                .putString(KEY_ASMA_CONFIG_SIG, configSig)
                .apply();
        }

        long[] conflictWindow = findActiveAdhanConflictWindow(context, root, nextTrigger);
        if (conflictWindow != null) {
            long deferredTrigger = Math.max(now + 90_000L, conflictWindow[1]);
            if (effectiveQuiet && isTimestampWithinQuietHours(deferredTrigger, quietStart, quietEnd)) {
                deferredTrigger = getNextTimeAfterQuietHours(deferredTrigger, quietStart, quietEnd);
            }
            if (deferredTrigger <= now) {
                state.edit().remove(KEY_ASMA_NEXT_MS).remove(KEY_ASMA_CONFIG_SIG).apply();
                cancelAlarm(context, BackgroundAlarmReceiver.ACTION_ASMA_ALLAH_ALARM, REQ_ASMA_ALLAH);
                return;
            }
            nextTrigger = deferredTrigger;
            state.edit()
                .putLong(KEY_ASMA_NEXT_MS, nextTrigger)
                .putString(KEY_ASMA_CONFIG_SIG, configSig)
                .apply();
        }

        Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
        intent.setAction(BackgroundAlarmReceiver.ACTION_ASMA_ALLAH_ALARM);
        intent.putExtra("target_epoch_ms", nextTrigger);
        PendingIntent pi = PendingIntent.getBroadcast(
            context,
            REQ_ASMA_ALLAH,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am != null) {
            scheduleAllowWhileIdleFallback(am, nextTrigger, pi, canScheduleExactAlarms(context));
        }
    }

    private static long computeNextAsmaTargetEpoch(
        long nowMs,
        String scheduleMode,
        String dailyTime,
        int intervalHours,
        long baselineMs,
        long lastFiredMs,
        boolean effectiveQuiet,
        String quietStart,
        String quietEnd
    ) {
        if ("daily".equals(scheduleMode)) {
            int mins = parseHHmmMinutes(dailyTime, 8 * 60);
            int h = mins / 60;
            int m = mins % 60;
            Calendar baseCal = Calendar.getInstance();
            baseCal.setTimeInMillis(nowMs);
            for (int dayOffset = 0; dayOffset < 7; dayOffset++) {
                Calendar cand = (Calendar) baseCal.clone();
                cand.add(Calendar.DAY_OF_YEAR, dayOffset);
                cand.set(Calendar.HOUR_OF_DAY, h);
                cand.set(Calendar.MINUTE, m);
                cand.set(Calendar.SECOND, 0);
                cand.set(Calendar.MILLISECOND, 0);
                long ms = cand.getTimeInMillis();
                if (ms <= nowMs + 1000L) continue;
                if (lastFiredMs > 0L && Math.abs(ms - lastFiredMs) < 120_000L) continue;
                if (effectiveQuiet && isTimestampWithinQuietHours(ms, quietStart, quietEnd)) {
                    continue;
                }
                return ms;
            }
            return 0L;
        }

        long safeIntervalMs = Math.max(1, Math.min(24, intervalHours)) * 3_600_000L;
        long effectiveBase = baselineMs > 0L ? baselineMs : nowMs;
        long candidate = effectiveBase + safeIntervalMs;
        if (candidate <= nowMs + 2000L) {
            candidate = nowMs + (MainActivity.isAppInForeground ? safeIntervalMs : 5_000L);
        }
        if (!effectiveQuiet || !isTimestampWithinQuietHours(candidate, quietStart, quietEnd)) {
            return candidate;
        }
        return getNextTimeAfterQuietHours(candidate, quietStart, quietEnd);
    }

    private static int parseHHmmMinutes(String hhmm, int fallbackMins) {
        if (hhmm == null || !hhmm.contains(":")) return fallbackMins;
        try {
            String[] parts = hhmm.trim().split(":");
            int h = Math.max(0, Math.min(23, Integer.parseInt(parts[0])));
            int m = Math.max(0, Math.min(59, Integer.parseInt(parts[1])));
            return h * 60 + m;
        } catch (Exception e) {
            return fallbackMins;
        }
    }

    private static boolean isTimestampWithinTimeWindow(long epochMs, String startHHmm, String endHHmm) {
        int startMin = parseHHmmMinutes(startHHmm, 7 * 60);
        int endMin = parseHHmmMinutes(endHHmm, 22 * 60);
        if (startMin == endMin) return true;
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(epochMs);
        int currentMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
        if (startMin > endMin) {
            return currentMin >= startMin || currentMin < endMin;
        }
        return currentMin >= startMin && currentMin < endMin;
    }

    private static boolean isTimestampAllowedForSalawat(
        long epochMs,
        boolean quietEnabled,
        String quietStart,
        String quietEnd,
        boolean scheduleEnabled,
        String schedStart,
        String schedEnd
    ) {
        if (quietEnabled && isTimestampWithinQuietHours(epochMs, quietStart, quietEnd)) {
            return false;
        }
        if (scheduleEnabled && !isTimestampWithinTimeWindow(epochMs, schedStart, schedEnd)) {
            return false;
        }
        return true;
    }

    private static long computeNextSalawatTargetEpoch(
        long nowMs,
        long baselineMs,
        int intervalMins,
        boolean quietEnabled,
        String quietStart,
        String quietEnd,
        boolean scheduleEnabled,
        String schedStart,
        String schedEnd
    ) {
        long safeIntervalMs = Math.max(1, intervalMins) * 60_000L;
        long effectiveBase = baselineMs > 0L ? baselineMs : nowMs;
        long candidate = effectiveBase + safeIntervalMs;

        if (candidate <= nowMs + 2000L) {
            candidate = nowMs + (MainActivity.isAppInForeground ? safeIntervalMs : 5_000L);
        }

        if (
            isTimestampAllowedForSalawat(
                candidate,
                quietEnabled,
                quietStart,
                quietEnd,
                scheduleEnabled,
                schedStart,
                schedEnd
            )
        ) {
            return candidate;
        }

        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(candidate);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);
        cal.add(Calendar.MINUTE, 1);

        for (int i = 0; i < 1445; i++) {
            long probe = cal.getTimeInMillis();
            if (
                probe > nowMs + 2000L
                    && isTimestampAllowedForSalawat(
                        probe,
                        quietEnabled,
                        quietStart,
                        quietEnd,
                        scheduleEnabled,
                        schedStart,
                        schedEnd
                    )
            ) {
                return probe;
            }
            cal.add(Calendar.MINUTE, 1);
        }
        return 0L;
    }

    private static boolean isTimestampWithinQuietHours(long epochMs, String startHHmm, String endHHmm) {
        int startMin = parseHHmmMinutes(startHHmm, 23 * 60);
        int endMin = parseHHmmMinutes(endHHmm, 6 * 60);
        if (startMin == endMin) return false;
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(epochMs);
        int currentMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);
        if (startMin > endMin) {
            return currentMin >= startMin || currentMin < endMin;
        }
        return currentMin >= startMin && currentMin < endMin;
    }

    private static long getNextTimeAfterQuietHours(long epochMs, String startHHmm, String endHHmm) {
        int startMin = parseHHmmMinutes(startHHmm, 23 * 60);
        int endMin = parseHHmmMinutes(endHHmm, 6 * 60);
        Calendar cal = Calendar.getInstance();
        cal.setTimeInMillis(epochMs);
        int currentMin = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE);

        cal.set(Calendar.HOUR_OF_DAY, endMin / 60);
        cal.set(Calendar.MINUTE, endMin % 60);
        cal.set(Calendar.SECOND, 0);
        cal.set(Calendar.MILLISECOND, 0);

        if (startMin > endMin && currentMin >= startMin) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        if (cal.getTimeInMillis() <= epochMs) {
            cal.add(Calendar.DAY_OF_YEAR, 1);
        }
        return cal.getTimeInMillis();
    }

    private static void scheduleAllowWhileIdleFallback(
        AlarmManager am,
        long triggerAtMs,
        PendingIntent pi,
        boolean tryExact
    ) {
        try {
            if (tryExact && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
                return;
            }
        } catch (SecurityException ignored) {
            // fall through to inexact idle-safe alarm
        } catch (Exception ignored) {
            // fall through
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        } else {
            am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, pi);
        }
    }

    private static void cancelAlarm(Context context, String action, int requestCode) {
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) return;
            Intent intent = new Intent(context, BackgroundAlarmReceiver.class);
            intent.setAction(action);
            PendingIntent pi = PendingIntent.getBroadcast(
                context,
                requestCode,
                intent,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    private static JSONArray resolveScheduleForDayOffset(
        JSONObject root,
        Calendar baseCal,
        int dayOffset,
        JSONArray fallbackSchedule
    ) {
        if (root != null && baseCal != null) {
            JSONObject upcomingMap = root.optJSONObject("upcomingDaysSchedule");
            if (upcomingMap != null) {
                Calendar target = (Calendar) baseCal.clone();
                target.add(Calendar.DAY_OF_YEAR, dayOffset);
                String targetDateKey = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(
                    target.getTime()
                );
                JSONArray exactDay = upcomingMap.optJSONArray(targetDateKey);
                if (exactDay != null && exactDay.length() > 0) {
                    return exactDay;
                }
            }
        }
        return fallbackSchedule;
    }
}
