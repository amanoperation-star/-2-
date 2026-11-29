import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Pause, Play, Search, Volume2, X } from 'lucide-react';
import {
  ALL_99_NAMES_OF_ALLAH,
  AllahNameEntry,
} from '../utils/khazainAlNoorData';
import {
  ASMA_ALLAH_VOICES,
  AsmaAllahVoiceModeOption,
  AsmaAllahVoiceProfile,
  AudioPlayerState,
  adhanPlayer,
  getAsmaAllahVoiceProfile,
} from '../utils/audioAdhan';
import { toArabicDigits } from '../utils/khatmaData';

interface AsmaAllahModalProps {
  isOpen: boolean;
  onClose: () => void;
  voiceMode: AsmaAllahVoiceModeOption;
  autoPlayOnOpen?: boolean;
  initialVoiceId?: 'radio_tv' | 'calm_sheikh';
  volume?: number;
  scheduleSummaryAr?: string;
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
  const [playerState, setPlayerState] = useState<AudioPlayerState>(() => adhanPlayer.getState());
  const [activeType, setActiveType] = useState(() => adhanPlayer.getActiveType());
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(202.2);
  const [activeNameNumber, setActiveNameNumber] = useState<number>(1);
  const [inspectedNameNumber, setInspectedNameNumber] = useState<number | null>(null);
  const [activeProfile, setActiveProfile] = useState<AsmaAllahVoiceProfile>(() =>
    initialVoiceId ? getAsmaAllahVoiceProfile(initialVoiceId) : adhanPlayer.getCurrentAsmaProfile()
  );
  const [autoplayBlocked, setAutoplayBlocked] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const itemRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const lastAutoScrolledRef = useRef<number>(0);

  const isPlayingThis = activeType === 'asma_allah' && playerState === 'playing';
  const isLoadingThis = activeType === 'asma_allah' && playerState === 'loading';
  const isPausedThis = activeType === 'asma_allah' && playerState === 'paused';

