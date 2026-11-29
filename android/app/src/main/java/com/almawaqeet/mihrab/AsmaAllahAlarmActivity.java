package com.almawaqeet.mihrab;

import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.widget.BaseAdapter;
import android.widget.Button;
import android.widget.GridView;
import android.widget.SeekBar;
import android.widget.TextView;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.content.ContextCompat;

public class AsmaAllahAlarmActivity extends AppCompatActivity {
    private static final long POLL_INTERVAL_MS = 250L;
    private static final long AUTO_DISMISS_TIMEOUT_MS = 10 * 60 * 1000L;

    private final Handler uiHandler = new Handler(Looper.getMainLooper());
    private final Runnable autoDismissRunnable = this::finishSafely;
    private Runnable pollRunnable;

    private TextView voiceSubtitleView;
    private Button closeBtn;
    private Button voiceRadioTvBtn;
    private Button voiceCalmSheikhBtn;
    private GridView namesGridView;
    private TextView spotlightNameView;
    private TextView spotlightCounterView;
    private TextView spotlightMeaningView;
    private TextView spotlightDuaView;
    private SeekBar seekBar;
    private TextView timeTextView;
    private Button playPauseBtn;
    private Button stopBtn;
    private Button openAppBtn;

    private AsmaNamesAdapter adapter;
    private String currentVoiceId = "radio_tv";
    private int activeNameNumber = 1;
    private int inspectedNameNumber = 1;
    private int lastAutoScrolledName = -1;
    private boolean userSeeking = false;
    private long lastUserSeekAtMs = 0L;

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
            // ignore OEM window flag restrictions
        }

        try {
            setContentView(R.layout.activity_asma_allah_alarm);
            initViews();
            bindIntentData(getIntent());
        } catch (Throwable ignored) {
            finishSafely();
            return;
        }

        uiHandler.postDelayed(autoDismissRunnable, AUTO_DISMISS_TIMEOUT_MS);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        uiHandler.removeCallbacks(autoDismissRunnable);
        uiHandler.postDelayed(autoDismissRunnable, AUTO_DISMISS_TIMEOUT_MS);
        try {
            bindIntentData(intent);
        } catch (Throwable ignored) {
            // keep existing UI intact
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        startPolling();
    }

    @Override
    protected void onPause() {
        stopPolling();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        stopPolling();
        uiHandler.removeCallbacks(autoDismissRunnable);
        super.onDestroy();
    }

    private void initViews() {
        voiceSubtitleView = findViewById(R.id.asma_voice_subtitle);
        closeBtn = findViewById(R.id.btn_asma_close);
        voiceRadioTvBtn = findViewById(R.id.btn_voice_radio_tv);
        voiceCalmSheikhBtn = findViewById(R.id.btn_voice_calm_sheikh);
        namesGridView = findViewById(R.id.asma_names_grid);
        spotlightNameView = findViewById(R.id.asma_spotlight_name);
        spotlightCounterView = findViewById(R.id.asma_spotlight_counter);
        spotlightMeaningView = findViewById(R.id.asma_spotlight_meaning);
        spotlightDuaView = findViewById(R.id.asma_spotlight_dua);
        seekBar = findViewById(R.id.asma_seek_bar);
        timeTextView = findViewById(R.id.asma_time_text);
        playPauseBtn = findViewById(R.id.btn_asma_play_pause);
        stopBtn = findViewById(R.id.btn_asma_stop);
        openAppBtn = findViewById(R.id.btn_asma_open_app);

        adapter = new AsmaNamesAdapter();
        if (namesGridView != null) {
            namesGridView.setAdapter(adapter);
            namesGridView.setOnItemClickListener((parent, view, position, id) -> {
                int targetNum = position + 1;
                inspectedNameNumber = targetNum;
                activeNameNumber = targetNum;
                lastAutoScrolledName = targetNum;
                lastUserSeekAtMs = System.currentTimeMillis();
                updateSpotlightCard(targetNum);
                adapter.notifyDataSetChanged();
                seekAudioToName(targetNum);
            });
        }

        if (closeBtn != null) {
            closeBtn.setOnClickListener(v -> finishSafely());
        }

        if (voiceRadioTvBtn != null) {
            voiceRadioTvBtn.setOnClickListener(v -> switchVoice(AsmaAllahData.VOICE_RADIO_TV.id));
        }

        if (voiceCalmSheikhBtn != null) {
            voiceCalmSheikhBtn.setOnClickListener(v -> switchVoice(AsmaAllahData.VOICE_CALM_SHEIKH.id));
        }

        if (seekBar != null) {
            seekBar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener() {
                @Override
                public void onProgressChanged(SeekBar bar, int progress, boolean fromUser) {
                    if (!fromUser) return;
                    AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(currentVoiceId);
                    int durMs = Math.max(
                        1000,
                        MihrabAudioService.isAsmaServiceActive()
                            ? MihrabAudioService.getAsmaDurationMs()
                            : (int) Math.round(profile.expectedDurationSec * 1000.0)
                    );
                    int previewPosMs = (int) Math.round((progress / 1000.0) * durMs);
                    int previewName = AsmaAllahData.computeActiveNameNumber(previewPosMs, durMs, profile);
                    activeNameNumber = previewName;
                    inspectedNameNumber = previewName;
                    updateSpotlightCard(previewName);
                    updateTimeText(previewPosMs, durMs);
                    adapter.notifyDataSetChanged();
                }

                @Override
                public void onStartTrackingTouch(SeekBar bar) {
                    userSeeking = true;
                }

                @Override
                public void onStopTrackingTouch(SeekBar bar) {
                    userSeeking = false;
                    lastUserSeekAtMs = System.currentTimeMillis();
                    AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(currentVoiceId);
                    int durMs = Math.max(
                        1000,
                        MihrabAudioService.isAsmaServiceActive()
                            ? MihrabAudioService.getAsmaDurationMs()
                            : (int) Math.round(profile.expectedDurationSec * 1000.0)
                    );
                    int targetPosMs = (int) Math.round((bar.getProgress() / 1000.0) * durMs);
                    seekAudioToPositionMs(targetPosMs, false);
                }
            });
        }

        if (playPauseBtn != null) {
            playPauseBtn.setOnClickListener(v -> togglePlayPause());
        }

        if (stopBtn != null) {
            stopBtn.setOnClickListener(v -> {
                stopNativeAsmaAudio();
                finishSafely();
            });
        }

        if (openAppBtn != null) {
            openAppBtn.setOnClickListener(v -> {
                stopNativeAsmaAudio();
                try {
                    Intent launch = new Intent(this, MainActivity.class);
                    launch.setAction(Intent.ACTION_VIEW);
                    launch.putExtra("mihrab_shortcut_route", "quran");
                    launch.putExtra("mihrab_open_asma_voice", currentVoiceId);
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

    private void bindIntentData(Intent intent) {
        String voiceFromIntent = intent != null ? intent.getStringExtra("voice_id") : null;
        if (voiceFromIntent != null && !voiceFromIntent.isEmpty()) {
            currentVoiceId = AsmaAllahData.getVoiceProfile(voiceFromIntent).id;
        } else if (MihrabAudioService.isAsmaServiceActive()) {
            currentVoiceId = AsmaAllahData.getVoiceProfile(MihrabAudioService.getAsmaVoiceId()).id;
        }
        updateVoiceButtonsUi();
        syncUiFromServiceState(true);
    }

    private void switchVoice(String voiceId) {
        AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(voiceId);
        currentVoiceId = profile.id;
        activeNameNumber = 1;
        inspectedNameNumber = 1;
        lastAutoScrolledName = -1;
        lastUserSeekAtMs = System.currentTimeMillis();
        updateVoiceButtonsUi();
        updateSpotlightCard(1);
        adapter.notifyDataSetChanged();
        if (namesGridView != null) {
            namesGridView.setSelection(0);
        }

        Intent playIntent = new Intent(this, MihrabAudioService.class);
        playIntent.setAction(MihrabAudioService.ACTION_PLAY_ASMA_ALLAH);
        playIntent.putExtra("voice_id", profile.id);
        playIntent.putExtra("already_notified", true);
        playIntent.putExtra("use_fullscreen_intent", false);
        startAudioServiceCompat(playIntent);
    }

    private void togglePlayPause() {
        if (!MihrabAudioService.isAsmaServiceActive()) {
            Intent playIntent = new Intent(this, MihrabAudioService.class);
            playIntent.setAction(MihrabAudioService.ACTION_PLAY_ASMA_ALLAH);
            playIntent.putExtra("voice_id", currentVoiceId);
            playIntent.putExtra("already_notified", true);
            playIntent.putExtra("use_fullscreen_intent", false);
            startAudioServiceCompat(playIntent);
            return;
        }
        Intent toggleIntent = new Intent(this, MihrabAudioService.class);
        toggleIntent.setAction(MihrabAudioService.ACTION_TOGGLE_PAUSE_ASMA_ALLAH);
        startAudioServiceCompat(toggleIntent);
    }

    private void seekAudioToName(int nameNumber) {
        AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(currentVoiceId);
        int durMs = MihrabAudioService.isAsmaServiceActive()
            ? MihrabAudioService.getAsmaDurationMs()
            : (int) Math.round(profile.expectedDurationSec * 1000.0);
        int targetPosMs = AsmaAllahData.computeSeekPositionMs(nameNumber, durMs, profile);
        seekAudioToPositionMs(targetPosMs, true);
    }

    private void seekAudioToPositionMs(int targetPosMs, boolean resumeIfPaused) {
        if (!MihrabAudioService.isAsmaServiceActive()) {
            Intent playIntent = new Intent(this, MihrabAudioService.class);
            playIntent.setAction(MihrabAudioService.ACTION_PLAY_ASMA_ALLAH);
            playIntent.putExtra("voice_id", currentVoiceId);
            playIntent.putExtra("seek_position_ms", Math.max(0, targetPosMs));
            playIntent.putExtra("already_notified", true);
            playIntent.putExtra("use_fullscreen_intent", false);
            startAudioServiceCompat(playIntent);
            return;
        }
        Intent seekIntent = new Intent(this, MihrabAudioService.class);
        seekIntent.setAction(MihrabAudioService.ACTION_SEEK_ASMA_ALLAH);
        seekIntent.putExtra("seek_position_ms", Math.max(0, targetPosMs));
        seekIntent.putExtra("resume_if_paused", resumeIfPaused);
        startAudioServiceCompat(seekIntent);
    }

    private void startAudioServiceCompat(Intent serviceIntent) {
        try {
            ContextCompat.startForegroundService(this, serviceIntent);
        } catch (Throwable ignored) {
            try {
                startService(serviceIntent);
            } catch (Throwable ignoredFallback) {
                // ignore
            }
        }
    }

    private void stopNativeAsmaAudio() {
        try {
            Intent stopIntent = new Intent(this, MihrabAudioService.class);
            stopIntent.setAction(MihrabAudioService.ACTION_STOP);
            startService(stopIntent);
        } catch (Throwable ignored) {
            // ignore
        }
        PrayerNotificationHelper.cancelAsmaAllahNotification(this);
    }

    private void startPolling() {
        stopPolling();
        pollRunnable = new Runnable() {
            @Override
            public void run() {
                syncUiFromServiceState(false);
                uiHandler.postDelayed(this, POLL_INTERVAL_MS);
            }
        };
        uiHandler.post(pollRunnable);
    }

    private void stopPolling() {
        if (pollRunnable != null) {
            uiHandler.removeCallbacks(pollRunnable);
            pollRunnable = null;
        }
    }

    private void syncUiFromServiceState(boolean forceSpotlight) {
        if (userSeeking) return;

        boolean serviceActive = MihrabAudioService.isAsmaServiceActive();
        boolean playingNow = MihrabAudioService.isAsmaPlaying();

        if (serviceActive) {
            String serviceVoice = MihrabAudioService.getAsmaVoiceId();
            if (serviceVoice != null && !serviceVoice.isEmpty() && !serviceVoice.equals(currentVoiceId)) {
                currentVoiceId = serviceVoice;
                updateVoiceButtonsUi();
            }
        }

        AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(currentVoiceId);
        int durMs = serviceActive
            ? Math.max(1000, MihrabAudioService.getAsmaDurationMs())
            : (int) Math.round(profile.expectedDurationSec * 1000.0);
        int posMs = serviceActive ? Math.max(0, MihrabAudioService.getAsmaCurrentPositionMs()) : 0;

        if (System.currentTimeMillis() - lastUserSeekAtMs > 650L) {
            int computedName = serviceActive
                ? AsmaAllahData.computeActiveNameNumber(posMs, durMs, profile)
                : activeNameNumber;

            if (computedName != activeNameNumber || forceSpotlight) {
                activeNameNumber = computedName;
                inspectedNameNumber = computedName;
                updateSpotlightCard(computedName);
                adapter.notifyDataSetChanged();
                scrollGridToNameIfNeeded(computedName);
            }
        }

        if (seekBar != null && System.currentTimeMillis() - lastUserSeekAtMs > 450L) {
            int progress = durMs > 0 ? Math.max(0, Math.min(1000, (int) Math.round((posMs * 1000.0) / durMs))) : 0;
            seekBar.setProgress(progress);
        }
        updateTimeText(posMs, durMs);

        if (playPauseBtn != null) {
            playPauseBtn.setText(playingNow ? "إيقاف مؤقت" : "تشغيل");
        }
    }

    private void scrollGridToNameIfNeeded(int nameNumber) {
        if (namesGridView == null || nameNumber == lastAutoScrolledName) return;
        lastAutoScrolledName = nameNumber;
        final int targetPos = Math.max(0, Math.min(98, nameNumber - 1));
        namesGridView.post(() -> {
            try {
                int gridHeight = namesGridView.getHeight();
                int offset = gridHeight > 0 ? Math.max(40, gridHeight / 3) : 120;
                namesGridView.smoothScrollToPositionFromTop(targetPos, offset, 260);
            } catch (Throwable ignored) {
                try {
                    namesGridView.smoothScrollToPosition(targetPos);
                } catch (Throwable ignoredFallback) {
                    // ignore
                }
            }
        });
    }

    private void updateVoiceButtonsUi() {
        AsmaAllahData.VoiceProfile profile = AsmaAllahData.getVoiceProfile(currentVoiceId);
        if (voiceSubtitleView != null) {
            voiceSubtitleView.setText(profile.nameAr);
        }
        boolean isRadio = AsmaAllahData.VOICE_RADIO_TV.id.equals(profile.id);
        if (voiceRadioTvBtn != null) {
            voiceRadioTvBtn.setBackgroundResource(
                isRadio ? R.drawable.asma_voice_btn_active_bg : R.drawable.asma_voice_btn_bg
            );
            voiceRadioTvBtn.setTextColor(Color.parseColor(isRadio ? "#FBBF24" : "#CBD5E1"));
        }
        if (voiceCalmSheikhBtn != null) {
            voiceCalmSheikhBtn.setBackgroundResource(
                !isRadio ? R.drawable.asma_voice_btn_active_bg : R.drawable.asma_voice_btn_bg
            );
            voiceCalmSheikhBtn.setTextColor(Color.parseColor(!isRadio ? "#FBBF24" : "#CBD5E1"));
        }
    }

    private void updateSpotlightCard(int nameNumber) {
        AsmaAllahData.NameEntry entry = AsmaAllahData.getNameEntry(nameNumber);
        if (spotlightNameView != null) {
            spotlightNameView.setText(entry.name);
        }
        if (spotlightCounterView != null) {
            spotlightCounterView.setText(
                AsmaAllahData.toArabicDigits(entry.number) + " من ٩٩"
            );
        }
        if (spotlightMeaningView != null) {
            spotlightMeaningView.setText(entry.meaning);
        }
        if (spotlightDuaView != null) {
            spotlightDuaView.setText(entry.dua);
        }
    }

    private void updateTimeText(int posMs, int durMs) {
        if (timeTextView != null) {
            timeTextView.setText(
                AsmaAllahData.formatTimeMmSs(posMs) + " / " + AsmaAllahData.formatTimeMmSs(durMs)
            );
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

    private final class AsmaNamesAdapter extends BaseAdapter {
        private final LayoutInflater inflater = LayoutInflater.from(AsmaAllahAlarmActivity.this);

        @Override
        public int getCount() {
            return AsmaAllahData.NAMES.length;
        }

        @Override
        public AsmaAllahData.NameEntry getItem(int position) {
            return AsmaAllahData.NAMES[position];
        }

        @Override
        public long getItemId(int position) {
            return position + 1L;
        }

        @Override
        public View getView(int position, View convertView, ViewGroup parent) {
            ViewHolder holder;
            if (convertView == null) {
                convertView = inflater.inflate(R.layout.item_asma_allah_name, parent, false);
                holder = new ViewHolder();
                holder.container = convertView.findViewById(R.id.asma_item_container);
                holder.numberView = convertView.findViewById(R.id.asma_item_number);
                holder.nameView = convertView.findViewById(R.id.asma_item_name);
                convertView.setTag(holder);
            } else {
                holder = (ViewHolder) convertView.getTag();
            }

            AsmaAllahData.NameEntry entry = AsmaAllahData.NAMES[position];
            boolean isActive = entry.number == activeNameNumber;
            boolean isInspected = !isActive && entry.number == inspectedNameNumber;

            if (holder.numberView != null) {
                holder.numberView.setText(AsmaAllahData.toArabicDigits(entry.number));
                holder.numberView.setTextColor(
                    Color.parseColor(isActive ? "#FDE68A" : (isInspected ? "#F3D078" : "#94A3B8"))
                );
            }
            if (holder.nameView != null) {
                holder.nameView.setText(entry.name);
                holder.nameView.setTextColor(
                    Color.parseColor(isActive ? "#FBBF24" : (isInspected ? "#FDE68A" : "#F8FAFC"))
                );
            }
            if (holder.container != null) {
                if (isActive) {
                    holder.container.setBackgroundResource(R.drawable.asma_name_card_active_bg);
                } else if (isInspected) {
                    holder.container.setBackgroundResource(R.drawable.asma_name_card_inspected_bg);
                } else {
                    holder.container.setBackgroundResource(R.drawable.asma_name_card_bg);
                }
            }
            return convertView;
        }
    }

    private static final class ViewHolder {
        View container;
        TextView numberView;
        TextView nameView;
    }
}
