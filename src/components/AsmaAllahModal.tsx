import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Heart,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALL_99_NAMES_OF_ALLAH,
  AllahNameEntry,
} from '../utils/khazainAlNoorData';
import {
  AsmaAllahVoiceModeOption,
  AsmaAllahVoiceProfile,
  AudioPlayerState,
  adhanPlayer,
  computeAsmaNameTimeWindowSec,
  getAsmaAllahVoiceProfile,
  getAvailableAsmaAllahVoices,
} from '../utils/audioAdhan';
import { toArabicDigits } from '../utils/khatmaData';

interface AsmaAllahModalProps {
  isOpen: boolean;
  onClose: () => void;
  voiceMode: AsmaAllahVoiceModeOption;
  autoPlayOnOpen?: boolean;
  initialVoiceId?: AsmaAllahVoiceProfile['id'] | string;
  volume?: number;
  scheduleSummaryAr?: string;
}

type ListFilterMode = 'all' | 'favorites';
type ToastTone = 'info' | 'warning' | 'error';

interface ToastBarMessage {
  id: number;
  text: string;
  tone: ToastTone;
}

const ASMA_FAVORITES_STORAGE_KEY = 'mihrab_asma_favorites_v1';

function readStoredFavorites(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(ASMA_FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((n) => Number(n))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 99);
  } catch {
    return [];
  }
}

function writeStoredFavorites(favorites: number[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ASMA_FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  } catch {
    // Ignore storage quota errors
  }
}

