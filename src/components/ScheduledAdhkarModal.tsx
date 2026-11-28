import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Loader2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Square,
  Sunrise,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DAILY_ADHIKAR } from '../utils/islamicData';
import { DhikrItem, UserSettings } from '../types';
import {
  ActiveAudioType,
  AudioPlayerState,
  adhanPlayer,
  getAdhkarSourceLabel,
  resolveValidAdhkarReciterForPeriod,
} from '../utils/audioAdhan';
import { formatTime12Ar } from '../utils/duhaSunriseData';
import { toArabicDigits } from '../utils/khatmaData';

export interface ScheduledAdhkarModalState {
  period: 'morning' | 'evening';
  scheduledTime: string;
  isPreview?: boolean;
  autoplayBlocked?: boolean;
  quietMutedAutoPlay?: boolean;
}

interface ScheduledAdhkarModalProps {
  modalState: ScheduledAdhkarModalState | null;
  settings: UserSettings;
  onClose: () => void;
  onOpenFullAdhkarTab: (period: 'morning' | 'evening') => void;
}

function formatAudioSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '00:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ScheduledAdhkarModal: React.FC<ScheduledAdhkarModalProps> = ({
  modalState,
  settings,
  onClose,
  onOpenFullAdhkarTab,
}) => {
  const isOpen = Boolean(modalState);
  const period = modalState?.period ?? 'morning';
  const isMorning = period === 'morning';

  const reciterId = useMemo(
    () =>
      resolveValidAdhkarReciterForPeriod(
        isMorning
          ? settings.morningAdhkarReciter || settings.adhkarReciter
          : settings.eveningAdhkarReciter || settings.adhkarReciter,
        period,
        true
      ),
    [
      isMorning,
      period,
      settings.adhkarReciter,
      settings.eveningAdhkarReciter,
      settings.morningAdhkarReciter,
    ]
  );

  const reciterLabel = useMemo(() => getAdhkarSourceLabel(reciterId, period), [reciterId, period]);

  const adhkarItems = useMemo<DhikrItem[]>(
    () =>
      DAILY_ADHIKAR.filter(
        (item) => item.category === period || item.category === 'general'
      ),
    [period]
  );

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [playerState, setPlayerState] = useState<AudioPlayerState>(() => adhanPlayer.getState());
  const [activeAudioType, setActiveAudioType] = useState<ActiveAudioType>(() =>
    adhanPlayer.getActiveType()
  );
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; duration: number; pct: number }>({
    current: 0,
    duration: 0,
    pct: 0,
  });

  // Reset counters when modal opens or switches period
  useEffect(() => {
    if (!modalState) return;
    setCounts({});
    setAutoplayBlocked(Boolean(modalState.autoplayBlocked) || adhanPlayer.isAutoplayBlocked());
  }, [modalState?.period, modalState?.scheduledTime, modalState?.isPreview]);

  useEffect(() => {
    if (modalState?.autoplayBlocked) {
      setAutoplayBlocked(true);
    }
  }, [modalState?.autoplayBlocked]);

  // Subscribe to global audio player updates
  useEffect(() => {
    const unsub = adhanPlayer.subscribe({
      onStateChange: (st, type) => {
        setPlayerState(st);
        setActiveAudioType(type);
        if (st === 'playing' && type === 'adhkar') {
          setAutoplayBlocked(false);
        } else if (type === 'adhkar' && adhanPlayer.isAutoplayBlocked()) {
          setAutoplayBlocked(true);
        }
      },
      onProgress: (current, duration, pct) => {
        setProgress({ current, duration, pct });
      },
    });
    return unsub;
  }, []);

  // Strict stop-on-close + cleanup guarantee if unmounted while adhkar audio is active
  const handleCloseAndStopAudio = useCallback(() => {
    adhanPlayer.stop();
    setAutoplayBlocked(false);
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseAndStopAudio();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, handleCloseAndStopAudio]);

  useEffect(() => {
    return () => {
      if (adhanPlayer.getActiveType() === 'adhkar') {
        adhanPlayer.stop();
      }
    };
  }, []);

  const isAdhkarAudioActive = activeAudioType === 'adhkar';
  const isPlaying = isAdhkarAudioActive && playerState === 'playing';
  const isLoading = isAdhkarAudioActive && playerState === 'loading';
  const isPaused = isAdhkarAudioActive && playerState === 'paused';

  const handlePlayOrResume = async () => {
    await adhanPlayer.unlockAudio();
    if (isPaused && !autoplayBlocked) {
      const resumed = await adhanPlayer.resumeCurrentAudio();
      if (resumed === 'playing') {
        setAutoplayBlocked(false);
        return;
      }
    }
    const sampleTitle = isMorning ? 'أذكار الصباح المباركة' : 'أذكار المساء المباركة';
    const outcome = await adhanPlayer.playAdhkar(reciterId, sampleTitle, period);
    setAutoplayBlocked(outcome === 'blocked');
  };

  const handleRestartAudio = async () => {
    await adhanPlayer.unlockAudio();
    const sampleTitle = isMorning ? 'أذكار الصباح المباركة' : 'أذكار المساء المباركة';
    const outcome = await adhanPlayer.playAdhkar(reciterId, sampleTitle, period);
    setAutoplayBlocked(outcome === 'blocked');
  };

  const handlePauseAudio = () => {
    adhanPlayer.pauseCurrentAudio();
  };

  const handleStopAudioOnly = () => {
    adhanPlayer.stop();
    setAutoplayBlocked(false);
  };

  const handleIncrementDhikr = (item: DhikrItem) => {
    setCounts((prev) => {
      const current = prev[item.id] ?? 0;
      if (current >= item.count) return prev;
      return { ...prev, [item.id]: current + 1 };
    });
  };

  const handleResetSingle = (id: string) => {
    setCounts((prev) => ({ ...prev, [id]: 0 }));
  };

  const handleResetAll = () => {
    setCounts({});
  };

  const completedItemsCount = useMemo(
    () =>
      adhkarItems.filter((item) => (counts[item.id] ?? 0) >= item.count).length,
    [adhkarItems, counts]
  );

  const completionPercent =
    adhkarItems.length > 0 ? Math.round((completedItemsCount / adhkarItems.length) * 100) : 0;

  if (!modalState) return null;

  const statusText = isLoading
    ? 'جاري تحميل التلاوة الصوتية...'
    : isPlaying
      ? 'جاري تشغيل تلاوة الأذكار الآن'
      : autoplayBlocked
        ? 'المتصفح منع التشغيل التلقائي — اضغط زر التشغيل بالأسفل'
        : modalState.quietMutedAutoPlay
          ? 'التشغيل التلقائي صامت بسبب الوضع الهادئ — يمكنك التشغيل يدوياً'
          : isPaused
            ? 'التلاوة متوقفة مؤقتاً'
            : 'التلاوة متوقفة — اضغط للتشغيل';

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scheduled-adhkar-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleCloseAndStopAudio();
        }
      }}
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-md animate-in fade-in duration-150"
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-3xl border shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden"
        style={{
          background:
            'linear-gradient(155deg, var(--theme-card-from), var(--theme-card-via), var(--theme-card-to))',
          borderColor: 'var(--theme-card-border)',
          color: 'var(--theme-text-primary)',
        }}
      >
        {/* Top Modal Header */}
        <div
          className="px-4 sm:px-6 py-4 border-b flex items-start justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--theme-card-border)' }}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--theme-inner)',
                borderColor: 'var(--theme-card-border)',
                color: 'var(--theme-accent)',
              }}
            >
              {isMorning ? <Sunrise className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </div>
            <div className="min-w-0 space-y-1">
              <h2
                id="scheduled-adhkar-modal-title"
                className="font-amiri text-xl sm:text-2xl font-bold leading-snug"
                style={{ color: 'var(--theme-accent)' }}
              >
                {isMorning ? 'حان وقت أذكار الصباح' : 'حان وقت أذكار المساء'}
              </h2>
              <div
                className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs"
                style={{ color: 'var(--theme-text-secondary)' }}
              >
                <span className="tabular-nums font-semibold">
                  الموعد {formatTime12Ar(modalState.scheduledTime)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[220px] sm:max-w-none">{reciterLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {toArabicDigits(completedItemsCount)} / {toArabicDigits(adhkarItems.length)} مكتمل
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseAndStopAudio}
            aria-label="إغلاق وإيقاف الصوت"
            title="إغلاق وإيقاف الصوت"
            className="min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors shrink-0 hover:opacity-90"
            style={{
              backgroundColor: 'var(--theme-inner)',
              borderColor: 'var(--theme-card-border)',
              color: 'var(--theme-text-primary)',
            }}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio Player Control Bar */}
        <div
          className="px-4 sm:px-6 py-3.5 border-b space-y-3 shrink-0"
          style={{
            backgroundColor: 'var(--theme-inner)',
            borderColor: 'var(--theme-card-border)',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {isLoading ? (
                <Loader2
                  className="w-4 h-4 animate-spin shrink-0"
                  style={{ color: 'var(--theme-accent)' }}
                />
              ) : isPlaying ? (
                <Volume2
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--theme-secondary)' }}
                />
              ) : (
                <VolumeX
                  className="w-4 h-4 shrink-0"
                  style={{ color: autoplayBlocked ? '#fbbf24' : 'var(--theme-text-muted)' }}
                />
              )}
              <span
                className="text-xs sm:text-sm font-semibold leading-snug"
                style={{
                  color: autoplayBlocked ? 'var(--theme-accent)' : 'var(--theme-text-primary)',
                }}
              >
                {statusText}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isPlaying ? (
                <button
                  type="button"
                  onClick={handlePauseAudio}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <Pause className="w-4 h-4 fill-current shrink-0" />
                  <span>إيقاف مؤقت</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePlayOrResume}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors hover:bg-emerald-400 shadow-md whitespace-nowrap shrink-0"
                >
                  <Play className="w-4 h-4 fill-current shrink-0" />
                  <span>
                    {autoplayBlocked
                      ? 'تشغيل صوت الأذكار الآن'
                      : isPaused
                        ? 'استئناف التلاوة'
                        : 'تشغيل صوت الأذكار'}
                  </span>
                </button>
              )}

              {(isPlaying || isPaused || isLoading) && (
                <>
                  <button
                    type="button"
                    onClick={handleRestartAudio}
                    title="إعادة التلاوة من البداية"
                    aria-label="إعادة التلاوة من البداية"
                    className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: 'var(--theme-card-from)',
                      borderColor: 'var(--theme-card-border)',
                      color: 'var(--theme-text-primary)',
                    }}
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">إعادة</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStopAudioOnly}
                    title="إيقاف الصوت"
                    aria-label="إيقاف الصوت"
                    className="min-w-[44px] min-h-[44px] px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Square className="w-3.5 h-3.5 fill-current shrink-0" />
                    <span>إيقاف</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Interactive Audio Timeline */}
          <div className="flex items-center gap-3">
            <span
              className="text-[11px] font-mono tabular-nums shrink-0"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              {formatAudioSeconds(isAdhkarAudioActive ? progress.current : 0)}
            </span>
            <button
              type="button"
              aria-label="شريط تقدم التلاوة"
              onClick={(e) => {
                if (!isAdhkarAudioActive || progress.duration <= 0) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = (rect.right - e.clientX) / rect.width;
                adhanPlayer.seekCurrentAudio(ratio);
              }}
              className="flex-1 h-2 rounded-full overflow-hidden cursor-pointer"
              style={{ backgroundColor: 'rgba(148, 163, 184, 0.22)' }}
            >
              <div
                className="h-full bg-gradient-to-l from-amber-400 to-emerald-400 transition-[width] duration-150"
                style={{
                  width: `${isAdhkarAudioActive ? Math.max(0, Math.min(100, progress.pct)) : 0}%`,
                }}
              />
            </button>
            <span
              className="text-[11px] font-mono tabular-nums shrink-0"
              style={{ color: 'var(--theme-text-muted)' }}
            >
              {formatAudioSeconds(isAdhkarAudioActive ? progress.duration : 0)}
            </span>
          </div>
        </div>

        {/* Overall Adhkar Reading Progress Header */}
        <div
          className="px-4 sm:px-6 py-2.5 border-b flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--theme-card-border)' }}
        >
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <span
              className="text-xs font-bold whitespace-nowrap shrink-0"
              style={{ color: 'var(--theme-text-secondary)' }}
            >
              تقدم القراءة والتكرار
            </span>
            <div
              className="flex-1 h-1.5 rounded-full overflow-hidden max-w-xs"
              style={{ backgroundColor: 'rgba(148, 163, 184, 0.2)' }}
            >
              <div
                className="h-full bg-emerald-400 transition-[width] duration-200"
                style={{ width: `${completionPercent}%` }}
              />
            </div>
            <span
              className="text-xs font-bold tabular-nums shrink-0"
              style={{ color: 'var(--theme-accent)' }}
            >
              {toArabicDigits(completionPercent)}%
            </span>
          </div>

          <button
            type="button"
            onClick={handleResetAll}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            style={{
              backgroundColor: 'var(--theme-inner)',
              borderColor: 'var(--theme-card-border)',
              color: 'var(--theme-text-secondary)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>تصفير الكل</span>
          </button>
        </div>

        {/* Scrollable Adhkar Cards List with Repetition Counters */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3">
          {adhkarItems.map((item, idx) => {
            const currentCount = counts[item.id] ?? 0;
            const isDone = currentCount >= item.count;
            const remaining = Math.max(0, item.count - currentCount);

            return (
              <div
                key={item.id}
                onClick={() => handleIncrementDhikr(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleIncrementDhikr(item);
                  }
                }}
                className="w-full text-right rounded-2xl border p-4 transition-colors duration-150 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                style={{
                  backgroundColor: isDone ? 'var(--theme-status-bg)' : 'var(--theme-inner)',
                  borderColor: isDone ? 'var(--theme-status-border)' : 'var(--theme-card-border)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div
                      className="text-[11px] font-semibold flex items-center gap-1.5"
                      style={{ color: 'var(--theme-text-muted)' }}
                    >
                      <span className="tabular-nums">#{toArabicDigits(idx + 1)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {item.category === 'morning'
                          ? 'الصباح'
                          : item.category === 'evening'
                            ? 'المساء'
                            : 'الصباح والمساء'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        التكرار: {toArabicDigits(item.count)}
                      </span>
                    </div>

                    <p
                      className="font-amiri text-lg sm:text-xl leading-[1.95]"
                      style={{ color: 'var(--theme-text-primary)' }}
                    >
                      {item.text}
                    </p>

                    {item.virtue && (
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: 'var(--theme-text-secondary)' }}
                      >
                        {item.virtue}
                      </p>
                    )}
                  </div>
                </div>

                {/* Repetition Counter Controls */}
                <div
                  className="mt-3 pt-3 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: 'var(--theme-card-border)' }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm tabular-nums flex items-center gap-2 transition-colors whitespace-nowrap ${
                        isDone
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-amber-500/15 border border-amber-400/50 text-amber-300'
                      }`}
                      style={
                        isDone
                          ? undefined
                          : { color: 'var(--theme-accent)', borderColor: 'var(--theme-card-border)' }
                      }
                    >
                      {isDone ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>مكتمل ({toArabicDigits(item.count)})</span>
                        </>
                      ) : (
                        <span>
                          اضغط للعد · المتبقي {toArabicDigits(remaining)} من {toArabicDigits(item.count)}
                        </span>
                      )}
                    </span>
                  </div>

                  {currentCount > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleResetSingle(item.id);
                      }}
                      aria-label="إعادة عداد هذا الذكر"
                      title="إعادة عداد هذا الذكر"
                      className="min-w-[44px] min-h-[44px] px-3 rounded-xl border flex items-center justify-center transition-colors shrink-0"
                      style={{
                        backgroundColor: 'var(--theme-card-from)',
                        borderColor: 'var(--theme-card-border)',
                        color: 'var(--theme-text-secondary)',
                      }}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sticky Bottom Footer Actions */}
        <div
          className="px-4 sm:px-6 py-3.5 border-t flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0"
          style={{
            backgroundColor: 'var(--theme-inner)',
            borderColor: 'var(--theme-card-border)',
          }}
        >
          <button
            type="button"
            onClick={() => {
              adhanPlayer.stop();
              setAutoplayBlocked(false);
              onOpenFullAdhkarTab(period);
            }}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            style={{
              backgroundColor: 'var(--theme-card-from)',
              borderColor: 'var(--theme-card-border)',
              color: 'var(--theme-text-primary)',
            }}
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>فتح صفحة الأذكار الكاملة</span>
          </button>

          <button
            type="button"
            onClick={handleCloseAndStopAudio}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-md whitespace-nowrap"
          >
            <X className="w-4 h-4 shrink-0" />
            <span>إغلاق وإيقاف الصوت</span>
          </button>
        </div>
      </div>
    </div>
  );
};
