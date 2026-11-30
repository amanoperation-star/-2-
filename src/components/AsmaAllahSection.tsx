import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  ChevronLeft,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  Play,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { UserSettings } from '../types';
import {
  ASMA_ALLAH_VOICES,
  AsmaAllahVoiceModeOption,
  AsmaAllahVoiceProfile,
  AudioPlayerState,
  adhanPlayer,
  getAsmaAllahVoiceProfile,
  normalizeAsmaAllahVoiceMode,
} from '../utils/audioAdhan';
import { ALL_99_NAMES_OF_ALLAH } from '../utils/khazainAlNoorData';
import { toArabicDigits } from '../utils/khatmaData';
import { isNativeAndroidApp, testNativeBackgroundAlarm } from '../utils/nativeAndroidBridge';
import { formatQuietTime12Ar } from '../utils/periodicQuietHours';

interface AsmaAllahSectionProps {
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  onOpenAsmaAllahModal: (options?: {
    autoPlay?: boolean;
    voiceMode?: AsmaAllahVoiceModeOption;
  }) => void;
  scheduleSummaryAr?: string;
  onNavigateHome?: () => void;
}

export const AsmaAllahSection: React.FC<AsmaAllahSectionProps> = ({
  settings,
  onUpdateSettings,
  onOpenAsmaAllahModal,
  scheduleSummaryAr,
  onNavigateHome,
}) => {
  const [playerState, setPlayerState] = useState<AudioPlayerState>(() => adhanPlayer.getState());
  const [activeAudioType, setActiveAudioType] = useState<string>(() => adhanPlayer.getActiveType());
  const [previewingAsmaId, setPreviewingAsmaId] = useState<string | null>(null);
  const [asmaErrorMsg, setAsmaErrorMsg] = useState<string | null>(null);

  const [featuredIndex, setFeaturedIndex] = useState<number>(() => {
    const now = new Date();
    const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
    return daySeed % ALL_99_NAMES_OF_ALLAH.length;
  });

  const asmaEnabled = settings.asmaAllahEnabled ?? true;
  const scheduleMode: 'daily' | 'interval' =
    settings.asmaAllahScheduleMode === 'interval' ? 'interval' : 'daily';
  const dailyTime = settings.asmaAllahDailyTime || '08:00';
  const intervalHours: 2 | 3 | 4 | 6 | 12 = settings.asmaAllahIntervalHours ?? 4;
  const voiceMode = normalizeAsmaAllahVoiceMode(settings.asmaAllahVoiceMode);
  const respectQuietHours = settings.asmaAllahRespectQuietHours ?? true;
  const quietStart = settings.periodicQuietStart || '23:00';
  const quietEnd = settings.periodicQuietEnd || '06:00';

  const activeVoiceLabel = useMemo(() => {
    if (voiceMode === 'rotate') {
      return 'تبديل تلقائي (الإذاعة والتلفزيون والشيخ الهادئ)';
    }
    return getAsmaAllahVoiceProfile(voiceMode).nameAr;
  }, [voiceMode]);

  const featuredEntry = ALL_99_NAMES_OF_ALLAH[featuredIndex] ?? ALL_99_NAMES_OF_ALLAH[0];

  useEffect(() => {
    const unsub = adhanPlayer.subscribe({
      onStateChange: (st, type) => {
        setPlayerState(st);
        setActiveAudioType(type);
        if ((st !== 'playing' && st !== 'loading') || type !== 'asma_allah') {
          setPreviewingAsmaId(null);
        }
        if (st === 'playing' || st === 'idle') {
          if (type === 'asma_allah' || st === 'idle') {
            setAsmaErrorMsg(null);
          }
        }
      },
      onError: (msg, _isFatal, type) => {
        const errType = type ?? adhanPlayer.getActiveType();
        if (errType === 'asma_allah') {
          setAsmaErrorMsg(msg);
        }
      },
    });
    return () => unsub();
  }, []);

  const handleToggleAsmaPreview = (voiceIdOrMode: AsmaAllahVoiceModeOption) => {
    setAsmaErrorMsg(null);
    if (
      (playerState === 'playing' || playerState === 'loading') &&
      activeAudioType === 'asma_allah' &&
      previewingAsmaId === voiceIdOrMode
    ) {
      adhanPlayer.stopAsmaAllah();
      setPreviewingAsmaId(null);
      return;
    }

    setPreviewingAsmaId(voiceIdOrMode);
    void adhanPlayer.playAsmaAllah(voiceIdOrMode, { isAutoTrigger: false });
  };

  return (
    <section
      dir="rtl"
      aria-label="أسماء الله الحسنى"
      className="theme-keep-light max-w-5xl mx-auto space-y-5 text-right"
      style={{ fontFamily: "'Cairo', sans-serif" }}
    >
      {/* Top Hero Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#08261C] via-[#041610] to-[#03100B] border border-[#CFA632]/45 p-5 sm:p-6 shadow-[0_18px_48px_rgba(0,0,0,0.45)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#0B2D21] border border-[#F6D884]/45 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-[#F6D884]" />
              </div>
              <div className="min-w-0">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#F6D884] font-amiri leading-tight">
                  أسماء الله الحسنى
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-0.5 tabular-nums">
                  <span>٩٩ اسماً</span>
                  <span aria-hidden="true">·</span>
                  <span className={asmaEnabled ? 'text-[#34D399] font-semibold' : 'text-slate-400'}>
                    {scheduleSummaryAr ||
                      (asmaEnabled
                        ? scheduleMode === 'interval'
                          ? `كل ${toArabicDigits(intervalHours)} ساعات`
                          : `يومياً ${formatQuietTime12Ar(dailyTime)}`
                        : 'التشغيل التلقائي متوقف')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#F6D884]/90 truncate max-w-[260px]">
                    {activeVoiceLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {onNavigateHome && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#071E17] border border-[#CFA632]/40 hover:border-[#F6D884] text-[#F6D884] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start transition-colors"
            >
              <Home className="w-4 h-4 shrink-0" />
              <span>العودة للمواقيت</span>
            </button>
          )}
        </div>

        {/* Primary Action Bar */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              onOpenAsmaAllahModal({
                autoPlay: true,
                voiceMode,
              })
            }
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#F6D884] via-[#CFA632] to-[#34D399] hover:brightness-105 text-[#04120D] text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(207,166,50,0.28)] whitespace-nowrap shrink-0 transition-all active:scale-[0.98]"
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span>فتح نافذة الأسماء الـ ٩٩ والاستماع الآن</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onOpenAsmaAllahModal({
                autoPlay: false,
                voiceMode,
              })
            }
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#071E17] border border-[#CFA632]/50 hover:border-[#F6D884] text-[#F6D884] text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>تصفّح المعاني والأدعية</span>
          </button>

          {isNativeAndroidApp() && (
            <button
              type="button"
              onClick={() => {
                void testNativeBackgroundAlarm('asma_allah');
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0B2D21] border border-[#34D399]/50 hover:border-[#34D399] text-[#34D399] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <BellRing className="w-4 h-4 shrink-0" />
              <span>تجربة النافذة على شاشة القفل</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Contemplation Card for One Name at a Time */}
      <div className="rounded-3xl bg-[#04150F]/95 border border-[#CFA632]/35 p-5 space-y-3 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#34D399] tabular-nums">
            تدبّر اسم من أسماء الله · الاسم {toArabicDigits(featuredEntry.number)} من ٩٩
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setFeaturedIndex(
                  (prev) => (prev - 1 + ALL_99_NAMES_OF_ALLAH.length) % ALL_99_NAMES_OF_ALLAH.length
                )
              }
              aria-label="الاسم السابق"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#071E17] border border-[#CFA632]/35 hover:border-[#F6D884] text-[#F6D884] flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setFeaturedIndex((prev) => (prev + 1) % ALL_99_NAMES_OF_ALLAH.length)
              }
              aria-label="الاسم التالي"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#071E17] border border-[#CFA632]/35 hover:border-[#F6D884] text-[#F6D884] flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-2xl sm:text-3xl font-bold text-[#F6D884] font-amiri">
            {featuredEntry.name}
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{featuredEntry.meaning}</p>
          <p className="text-xs sm:text-sm text-[#34D399] leading-relaxed font-amiri pt-1">
            {featuredEntry.dua}
          </p>
        </div>
      </div>

      {/* Scheduled Asma ul Husna Synchronized Window Controls (Moved from Settings) */}
      <div className="p-5 rounded-3xl bg-[#03201a]/90 border border-[#e5b869]/35 space-y-4 shadow-lg">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2 text-[#fbbf24] font-bold text-base sm:text-lg font-amiri">
            <Sparkles className="w-5 h-5 text-[#fbbf24] shrink-0" />
            <h3>نافذة أسماء الله الحسنى المجدولة (الإذاعة والتلفزيون والشيخ الهادئ)</h3>
          </div>
          <span className="text-xs text-slate-400">تُحفظ التغييرات تلقائياً وفورياً</span>
        </div>

        {asmaErrorMsg && (
          <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-500/40 text-amber-200 text-xs text-right">
            {asmaErrorMsg}
          </div>
        )}

        {/* Enable / Disable Asma ul Husna Scheduler */}
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#041814] border border-[#e5b869]/25">
          <div className="text-right">
            <span className="text-xs sm:text-sm text-slate-100 font-bold block">
              تفعيل التشغيل التلقائي لأسماء الله الحسنى مع نافذة الأسماء الـ ٩٩
            </span>
            <span className="text-[11px] text-slate-400">
              تفتح نافذة تعرِض الأسماء الحسنى الـ ٩٩ متزامنةً مع الصوت داخل التطبيق وفوق شاشة الهاتف عند حلول الموعد
            </span>
          </div>
          <label className="relative inline-flex items-center cursor-pointer shrink-0 min-h-[44px] px-1">
            <input
              type="checkbox"
              checked={asmaEnabled}
              onChange={(e) => {
                onUpdateSettings({ asmaAllahEnabled: e.target.checked });
              }}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:start-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-[#fbbf24] peer-checked:to-emerald-500"></div>
          </label>
        </div>

        {/* Schedule Mode: Daily Specific Time OR Repeating Periodic Interval */}
        <div className="p-3.5 rounded-xl bg-[#041814] border border-[#e5b869]/25 space-y-3">
          <div className="text-xs font-bold text-[#e5b869] text-right flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span>تحديد موعد التشغيل:</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onUpdateSettings({ asmaAllahScheduleMode: 'daily' })}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                scheduleMode === 'daily'
                  ? 'bg-[#fbbf24]/20 border-[#fbbf24] text-[#fbbf24] ring-1 ring-[#fbbf24]/30'
                  : 'bg-[#02120e] border-[#e5b869]/25 text-slate-300 hover:border-[#e5b869]/60'
              }`}
            >
              وقت يومي محدد
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ asmaAllahScheduleMode: 'interval' })}
              className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                scheduleMode === 'interval'
                  ? 'bg-[#fbbf24]/20 border-[#fbbf24] text-[#fbbf24] ring-1 ring-[#fbbf24]/30'
                  : 'bg-[#02120e] border-[#e5b869]/25 text-slate-300 hover:border-[#e5b869]/60'
              }`}
            >
              تكرار دوري كل ساعات
            </button>
          </div>

          {scheduleMode === 'daily' ? (
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#02120e] border border-[#e5b869]/20">
              <div className="text-right">
                <div className="text-xs font-bold text-white">الساعة المحددة يومياً</div>
                <div className="text-[11px] text-emerald-300 tabular-nums">
                  تفتح النافذة تلقائياً الساعة {formatQuietTime12Ar(dailyTime)}
                </div>
              </div>
              <input
                type="time"
                dir="ltr"
                value={dailyTime}
                onChange={(e) => {
                  const val = e.target.value || '08:00';
                  onUpdateSettings({ asmaAllahDailyTime: val });
                }}
                className="min-h-[44px] bg-[#06261f] border border-[#e5b869]/40 rounded-lg px-3 py-2 text-sm font-mono font-bold text-[#fbbf24] tabular-nums focus:outline-none focus:border-[#fbbf24]"
              />
            </div>
          ) : (
            <div className="space-y-2 pt-1">
              <div className="text-xs text-slate-300 text-right">التكرار التلقائي كل:</div>
              <div className="grid grid-cols-5 gap-2">
                {([2, 3, 4, 6, 12] as const).map((hrs) => {
                  const active = intervalHours === hrs;
                  return (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => onUpdateSettings({ asmaAllahIntervalHours: hrs })}
                      className={`min-h-[44px] py-2 rounded-xl border text-xs font-bold tabular-nums transition-all ${
                        active
                          ? 'bg-[#fbbf24]/20 border-[#fbbf24] text-[#fbbf24]'
                          : 'bg-[#02120e] border-[#e5b869]/25 text-slate-300 hover:border-[#e5b869]/60'
                      }`}
                    >
                      {toArabicDigits(hrs)} س
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Respect Periodic Quiet Hours */}
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#e5b869]/15">
            <div className="text-right">
              <div className="text-xs font-bold text-slate-200 tabular-nums">
                احترام ساعات الهدوء الليلية ({formatQuietTime12Ar(quietStart)} –{' '}
                {formatQuietTime12Ar(quietEnd)})
              </div>
              <div className="text-[11px] text-slate-400">
                لا يُشغّل صوت أسماء الله الحسنى أثناء ساعات النوم المحددة
              </div>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0 min-h-[44px] px-1">
              <input
                type="checkbox"
                checked={respectQuietHours}
                onChange={(e) => {
                  onUpdateSettings({ asmaAllahRespectQuietHours: e.target.checked });
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-1/2 after:-translate-y-1/2 after:start-[6px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-gradient-to-r peer-checked:from-[#fbbf24] peer-checked:to-emerald-500"></div>
            </label>
          </div>
        </div>

        {/* Asma ul Husna Voice Selection */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#e5b869] text-right">
            اختيار الصوت المفضل لأسماء الله الحسنى:
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ asmaAllahVoiceMode: 'rotate' })}
            className={`w-full min-h-[56px] p-3.5 rounded-2xl border text-right transition-all flex items-center justify-between gap-3 ${
              voiceMode === 'rotate'
                ? 'bg-gradient-to-br from-[#073f34] to-[#03221c] border-[#fbbf24] ring-2 ring-[#e5b869]/40'
                : 'bg-[#041814]/90 border-[#e5b869]/20 hover:border-[#e5b869]/50'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  voiceMode === 'rotate'
                    ? 'border-[#fbbf24] bg-[#fbbf24]/25'
                    : 'border-slate-600'
                }`}
              >
                {voiceMode === 'rotate' && (
                  <span className="w-2 h-2 rounded-full bg-[#fbbf24]" />
                )}
              </span>
              <div className="flex-1 text-right min-w-0">
                <div className="text-sm font-bold text-white font-amiri">
                  التبديل التلقائي بين تسجيل الإذاعة والتلفزيون والشيخ الهادئ
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  يجمع بين الأصالة الكلاسيكية لإذاعة وتلفزيون مصر وصوت الشيخ مشاري العفاسي الهادئ
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#fbbf24]/20 border border-[#fbbf24]/40 text-[#fbbf24] text-[11px] font-bold shrink-0">
              تبديل تلقائي
            </span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ASMA_ALLAH_VOICES.map((voice: AsmaAllahVoiceProfile) => {
              const isSelected = voiceMode === voice.id;
              const isThisPlaying =
                playerState === 'playing' &&
                activeAudioType === 'asma_allah' &&
                previewingAsmaId === voice.id;
              const isThisLoading =
                playerState === 'loading' &&
                activeAudioType === 'asma_allah' &&
                previewingAsmaId === voice.id;
              return (
                <div
                  key={voice.id}
                  onClick={() => onUpdateSettings({ asmaAllahVoiceMode: voice.id })}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onUpdateSettings({ asmaAllahVoiceMode: voice.id });
                    }
                  }}
                  className={`min-h-[60px] p-3 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-gradient-to-br from-[#073f34] to-[#03221c] border-[#fbbf24] ring-1 ring-[#e5b869]/40'
                      : 'bg-[#041814]/90 border-[#e5b869]/20 hover:border-[#e5b869]/50'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-[#fbbf24] bg-[#fbbf24]/25' : 'border-slate-600'
                      }`}
                    >
                      {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-[#fbbf24]" />}
                    </span>
                    <div className="flex-1 min-w-0 text-right">
                      <div className="text-xs font-bold text-white truncate">{voice.nameAr}</div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {voice.styleAr}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleAsmaPreview(voice.id);
                    }}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 shrink-0 transition-all ${
                      isThisPlaying || isThisLoading
                        ? 'bg-[#fbbf24] text-slate-950 border-[#fbbf24]'
                        : 'bg-[#031914] text-[#fbbf24] border-[#e5b869]/35 hover:border-[#fbbf24]'
                    }`}
                  >
                    {isThisLoading ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin" />
                        <span>تحضير...</span>
                      </>
                    ) : isThisPlaying ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>استماع</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
