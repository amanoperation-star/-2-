import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  RefreshCw,
  Square,
  Sun,
  Sunrise,
  Volume2,
  X,
} from 'lucide-react';
import {
  DuhaAlertKind,
  DuhaSunriseVerse,
  DuhaVerseReciterInfo,
} from '../utils/duhaSunriseData';
import { ActiveAudioType, AudioPlayerState, adhanPlayer } from '../utils/audioAdhan';

export interface DuhaSunriseAlertState {
  kind: DuhaAlertKind;
  title: string;
  subtitle: string;
  verse: DuhaSunriseVerse;
  reciter: DuhaVerseReciterInfo;
}

interface DuhaSunriseAlertBannerProps {
  alert: DuhaSunriseAlertState;
  onPlayVerse: (verse: DuhaSunriseVerse, reciter: DuhaVerseReciterInfo) => void;
  onStopVerse?: () => void;
  onNextVerse: () => void;
  onOpenDuhaSection?: () => void;
  onClose: () => void;
}

export const DuhaSunriseAlertBanner: React.FC<DuhaSunriseAlertBannerProps> = ({
  alert,
  onPlayVerse,
  onStopVerse,
  onNextVerse,
  onOpenDuhaSection,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [isPlayingVerse, setIsPlayingVerse] = useState<boolean>(
    () =>
      adhanPlayer.getActiveType() === 'qiyam_verse' &&
      adhanPlayer.getState() === 'playing'
  );

  useEffect(() => {
    const unsub = adhanPlayer.subscribe({
      onStateChange: (state: AudioPlayerState, audioType: ActiveAudioType) => {
        setIsPlayingVerse(
          audioType === 'qiyam_verse' && (state === 'playing' || state === 'loading')
        );
      },
    });
    return unsub;
  }, []);

  const handleToggleAudio = () => {
    if (isPlayingVerse) {
      if (onStopVerse) {
        onStopVerse();
      } else {
        adhanPlayer.stopQiyamRecitation();
      }
      setIsPlayingVerse(false);
    } else {
      onPlayVerse(alert.verse, alert.reciter);
    }
  };

  const handleCopy = () => {
    const formatted = `${alert.verse.verse}\n[${alert.verse.surahLabelAr}]`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(formatted).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDismiss = () => {
    if (onStopVerse) {
      onStopVerse();
    } else if (adhanPlayer.getActiveType() === 'qiyam_verse') {
      adhanPlayer.stopQiyamRecitation();
    }
    onClose();
  };

  return (
    <section
      dir="rtl"
      role="region"
      aria-label="تنبيه وقت الشروق وصلاة الضحى"
      className="theme-keep-light mb-6 rounded-3xl border-2 border-[#CFA632]/75 bg-gradient-to-br from-[#08261C] via-[#061D15] to-[#04120D] p-4 sm:p-5 shadow-[0_16px_44px_rgba(0,0,0,0.55)] text-right space-y-4"
      style={{ fontFamily: "'Cairo', sans-serif" }}
    >
      {/* Header: Event Title + Remaining Info + Dismiss */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#04120D] border border-[#F6D884]/60 flex items-center justify-center text-[#F6D884] shrink-0">
            {alert.kind === 'sunrise' ? (
              <Sunrise className="w-5 h-5" />
            ) : (
              <Sun className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h4 className="font-amiri text-lg sm:text-xl font-bold text-[#F6D884] leading-snug">
              {alert.title}
            </h4>
            <p className="text-xs text-slate-200 tabular-nums leading-relaxed">
              {alert.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="إغلاق تنبيه الشروق والضحى"
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#04120D] border border-[#CFA632]/40 text-slate-200 hover:text-[#F6D884] hover:border-[#F6D884] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] flex items-center justify-center shrink-0 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Selected Verse Block (Clean Unboxed Metadata + Crisp Uthmani Font) */}
      <div className="pt-3 border-t border-[#CFA632]/25 space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 tabular-nums">
          <span className="font-bold text-[#34D399]">{alert.verse.categoryLabelAr}</span>
          <span aria-hidden="true" className="text-[#CFA632]/60">·</span>
          <span className="text-[#F6D884] font-semibold">{alert.verse.surahLabelAr}</span>
          <span aria-hidden="true" className="text-[#CFA632]/60">·</span>
          <span>بصوت {alert.reciter.nameAr}</span>
          {isPlayingVerse && (
            <>
              <span aria-hidden="true" className="text-[#CFA632]/60">·</span>
              <span className="text-[#34D399] font-semibold">تلاوة متواصلة</span>
            </>
          )}
        </div>

        <p
          className="font-amiri text-xl sm:text-2xl leading-[2.15] text-amber-50 font-normal"
          style={{ textWrap: 'balance' }}
        >
          {alert.verse.verse}
        </p>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {alert.verse.reflectionAr}
        </p>
      </div>

      {/* Action Controls (>= 44px touch targets, single-line controls, TV focus rings) */}
      <div className="pt-1 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleToggleAudio}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-black flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] active:scale-[0.98] ${
            isPlayingVerse
              ? 'bg-[#0C3829] border border-[#34D399] text-[#34D399]'
              : 'bg-gradient-to-r from-[#F6D884] to-[#CFA632] text-[#04120D] shadow'
          }`}
        >
          {isPlayingVerse ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>إيقاف التلاوة</span>
            </>
          ) : (
            <>
              <Volume2 className="w-4 h-4 shrink-0" />
              <span>استماع متواصل للآيات</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onNextVerse}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#071E17] hover:bg-[#0A2B20] border border-[#CFA632]/40 hover:border-[#F6D884] text-[#F6D884] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
        >
          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
          <span>آية أخرى</span>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#071E17] hover:bg-[#0A2B20] border border-[#CFA632]/30 hover:border-[#F6D884] text-slate-200 hover:text-[#F6D884] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[#34D399] shrink-0" />
              <span className="text-[#34D399]">تم النسخ</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>نسخ الآية</span>
            </>
          )}
        </button>

        {onOpenDuhaSection && (
          <button
            type="button"
            onClick={() => {
              onOpenDuhaSection();
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0A241C] hover:bg-[#0E3126] border border-[#34D399]/45 text-[#34D399] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
          >
            <Sun className="w-3.5 h-3.5 shrink-0" />
            <span>فتح قسم الضحى</span>
          </button>
        )}
      </div>
    </section>
  );
};