function formatDurationMMSS(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AsmaAllahModal: React.FC<AsmaAllahModalProps> = ({
  isOpen,
  onClose,
  voiceMode,
  autoPlayOnOpen = false,
  initialVoiceId,
  volume = 0.92,
  scheduleSummaryAr,
}) => {
  const availableVoices = useMemo(() => getAvailableAsmaAllahVoices(), []);

  const [playerState, setPlayerState] = useState<AudioPlayerState>(() => adhanPlayer.getState());
  const [activeType, setActiveType] = useState(() => adhanPlayer.getActiveType());
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(() => {
    const initial = availableVoices[0];
    return initial?.expectedDurationSec || 202.2;
  });
  const [activeNameNumber, setActiveNameNumber] = useState<number>(1);
  const [inspectedNameNumber, setInspectedNameNumber] = useState<number | null>(null);
  const [activeProfile, setActiveProfile] = useState<AsmaAllahVoiceProfile>(() => {
    if (initialVoiceId) return getAsmaAllahVoiceProfile(initialVoiceId);
    return adhanPlayer.getCurrentAsmaProfile();
  });
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [fallbackToneActive, setFallbackToneActive] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [listFilter, setListFilter] = useState<ListFilterMode>('all');
  const [repeatSingleName, setRepeatSingleName] = useState<boolean>(false);
  const [repeatTargetName, setRepeatTargetName] = useState<number>(1);
  const [favorites, setFavorites] = useState<number[]>(() => readStoredFavorites());
  const [toastBar, setToastBar] = useState<ToastBarMessage | null>(null);

  const itemRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const lastAutoScrolledRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const lastLoopSeekMsRef = useRef<number>(0);
  const repeatSingleNameRef = useRef<boolean>(false);
  const repeatTargetNameRef = useRef<number>(1);

  repeatSingleNameRef.current = repeatSingleName;
  repeatTargetNameRef.current = repeatTargetName;

  const isPlayingThis = activeType === 'asma_allah' && playerState === 'playing';
  const isLoadingThis = activeType === 'asma_allah' && playerState === 'loading';
  const isPausedThis = activeType === 'asma_allah' && playerState === 'paused';

  const showToastBar = useCallback((text: string, tone: ToastTone = 'info') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    const id = Date.now();
    setToastBar({ id, text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToastBar((prev) => (prev?.id === id ? null : prev));
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const unsub = adhanPlayer.subscribe({
      onStateChange: (st, type) => {
        setPlayerState(st);
        setActiveType(type);
        if (type === 'asma_allah') {
          setActiveProfile(adhanPlayer.getCurrentAsmaProfile());
          if (st === 'playing') {
            setAutoplayBlocked(false);
            setFallbackToneActive(false);
          }
        }
      },
      onAsmaProgress: (cur, dur, nameNum, profile) => {
        setCurrentTime(cur);
        setDuration(dur);
        setActiveProfile(profile);

        if (repeatSingleNameRef.current) {
          const targetNum = repeatTargetNameRef.current;
          const windowSec = computeAsmaNameTimeWindowSec(
            targetNum,
            dur,
            profile.introOffsetSec,
            profile.outroOffsetSec
          );
          const nowMs = Date.now();
          if (
            (cur >= windowSec.endSec - 0.12 || cur < windowSec.startSec - 0.8) &&
            nowMs - lastLoopSeekMsRef.current > 450
          ) {
            lastLoopSeekMsRef.current = nowMs;
            adhanPlayer.seekAsmaAllahToName(targetNum);
            setActiveNameNumber(targetNum);
            return;
          }
          setActiveNameNumber(targetNum);
          return;
        }

        setActiveNameNumber(nameNum);
      },
      onError: (msg, _isFatal, type) => {
        if (type === 'asma_allah') {
          showToastBar(msg, 'error');
        }
      },
      onAsmaEnded: () => {
        if (repeatSingleNameRef.current) {
          const targetNum = repeatTargetNameRef.current;
          void adhanPlayer.playAsmaAllah(adhanPlayer.getCurrentAsmaProfile().id, {
            isAutoTrigger: false,
            volume,
            startNameNumber: targetNum,
          });
          return;
        }
        setCurrentTime(0);
      },
    });
    return () => unsub();
  }, [showToastBar, volume]);

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setInspectedNameNumber(null);
    setFallbackToneActive(false);
    setToastBar(null);

    const alreadyActive =
      adhanPlayer.getActiveType() === 'asma_allah' &&
      (adhanPlayer.getState() === 'playing' || adhanPlayer.getState() === 'loading');

    if (alreadyActive) {
      const snap = adhanPlayer.getAsmaPlaybackSnapshot();
      setCurrentTime(snap.currentTime);
      setDuration(snap.duration);
      setActiveNameNumber(snap.activeNameNumber);
      setRepeatTargetName(snap.activeNameNumber);
      setActiveProfile(snap.profile);
      return;
    }

    const chosenVoice = initialVoiceId || voiceMode;
    if (autoPlayOnOpen) {
      void adhanPlayer
        .playAsmaAllah(chosenVoice, { isAutoTrigger: false, volume })
        .then((res) => {
          setActiveProfile(res.profile);
          setDuration(res.profile.expectedDurationSec);
          if (res.status === 'blocked') {
            setAutoplayBlocked(true);
          } else if (res.status === 'fallback_tone') {
            setFallbackToneActive(true);
            showToastBar(
              'تعذّر تشغيل المصدر الصوتي المرتبط؛ تم تشغيل نغمة Web Audio كبديل أخير',
              'warning'
            );
          } else if (res.status === 'error') {
            showToastBar('تعذّر تشغيل الصوت تلقائياً — اضغط زر التشغيل للمتابعة.', 'error');
          }
        });
    } else {
      const previewProfile =
        chosenVoice === 'rotate'
          ? availableVoices[0] || getAsmaAllahVoiceProfile(undefined)
          : getAsmaAllahVoiceProfile(chosenVoice);
      setActiveProfile(previewProfile);
      setDuration(previewProfile.expectedDurationSec);
      setCurrentTime(0);
      setActiveNameNumber(1);
      setRepeatTargetName(1);
    }
  }, [isOpen, autoPlayOnOpen, initialVoiceId, voiceMode, volume, availableVoices, showToastBar]);

  useEffect(() => {
    if (!isOpen || searchQuery.trim().length > 0 || listFilter === 'favorites') return;
    if (!isPlayingThis && !isPausedThis) return;
    if (lastAutoScrolledRef.current === activeNameNumber) return;
    lastAutoScrolledRef.current = activeNameNumber;
    const node = itemRefs.current[activeNameNumber];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeNameNumber, isOpen, isPlayingThis, isPausedThis, searchQuery, listFilter]);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const filteredNames = useMemo(() => {
    const q = searchQuery.trim();
    return ALL_99_NAMES_OF_ALLAH.filter((item) => {
      if (listFilter === 'favorites' && !favoriteSet.has(item.number)) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.includes(q) ||
        item.meaning.includes(q) ||
        item.dua.includes(q) ||
        String(item.number) === q ||
        toArabicDigits(item.number) === q
      );
    });
  }, [searchQuery, listFilter, favoriteSet]);

  const displayedNumber = inspectedNameNumber ?? activeNameNumber;
  const displayedEntry: AllahNameEntry = useMemo(
    () =>
      ALL_99_NAMES_OF_ALLAH.find((item) => item.number === displayedNumber) ||
      ALL_99_NAMES_OF_ALLAH[0],
    [displayedNumber]
  );

  const isDisplayedFavorite = favoriteSet.has(displayedEntry.number);
  const progressRatio = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  if (!isOpen) return null;

  const handleSelectVoice = async (targetVoiceId: AsmaAllahVoiceProfile['id']) => {
    const targetVoice = availableVoices.find((v) => v.id === targetVoiceId);
    if (!targetVoice) {
      showToastBar('هذا المصدر الصوتي غير متاح داخل التطبيق حالياً', 'warning');
      return;
    }

    setAutoplayBlocked(false);
    setFallbackToneActive(false);
    setActiveProfile(targetVoice);
    setDuration(targetVoice.expectedDurationSec);

    const preserveName = repeatSingleName ? repeatTargetName : inspectedNameNumber ?? activeNameNumber;
    const shouldResumeFromCurrent =
      (isPlayingThis || isPausedThis || preserveName > 1) && preserveName >= 1 && preserveName <= 99;

    const res = await adhanPlayer.playAsmaAllah(targetVoice.id, {
      isAutoTrigger: false,
      volume,
      startNameNumber: shouldResumeFromCurrent ? preserveName : undefined,
    });
    setActiveProfile(res.profile);

    if (res.status === 'playing') {
      showToastBar(`تم التبديل إلى: ${res.profile.shortNameAr || res.profile.nameAr}`, 'info');
    } else if (res.status === 'blocked') {
      setAutoplayBlocked(true);
    } else if (res.status === 'fallback_tone') {
      setFallbackToneActive(true);
      showToastBar(
        'تعذّر تشغيل المصدر الصوتي؛ تم تشغيل نغمة Web Audio كبديل أخير',
        'warning'
      );
    } else if (res.status === 'error') {
      showToastBar('تعذّر تشغيل المصدر الصوتي المحدد', 'error');
    }
  };

  const handleCycleNextVoice = async () => {
    if (availableVoices.length === 0) {
      const played = adhanPlayer.playAsmaFallbackTone(volume);
      setFallbackToneActive(played);
      showToastBar(
        played
          ? 'لا تتوفر مصادر صوتية مرتبطة؛ تم تشغيل نغمة Web Audio كبديل أخير'
          : 'لا تتوفر مصادر صوتية متاحة داخل التطبيق',
        'warning'
      );
      return;
    }

    if (availableVoices.length === 1) {
      showToastBar('لا يتوفر مصدر صوتي بديل حالياً داخل التطبيق', 'warning');
      return;
    }

    const currentIdx = availableVoices.findIndex((v) => v.id === activeProfile.id);
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % availableVoices.length : 0;
    const nextVoice = availableVoices[nextIdx];
    await handleSelectVoice(nextVoice.id);
  };

  const handleTogglePlayPause = async () => {
    setFallbackToneActive(false);

    if (availableVoices.length === 0) {
      const played = adhanPlayer.playAsmaFallbackTone(volume);
      setFallbackToneActive(played);
      showToastBar(
        played
          ? 'لا يتوفر مصدر صوتي مرتبط؛ تم تشغيل نغمة Web Audio كبديل أخير'
          : 'تعذّر تشغيل الصوت لعدم توفر مصدر صوتي',
        'warning'
      );
      return;
    }

    if (isPlayingThis) {
      adhanPlayer.pauseAsmaAllah();
      return;
    }

    if (isPausedThis && !autoplayBlocked) {
      const outcome = await adhanPlayer.resumeAsmaAllah();
      if (outcome === 'blocked') {
        setAutoplayBlocked(true);
      } else if (outcome === 'fallback_tone') {
        setFallbackToneActive(true);
        showToastBar(
          'تعذّر استئناف المصدر الصوتي؛ تم تشغيل نغمة Web Audio كبديل أخير',
          'warning'
        );
      } else if (outcome === 'error') {
        showToastBar('تعذّر استئناف التلاوة من المصدر المحدد', 'error');
      }
      return;
    }

    const targetVoice =
      availableVoices.find((v) => v.id === activeProfile.id)?.id || availableVoices[0].id;
    const startAtName = repeatSingleName ? repeatTargetName : inspectedNameNumber ?? undefined;
    const res = await adhanPlayer.playAsmaAllah(targetVoice, {
      isAutoTrigger: false,
      volume,
      startNameNumber: startAtName,
    });
    setActiveProfile(res.profile);
    if (res.status === 'blocked') {
      setAutoplayBlocked(true);
    } else if (res.status === 'fallback_tone') {
      setFallbackToneActive(true);
      showToastBar(
        'تعذّر تشغيل المصدر الصوتي المرتبط؛ تم تشغيل نغمة Web Audio كبديل أخير',
        'warning'
      );
    } else if (res.status === 'error') {
      showToastBar('تعذّر تشغيل التلاوة من المصدر الصوتي المحدد', 'error');
    }
  };

  const handleTapName = async (entry: AllahNameEntry) => {
    setInspectedNameNumber(entry.number);
    setActiveNameNumber(entry.number);
    setRepeatTargetName(entry.number);
    setFallbackToneActive(false);

    if (availableVoices.length === 0) {
      const played = adhanPlayer.playAsmaFallbackTone(volume);
      setFallbackToneActive(played);
      showToastBar(
        played
          ? 'لا يتوفر مصدر صوتي مرتبط؛ تم تشغيل نغمة Web Audio كبديل أخير'
          : 'لا تتوفر مصادر صوتية متاحة داخل التطبيق',
        'warning'
      );
      return;
    }

    if (isPlayingThis || isPausedThis) {
      adhanPlayer.seekAsmaAllahToName(entry.number);
      if (isPausedThis) {
        const outcome = await adhanPlayer.resumeAsmaAllah();
        if (outcome === 'blocked') setAutoplayBlocked(true);
      }
      return;
    }

    const targetVoice =
      availableVoices.find((v) => v.id === activeProfile.id)?.id || availableVoices[0].id;
    const res = await adhanPlayer.playAsmaAllah(targetVoice, {
      isAutoTrigger: false,
      volume,
      startNameNumber: entry.number,
    });
    setActiveProfile(res.profile);
    if (res.status === 'blocked') {
      setAutoplayBlocked(true);
    } else if (res.status === 'fallback_tone') {
      setFallbackToneActive(true);
      showToastBar(
        'تعذّر تشغيل المصدر الصوتي؛ تم تشغيل نغمة Web Audio كبديل أخير',
        'warning'
      );
    } else if (res.status === 'error') {
      showToastBar('تعذّر تشغيل الاسم من المصدر الصوتي المحدد', 'error');
    }
  };

  const handleToggleFavorite = (nameNumber: number) => {
    setFavorites((prev) => {
      const exists = prev.includes(nameNumber);
      const next = exists
        ? prev.filter((n) => n !== nameNumber)
        : [...prev, nameNumber].sort((a, b) => a - b);
      writeStoredFavorites(next);
      return next;
    });
  };

  const handleToggleContinuousListening = async () => {
    setRepeatSingleName(false);
    setListFilter('all');
    if (!isPlayingThis && !isLoadingThis) {
      if (isPausedThis && !autoplayBlocked) {
        await adhanPlayer.resumeAsmaAllah();
      } else if (availableVoices.length > 0) {
        const targetVoice =
          availableVoices.find((v) => v.id === activeProfile.id)?.id || availableVoices[0].id;
        const res = await adhanPlayer.playAsmaAllah(targetVoice, {
          isAutoTrigger: false,
          volume,
          startNameNumber: inspectedNameNumber ?? activeNameNumber,
        });
        setActiveProfile(res.profile);
        if (res.status === 'blocked') setAutoplayBlocked(true);
      }
    }
  };

  const handleToggleRepeatName = () => {
    setRepeatSingleName((prev) => {
      const next = !prev;
      if (next) {
        const target = inspectedNameNumber ?? activeNameNumber;
        setRepeatTargetName(target);
        if (isPlayingThis || isPausedThis) {
          adhanPlayer.seekAsmaAllahToName(target);
        }
      }
      return next;
    });
  };

  const handleCloseModal = () => {
    if (adhanPlayer.getActiveType() === 'asma_allah') {
      adhanPlayer.stopAsmaAllah();
    }
    onClose();
  };

  const audioStatusLabel = isLoadingThis
    ? 'جارٍ التحميل'
    : isPlayingThis
      ? repeatSingleName
        ? 'تكرار الاسم'
        : 'نشط الآن'
      : isPausedThis
        ? 'متوقف مؤقتاً'
        : fallbackToneActive
          ? 'نغمة بديلة'
          : 'جاهز';

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[82] flex items-end sm:items-center justify-center sm:p-4 bg-[#020A07]/90 backdrop-blur-md theme-keep-light"
      onClick={handleCloseModal}
      role="dialog"
      aria-modal="true"
      aria-label="أسماء الله الحسنى"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-4xl h-[94vh] sm:h-[89vh] rounded-t-[26px] sm:rounded-3xl bg-[#04120D] border border-[#CFA632]/45 flex flex-col overflow-hidden text-right shadow-[0_24px_80px_rgba(0,0,0,0.88)] relative"
      >
        {/* Top Header */}
        <header className="shrink-0 px-3.5 pt-2.5 pb-3 sm:px-5 sm:pt-4 border-b border-[#CFA632]/25 bg-gradient-to-b from-[#071E16] to-[#04120D] space-y-2.5">
          <div
            className="sm:hidden w-10 h-1 bg-[#CFA632]/40 rounded-full mx-auto"
            aria-hidden="true"
          />

          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="font-amiri text-[22px] sm:text-2xl font-bold text-[#F6D884] leading-tight">
                  أسماء الله الحسنى
                </h2>
                <span className="px-2 py-0.5 rounded-lg bg-[#08241A] border border-[#CFA632]/35 text-[11px] font-bold text-[#F6D884] tabular-nums">
                  ٩٩ اسماً
                </span>
                {/* Active Audio Status Indicator */}
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                    isPlayingThis
                      ? 'bg-[#082E22] border-[#34D399]/60 text-[#34D399]'
                      : isLoadingThis || isPausedThis || fallbackToneActive
                        ? 'bg-[#1D1809] border-[#CFA632]/50 text-[#F6D884]'
                        : 'bg-[#071B14] border-[#CFA632]/25 text-slate-300'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPlayingThis
                        ? 'bg-[#34D399] animate-pulse shadow-[0_0_8px_#34D399]'
                        : isLoadingThis
                          ? 'bg-[#F6D884] animate-ping'
                          : isPausedThis || fallbackToneActive
                            ? 'bg-[#CFA632]'
                            : 'bg-slate-400'
                    }`}
                  />
                  <span>{audioStatusLabel}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                <span className="text-[#34D399] font-semibold truncate max-w-full">
                  {availableVoices.length > 0 ? activeProfile.nameAr : 'لا يتوفر مصدر صوتي'}
                </span>
                {scheduleSummaryAr && (
                  <>
                    <span aria-hidden="true" className="text-[#CFA632]/60">
                      ·
                    </span>
                    <span className="text-slate-400 tabular-nums">{scheduleSummaryAr}</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#072017] border border-[#CFA632]/35 text-[#F6D884] hover:border-[#F6D884] hover:bg-[#0B2D21] flex items-center justify-center transition-colors shrink-0"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Dynamic App Audio Source Switcher */}
          {availableVoices.length > 0 ? (
            <div
              className={`gap-1.5 p-1 rounded-xl bg-[#020B08] border border-[#CFA632]/25 ${
                availableVoices.length <= 2
                  ? availableVoices.length === 1
                    ? 'grid grid-cols-1'
                    : 'grid grid-cols-2'
                  : 'flex items-center overflow-x-auto no-scrollbar'
              }`}
              role="group"
              aria-label="المصادر الصوتية المتاحة في التطبيق"
            >
              {availableVoices.map((voice) => {
                const selected = activeProfile.id === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    onClick={() => void handleSelectVoice(voice.id)}
                    aria-pressed={selected}
                    className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 ${
                      selected
                        ? 'bg-gradient-to-l from-[#0C3325] to-[#08241A] text-[#F6D884] border border-[#F6D884]/70 shadow-[0_0_14px_rgba(207,166,50,0.22)]'
                        : 'text-slate-300 hover:text-[#F6D884] hover:bg-[#061A13]'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${
                        selected && isPlayingThis
                          ? 'bg-[#34D399] animate-pulse'
                          : selected
                            ? 'bg-[#F6D884]'
                            : 'bg-slate-600'
                      }`}
                    />
                    <span className="truncate">{voice.shortNameAr || voice.nameAr}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl bg-[#071D15] border border-[#CFA632]/30 text-xs text-[#F6D884] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>لا توجد مصادر صوتية مرتبطة حالياً — سيتم استخدام نغمة تنبيه عند التشغيل</span>
            </div>
          )}

          {/* Live Search + Filters ("الكل", "استماع متواصل", "المفضلة", "🔁") */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-[#CFA632] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن اسم أو معنى أو رقم..."
                className="w-full min-h-[44px] pr-10 pl-10 rounded-xl bg-[#020B08] border border-[#CFA632]/30 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#F6D884]"
              />
              {searchQuery.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] rounded-lg text-slate-400 hover:text-[#F6D884] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                type="button"
                onClick={() => setListFilter('all')}
                aria-pressed={listFilter === 'all'}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 transition-all tabular-nums ${
                  listFilter === 'all'
                    ? 'bg-[#0A3023] border-[#F6D884]/75 text-[#F6D884]'
                    : 'bg-[#030E0A] border-[#CFA632]/25 text-slate-300 hover:text-white'
                }`}
              >
                الكل ({toArabicDigits(ALL_99_NAMES_OF_ALLAH.length)})
              </button>

              <button
                type="button"
                onClick={() => void handleToggleContinuousListening()}
                aria-pressed={!repeatSingleName}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all ${
                  !repeatSingleName
                    ? 'bg-[#082E22] border-[#34D399]/70 text-[#34D399]'
                    : 'bg-[#030E0A] border-[#CFA632]/25 text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>استماع متواصل</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setListFilter((prev) => (prev === 'favorites' ? 'all' : 'favorites'))
                }
                aria-pressed={listFilter === 'favorites'}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all tabular-nums ${
                  listFilter === 'favorites'
                    ? 'bg-[#0A3023] border-[#F6D884]/75 text-[#F6D884]'
                    : 'bg-[#030E0A] border-[#CFA632]/25 text-slate-300 hover:text-white'
                }`}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    listFilter === 'favorites' || favorites.length > 0
                      ? 'text-[#F6D884] fill-[#F6D884]/80'
                      : ''
                  }`}
                />
                <span>المفضلة ({toArabicDigits(favorites.length)})</span>
              </button>

              <button
                type="button"
                onClick={handleToggleRepeatName}
                aria-pressed={repeatSingleName}
                title="تكرار الاسم المحدد"
                className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all ${
                  repeatSingleName
                    ? 'bg-[#201908] border-[#F6D884] text-[#F6D884] shadow-[0_0_12px_rgba(246,216,132,0.22)]'
                    : 'bg-[#030E0A] border-[#CFA632]/25 text-slate-300 hover:text-white'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
                <span>🔁</span>
              </button>
            </div>
          </div>
        </header>

        {/* toast-bar Notification */}
        {toastBar && (
          <div className="px-3.5 pt-2.5 shrink-0">
            <div
              role="status"
              aria-live="polite"
              className={`toast-bar w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 shadow-lg ${
                toastBar.tone === 'error'
                  ? 'bg-[#2A1010] border-red-400/60 text-red-100'
                  : toastBar.tone === 'warning'
                    ? 'bg-[#1D1706] border-[#F6D884]/65 text-[#F6D884]'
                    : 'bg-[#072B1F] border-[#34D399]/60 text-[#34D399]'
              }`}
            >
              <span className="leading-relaxed">{toastBar.text}</span>
              <button
                type="button"
                onClick={() => setToastBar(null)}
                aria-label="إخفاء الإشعار"
                className="min-w-[30px] min-h-[30px] rounded-lg flex items-center justify-center opacity-80 hover:opacity-100 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Scrollable 3-Column Names Grid */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3">
          {autoplayBlocked && (
            <div className="p-3 rounded-2xl bg-[#072B1F] border border-[#F6D884]/55 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-100 leading-relaxed">
                اضغط زر التشغيل لبدء تلاوة أسماء الله الحسنى ومزامنتها على الشاشة
              </span>
              <button
                type="button"
                onClick={() => void handleTogglePlayPause()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#F6D884] to-[#CFA632] text-[#04120D] font-black text-xs whitespace-nowrap shrink-0"
              >
                تشغيل الآن
              </button>
            </div>
          )}

          {filteredNames.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-300">
                {listFilter === 'favorites' && favorites.length === 0
                  ? 'لم تقم بإضافة أي اسم إلى المفضلة بعد'
                  : 'لا توجد نتائج مطابقة للبحث في أسماء الله الحسنى'}
              </p>
              {listFilter === 'favorites' && (
                <button
                  type="button"
                  onClick={() => setListFilter('all')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#08241A] border border-[#CFA632]/45 text-[#F6D884] text-xs font-bold"
                >
                  عرض جميع الأسماء
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 sm:gap-2.5">
              {filteredNames.map((entry) => {
                const isActive = entry.number === activeNameNumber;
                const isInspected = entry.number === inspectedNameNumber;
                const isFav = favoriteSet.has(entry.number);
                return (
                  <button
                    key={entry.number}
                    ref={(el) => {
                      itemRefs.current[entry.number] = el;
                    }}
                    type="button"
                    onClick={() => void handleTapName(entry)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`relative min-h-[72px] sm:min-h-[78px] px-2 py-2.5 rounded-2xl border text-center flex flex-col items-center justify-center gap-1 transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-br from-[#0D3B2B] to-[#062117] border-[#F6D884] ring-1 ring-[#CFA632]/70 shadow-[0_0_20px_rgba(246,216,132,0.28)] scale-[1.02]'
                        : isInspected
                          ? 'bg-[#08291E] border-[#34D399]/70'
                          : 'bg-[#061A13] border-[#CFA632]/22 hover:border-[#CFA632]/60 hover:bg-[#08241A]'
                    }`}
                  >
                    {isFav && (
                      <Heart
                        aria-hidden="true"
                        className="w-3 h-3 text-[#F6D884] fill-[#F6D884] absolute top-2 left-2"
                      />
                    )}
                    <span
                      className={`text-[11px] font-bold tabular-nums ${
                        isActive ? 'text-[#F6D884]' : 'text-[#34D399]/85'
                      }`}
                    >
                      {toArabicDigits(entry.number)}
                    </span>
                    <span
                      className={`font-amiri text-[17px] sm:text-lg leading-tight ${
                        isActive ? 'text-[#F6D884] font-bold' : 'text-slate-100'
                      }`}
                    >
                      {entry.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Bottom Synchronized Bar */}
        <footer className="shrink-0 px-3.5 py-3 sm:px-5 sm:py-3.5 border-t border-[#CFA632]/35 bg-[#030D09]/98 backdrop-blur-md space-y-2.5">
          {/* Active Name, Number Badge, Meaning, Dua & Favorite Button */}
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center flex-wrap gap-2">
                <span className="font-amiri text-xl sm:text-2xl font-bold text-[#F6D884] leading-snug">
                  {displayedEntry.name}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-[#08241A] border border-[#34D399]/40 text-[11px] font-bold text-[#34D399] tabular-nums">
                  {toArabicDigits(displayedEntry.number)} من ٩٩
                </span>
                {repeatSingleName && (
                  <span className="px-2 py-0.5 rounded-lg bg-[#201908] border border-[#F6D884]/50 text-[10px] font-bold text-[#F6D884]">
                    تكرار 🔁
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-2">
                {displayedEntry.meaning}
              </p>
              <p className="text-[11px] text-[#CFA632] leading-snug line-clamp-1">
                {displayedEntry.dua}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleToggleFavorite(displayedEntry.number)}
              aria-pressed={isDisplayedFavorite}
              aria-label={isDisplayedFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center shrink-0 transition-all ${
                isDisplayedFavorite
                  ? 'bg-[#201908] border-[#F6D884] text-[#F6D884]'
                  : 'bg-[#061A13] border-[#CFA632]/30 text-slate-300 hover:text-[#F6D884] hover:border-[#F6D884]/60'
              }`}
            >
              <Heart
                className={`w-5 h-5 ${isDisplayedFavorite ? 'fill-[#F6D884]' : ''}`}
              />
            </button>
          </div>

          {/* Seek Bar + Tabular-Nums Timer */}
          <div className="flex items-center gap-2.5" dir="ltr">
            <span className="text-[11px] font-semibold tabular-nums text-[#F6D884] w-11 text-left">
              {formatDurationMMSS(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(progressRatio * 1000)}
              onChange={(e) => {
                const val = Number(e.target.value) / 1000;
                adhanPlayer.seekAsmaAllah(val);
              }}
              aria-label="تقدم تلاوة أسماء الله الحسنى"
              className="flex-1 accent-[#F6D884] h-2 cursor-pointer"
            />
            <span className="text-[11px] font-semibold tabular-nums text-slate-300 w-11 text-right">
              {formatDurationMMSS(duration)}
            </span>
          </div>

          {/* Bottom Action Buttons (Play/Pause, Switch Voice, Close) */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => void handleTogglePlayPause()}
              className="flex-1 min-h-[46px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#F6D884] via-[#CFA632] to-[#34D399] text-[#04120D] font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all shadow-[0_6px_20px_rgba(207,166,50,0.25)]"
            >
              {isLoadingThis ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>جاري التحميل...</span>
                </>
              ) : isPlayingThis ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>إيقاف مؤقت</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isPausedThis ? 'متابعة' : 'تشغيل'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCycleNextVoice()}
              className="min-h-[46px] px-3 py-2.5 rounded-2xl bg-[#072017] border border-[#CFA632]/40 text-[#F6D884] hover:border-[#F6D884] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              {availableVoices.length > 1 ? (
                <RefreshCw className="w-4 h-4 text-[#34D399]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#CFA632]" />
              )}
              <span>تبديل الصوت</span>
            </button>

            <button
              type="button"
              onClick={handleCloseModal}
              className="min-h-[46px] px-3.5 py-2.5 rounded-2xl bg-[#061A13] border border-[#CFA632]/25 text-slate-200 hover:border-[#F6D884]/60 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              إغلاق
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
