import React from 'react';
import { BellOff, ChevronLeft, SlidersHorizontal } from 'lucide-react';
import { UserSettings } from '../types';
import { QuietModeEvaluation, QuietModeState } from '../utils/quietModeData';

interface QuietModeHomeCardProps {
  quietState?: QuietModeState;
  evaluation: QuietModeEvaluation;
  settings?: UserSettings;
  onToggleInstantQuiet?: () => void;
  onOpenQuietModal: () => void;
}

export const QuietModeHomeCard: React.FC<QuietModeHomeCardProps> = ({
  evaluation,
  onToggleInstantQuiet,
  onOpenQuietModal,
}) => {
  const isQuietNow = evaluation.isQuietNow;

  const handleToggleQuiet = () => {
    if (onToggleInstantQuiet) {
      onToggleInstantQuiet();
    } else {
      onOpenQuietModal();
    }
  };

  return (
    <section
      dir="rtl"
      aria-label="قسم وضع السكون"
      className="theme-keep-light w-full flex justify-center"
    >
      <div
        className={`w-full max-w-[420px] rounded-full p-[1px] transition-all duration-200 ${
          isQuietNow
            ? 'bg-gradient-to-l from-[#34D399]/75 via-[#10B981]/35 to-[#D4AF37]/70 shadow-[0_10px_28px_rgba(0,0,0,0.55),0_0_20px_rgba(16,185,129,0.20),0_0_14px_rgba(212,175,55,0.12)]'
            : 'bg-gradient-to-l from-[#10B981]/50 via-[#34D399]/20 to-[#D4AF37]/65 shadow-[0_8px_24px_rgba(0,0,0,0.5),0_0_16px_rgba(16,185,129,0.12),0_0_12px_rgba(212,175,55,0.10)] hover:from-[#34D399]/65 hover:to-[#E5B869]/80'
        }`}
      >
        <div className="relative overflow-hidden w-full min-h-[48px] rounded-full bg-[#04120D] flex items-center justify-between">
          {/* Subtle inner emerald & warm gold sheen */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_90%_50%,rgba(16,185,129,0.12),transparent_48%),radial-gradient(circle_at_10%_50%,rgba(212,175,55,0.09),transparent_42%)]"
          />

          {/* Right side (RTL start): Single-tap instant Quiet Mode toggle */}
          <button
            type="button"
            onClick={handleToggleQuiet}
            aria-pressed={isQuietNow}
            aria-label={isQuietNow ? 'إيقاف وضع السكون بضغطة واحدة' : 'تفعيل وضع السكون بضغطة واحدة'}
            className="group relative z-10 flex-1 min-w-0 min-h-[48px] pr-2.5 pl-2 py-2 rounded-r-full hover:bg-[#061A13] transition-colors duration-200 flex items-center gap-2.5 text-right active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
          >
            <span
              aria-hidden="true"
              className={`w-8 h-8 rounded-[10px] border flex items-center justify-center shrink-0 transition-all duration-200 ${
                isQuietNow
                  ? 'bg-[#08291D] border-[#34D399]/55 text-[#34D399] shadow-[0_0_14px_rgba(16,185,129,0.42)]'
                  : 'bg-[#062016] border-[#10B981]/35 text-[#34D399]/90 shadow-[0_0_12px_rgba(16,185,129,0.22)] group-hover:border-[#34D399]/50'
              }`}
            >
              <BellOff className="w-4 h-4" />
            </span>

            <span className="text-sm font-bold text-[#F8F5EC] whitespace-nowrap tracking-normal">
              وضع السكون
            </span>

            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                isQuietNow
                  ? 'bg-[#0B2D20] border-[#34D399]/40 text-[#6EE7B7]'
                  : 'bg-[#081C14] border-[#D4AF37]/30 text-[#E5B869]/85'
              }`}
            >
              {isQuietNow ? '• مُفعّل الآن' : '• غير مُفعّل'}
            </span>
          </button>

          {/* Left side (RTL end): Warm gold sliders + small chevron to open full Quiet Mode panel */}
          <button
            type="button"
            onClick={onOpenQuietModal}
            aria-label="فتح لوحة إعدادات وضع السكون"
            title="إعدادات وجدولة وضع السكون"
            className="group relative z-10 min-w-[52px] min-h-[48px] pl-3.5 pr-2.5 py-2 rounded-l-full border-r border-[#D4AF37]/15 hover:bg-[#082017] flex items-center justify-center gap-1.5 shrink-0 text-[#D4AF37] hover:text-[#F3CA63] transition-colors duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-90" />
            <ChevronLeft className="w-3.5 h-3.5 opacity-80 transition-transform duration-200 group-hover:-translate-x-0.5" />
          </button>
        </div>
      </div>
    </section>
  );
};