  useEffect(() => {
    const unsub = adhanPlayer.subscribe({
      onStateChange: (st, type) => {
        setPlayerState(st);
        setActiveType(type);
        if (type === 'asma_allah') {
          setActiveProfile(adhanPlayer.getCurrentAsmaProfile());
          if (st === 'playing') {
            setAutoplayBlocked(false);
            setErrorMessage(null);
          }
        }
      },
      onAsmaProgress: (cur, dur, nameNum, profile) => {
        setCurrentTime(cur);
        setDuration(dur);
        setActiveNameNumber(nameNum);
        setActiveProfile(profile);
      },
      onError: (msg, _isFatal, type) => {
        if (type === 'asma_allah') {
          setErrorMessage(msg);
        }
      },
      onAsmaEnded: () => {
        setCurrentTime(0);
      },
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setInspectedNameNumber(null);
    setErrorMessage(null);

    const alreadyActive =
      adhanPlayer.getActiveType() === 'asma_allah' &&
      (adhanPlayer.getState() === 'playing' || adhanPlayer.getState() === 'loading');

    if (alreadyActive) {
      const snap = adhanPlayer.getAsmaPlaybackSnapshot();
      setCurrentTime(snap.currentTime);
      setDuration(snap.duration);
      setActiveNameNumber(snap.activeNameNumber);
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
          } else if (res.status === 'error') {
            setErrorMessage('تعذّر تشغيل الصوت تلقائياً — اضغط زر التشغيل للمتابعة.');
          }
        });
    } else {
      const previewProfile =
        chosenVoice === 'rotate' ? ASMA_ALLAH_VOICES[0] : getAsmaAllahVoiceProfile(chosenVoice);
      setActiveProfile(previewProfile);
      setDuration(previewProfile.expectedDurationSec);
      setCurrentTime(0);
      setActiveNameNumber(1);
    }
  }, [isOpen, autoPlayOnOpen, initialVoiceId, voiceMode, volume]);

  useEffect(() => {
    if (!isOpen || searchQuery.trim().length > 0) return;
    if (!isPlayingThis && !isPausedThis) return;
    if (lastAutoScrolledRef.current === activeNameNumber) return;
    lastAutoScrolledRef.current = activeNameNumber;
    const node = itemRefs.current[activeNameNumber];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeNameNumber, isOpen, isPlayingThis, isPausedThis, searchQuery]);

  const filteredNames = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return ALL_99_NAMES_OF_ALLAH;
    return ALL_99_NAMES_OF_ALLAH.filter(
      (item) =>
        item.name.includes(q) ||
        item.meaning.includes(q) ||
        String(item.number) === q ||
        toArabicDigits(item.number) === q
    );
  }, [searchQuery]);

  const displayedNumber = inspectedNameNumber ?? activeNameNumber;
  const displayedEntry: AllahNameEntry = useMemo(
    () =>
      ALL_99_NAMES_OF_ALLAH.find((item) => item.number === displayedNumber) ||
      ALL_99_NAMES_OF_ALLAH[0],
    [displayedNumber]
  );

  const progressRatio = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  if (!isOpen) return null;

  const handleSelectVoice = async (targetVoiceId: 'radio_tv' | 'calm_sheikh') => {
    setErrorMessage(null);
    setAutoplayBlocked(false);
    setInspectedNameNumber(null);
    const res = await adhanPlayer.playAsmaAllah(targetVoiceId, {
      isAutoTrigger: false,
      volume,
    });
    setActiveProfile(res.profile);
    if (res.status === 'blocked') {
      setAutoplayBlocked(true);
    }
  };

  const handleTogglePlayPause = async () => {
    setErrorMessage(null);
    if (isPlayingThis) {
      adhanPlayer.pauseAsmaAllah();
      return;
    }
    if (isPausedThis && !autoplayBlocked) {
      const outcome = await adhanPlayer.resumeAsmaAllah();
      if (outcome === 'blocked') setAutoplayBlocked(true);
      return;
    }
    const targetVoice = activeProfile.id || 'radio_tv';
    const res = await adhanPlayer.playAsmaAllah(targetVoice, {
      isAutoTrigger: false,
      volume,
      startNameNumber: inspectedNameNumber ?? undefined,
    });
    setActiveProfile(res.profile);
    if (res.status === 'blocked') {
      setAutoplayBlocked(true);
    }
  };

  const handleTapName = async (entry: AllahNameEntry) => {
    setInspectedNameNumber(entry.number);
    setActiveNameNumber(entry.number);
    if (isPlayingThis || isPausedThis) {
      adhanPlayer.seekAsmaAllahToName(entry.number);
      if (isPausedThis) {
        await adhanPlayer.resumeAsmaAllah();
      }
    } else {
      const res = await adhanPlayer.playAsmaAllah(activeProfile.id, {
        isAutoTrigger: false,
        volume,
        startNameNumber: entry.number,
      });
      setActiveProfile(res.profile);
      if (res.status === 'blocked') {
        setAutoplayBlocked(true);
      }
    }
  };

  const handleCloseModal = () => {
    if (adhanPlayer.getActiveType() === 'asma_allah') {
      adhanPlayer.stopAsmaAllah();
    }
    onClose();
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[82] flex items-end sm:items-center justify-center sm:p-4 bg-[#020e0b]/90 backdrop-blur-md theme-keep-light"
      onClick={handleCloseModal}
      role="dialog"
      aria-modal="true"
      aria-label="أسماء الله الحسنى"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-5xl h-[93vh] sm:h-[88vh] rounded-t-3xl sm:rounded-3xl bg-[#041814] border border-[#e5b869]/40 flex flex-col overflow-hidden text-right shadow-[0_24px_70px_rgba(0,0,0,0.8)]"
      >
        {/* Top Bar: Clean Title + Unboxed Metadata + >=44px Close Button */}
        <header className="shrink-0 px-4 pt-3 pb-3 sm:px-6 sm:pt-4 border-b border-[#e5b869]/20 bg-[#051d17] space-y-3">
          <div className="sm:hidden w-10 h-1 bg-[#e5b869]/35 rounded-full mx-auto mb-1" aria-hidden="true" />

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="font-amiri text-xl sm:text-2xl font-bold text-[#F3D078] leading-snug">
                أسماء الله الحسنى
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300 mt-0.5">
                <span className="tabular-nums">٩٩ اسماً</span>
                <span aria-hidden="true" className="text-[#e5b869]/60">·</span>
                <span className="text-emerald-300 font-medium truncate">{activeProfile.nameAr}</span>
                {scheduleSummaryAr && (
                  <>
                    <span aria-hidden="true" className="text-[#e5b869]/60">·</span>
                    <span className="text-slate-400 tabular-nums">{scheduleSummaryAr}</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleCloseModal}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#082921] border border-[#e5b869]/35 text-slate-200 hover:text-[#F3D078] hover:border-[#F3D078] flex items-center justify-center transition-colors shrink-0"
              aria-label="إغلاق النافذة"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Voice Selector + Quick Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#02120e] border border-[#e5b869]/25 sm:w-auto sm:min-w-[340px]">
              {ASMA_ALLAH_VOICES.map((voice) => {
                const selected = activeProfile.id === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    onClick={() => void handleSelectVoice(voice.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap truncate ${
                      selected
                        ? 'bg-[#0b4235] text-[#F3D078] border border-[#fbbf24]/60 shadow-sm'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {voice.id === 'radio_tv' ? 'الإذاعة والتلفزيون' : 'الشيخ مشاري العفاسي'}
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن اسم أو معنى أو رقم..."
                className="w-full min-h-[44px] pr-10 pl-3 rounded-xl bg-[#02120e] border border-[#e5b869]/25 text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#fbbf24]"
              />
            </div>
          </div>
        </header>

        {/* Scrollable 99 Names Grid */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-3">
          {autoplayBlocked && (
            <div className="p-3.5 rounded-2xl bg-[#07362b] border border-[#fbbf24]/50 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-100 leading-relaxed">
                اضغط زر التشغيل لبدء تلاوة أسماء الله الحسنى ومزامنتها على الشاشة
              </span>
              <button
                type="button"
                onClick={() => void handleTogglePlayPause()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#fbbf24] to-[#d4af37] text-slate-950 font-black text-xs whitespace-nowrap shrink-0"
              >
                تشغيل الصوت الآن
              </button>
            </div>
          )}

          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/40 text-amber-200 text-xs">
              {errorMessage}
            </div>
          )}

          {filteredNames.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              لا توجد نتائج مطابقة للبحث في أسماء الله الحسنى
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-2.5">
              {filteredNames.map((entry) => {
                const isActive = entry.number === activeNameNumber;
                const isInspected = entry.number === inspectedNameNumber;
                return (
                  <button
                    key={entry.number}
                    ref={(el) => {
                      itemRefs.current[entry.number] = el;
                    }}
                    type="button"
                    onClick={() => void handleTapName(entry)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`min-h-[68px] sm:min-h-[74px] px-2 py-2 rounded-2xl border text-center flex flex-col items-center justify-center gap-1 transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-br from-[#0e4d3e] to-[#062921] border-[#fbbf24] shadow-[0_0_22px_rgba(251,191,36,0.28)] scale-[1.03]'
                        : isInspected
                          ? 'bg-[#083228] border-[#e5b869]/75'
                          : 'bg-[#06211a] border-[#e5b869]/20 hover:border-[#e5b869]/55 hover:bg-[#082b22]'
                    }`}
                  >
                    <span
                      className={`text-[11px] font-mono tabular-nums ${
                        isActive ? 'text-[#fbbf24] font-bold' : 'text-emerald-300/80'
                      }`}
                    >
                      {toArabicDigits(entry.number)}
                    </span>
                    <span
                      className={`font-amiri text-base sm:text-lg leading-tight ${
                        isActive ? 'text-white font-bold' : 'text-slate-100'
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

        {/* Sticky Bottom Thumb-Zone Spotlight & Audio Controls */}
        <footer className="shrink-0 px-4 py-3 sm:px-6 sm:py-4 border-t border-[#e5b869]/30 bg-[#03140f]/95 backdrop-blur-md space-y-2.5">
          {/* Active Name Meaning & Dua */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-baseline gap-2">
                <span className="font-amiri text-xl sm:text-2xl font-bold text-[#F3D078]">
                  {displayedEntry.name}
                </span>
                <span className="text-xs text-emerald-300 tabular-nums">
                  {toArabicDigits(displayedEntry.number)} من ٩٩
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed line-clamp-2">
                {displayedEntry.meaning}
              </p>
              <p className="text-[11px] text-[#e5b869]/90 leading-snug truncate">
                {displayedEntry.dua}
              </p>
            </div>
          </div>

          {/* Seek Bar + Time */}
          <div className="flex items-center gap-3" dir="ltr">
            <span className="text-[11px] font-mono tabular-nums text-slate-300 w-11 text-left">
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
              className="flex-1 accent-[#fbbf24] h-2 cursor-pointer"
            />
            <span className="text-[11px] font-mono tabular-nums text-slate-400 w-11 text-right">
              {formatDurationMMSS(duration)}
            </span>
          </div>

          {/* Primary Thumb Controls (>=44px) */}
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => void handleTogglePlayPause()}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#fbbf24] via-[#e5b869] to-emerald-400 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.98] transition-all"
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
                  <span>{isPausedThis ? 'متابعة التلاوة' : 'استماع الآن'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                void handleSelectVoice(
                  activeProfile.id === 'radio_tv' ? 'calm_sheikh' : 'radio_tv'
                )
              }
              className="min-h-[46px] px-3.5 py-2.5 rounded-2xl bg-[#072b22] border border-[#e5b869]/35 text-[#F3D078] hover:border-[#fbbf24] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Volume2 className="w-4 h-4" />
              <span>تبديل الصوت</span>
            </button>

            <button
              type="button"
              onClick={handleCloseModal}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#06211a] border border-slate-700 text-slate-200 hover:border-[#e5b869]/50 text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              إغلاق
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
