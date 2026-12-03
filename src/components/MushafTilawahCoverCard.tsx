import React, { useEffect, useRef, useState } from 'react';
import { Pencil } from 'lucide-react';
import { MushafBookmark } from '../utils/khazainAlNoorData';
import { toArabicDigits } from '../utils/khatmaData';

interface MushafTilawahCoverCardProps {
  bookmark: MushafBookmark;
  currentPage: number;
  onContinueReading: () => void;
  onEditPreferences: () => void;
}

export const MushafTilawahCoverCard: React.FC<MushafTilawahCoverCardProps> = ({
  bookmark,
  currentPage,
  onContinueReading,
  onEditPreferences,
}) => {
  const [isOpening, setIsOpening] = useState(false);
  const openTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
      }
    };
  }, []);

  const triggerCoverOpen = () => {
    if (isOpening) return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      onContinueReading();
      return;
    }

    setIsOpening(true);
    openTimerRef.current = window.setTimeout(() => {
      onContinueReading();
      window.setTimeout(() => setIsOpening(false), 180);
    }, 480);
  };

  return (
    <section
      dir="rtl"
      aria-label="مصحف التلاوة"
      className="mushaf-reader-isolated relative overflow-hidden rounded-[26px] border border-[#C9A962]/45 px-5 pt-6 pb-6 shadow-[0_18px_45px_rgba(0,0,0,0.42)] text-center select-none"
      style={{
        background:
          'linear-gradient(168deg, #FBF2DE 0%, #F2E4C6 46%, #E8D4AF 100%)',
      }}
    >
      {/* Soft warm sunlight diagonal rays matching Madinah cream aesthetic */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 18% 0%, rgba(255,252,240,0.82) 0%, rgba(255,244,214,0.22) 45%, transparent 72%), linear-gradient(125deg, rgba(255,255,255,0.45) 0%, transparent 38%)',
        }}
      />

      {/* Interactive 3D Mushaf Book */}
      <div className="relative z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={triggerCoverOpen}
          aria-label="افتح مصحف التلاوة بتقليب الغلاف"
          className="mushaf-book-perspective group relative w-full max-w-[238px] aspect-[3/4.25] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8D6E25] rounded-[6px]"
        >
          {/* Ambient drop shadow beneath the hardcover */}
          <div
            aria-hidden="true"
            className="absolute inset-x-3 -bottom-2.5 h-5 rounded-full bg-[#3A280A]/35 blur-md transition-transform duration-500 group-hover:scale-105"
          />

          {/* Stacked cream paper page block thickness on left & bottom edges */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-[5px] bg-[#EFE3C8] border border-[#BBA272]/60 shadow-inner"
            style={{
              transform: 'translate(-4px, 3px)',
            }}
          />

          {/* Inner first cream page revealed underneath when cover flips open */}
          <div
            aria-hidden="true"
            className="absolute inset-[2px] rounded-[4px] bg-gradient-to-br from-[#FBF4E3] via-[#F4E7C9] to-[#EAD8B2] border border-[#C6A24C]/70 p-3 flex flex-col items-center justify-between overflow-hidden"
          >
            <div className="w-full h-full rounded-[3px] border border-[#B58C35]/55 flex flex-col items-center justify-center gap-2 px-3 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.55),transparent_70%)]">
              <span className="font-amiri text-xs font-bold text-[#8A6720]">
                بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
              </span>
              <div className="w-16 h-[1px] bg-[#B89038]/50" />
              <span className="font-amiri text-base font-bold text-[#3B2A10]">
                سورة {bookmark.surahNameAr}
              </span>
              <span className="text-[11px] font-semibold text-[#6F5524] tabular-nums">
                صفحة {toArabicDigits(currentPage)}
              </span>
            </div>
          </div>

          {/* Swinging Black & Gold Embossed Front Cover */}
          <div
            className={`mushaf-cover-leaf relative w-full h-full rounded-[5px] overflow-hidden border border-[#2D2614] shadow-[0_14px_28px_rgba(12,10,6,0.45)] ${
              isOpening ? 'is-opening' : 'group-hover:-rotate-y-[6deg]'
            }`}
            style={{
              backgroundColor: '#0D0E10',
              backgroundImage:
                'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.06) 0%, transparent 55%), repeating-linear-gradient(45deg, rgba(255,255,255,0.012) 0px, rgba(255,255,255,0.012) 2px, transparent 2px, transparent 4px)',
              backfaceVisibility: 'hidden',
            }}
          >
            {/* Right-side Arabic book spine binding crease */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 bottom-0 right-[9px] w-[3px] bg-gradient-to-l from-black/75 via-white/10 to-black/70 z-20"
            />

            {/* Ornate Embossed Gold Filigree SVG */}
            <svg
              viewBox="0 0 300 420"
              className="w-full h-full block"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="mushafGoldFoil" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FBE588" />
                  <stop offset="35%" stopColor="#E1B84B" />
                  <stop offset="70%" stopColor="#B88924" />
                  <stop offset="100%" stopColor="#F5D36A" />
                </linearGradient>
                <linearGradient id="mushafGoldBright" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFF0A8" />
                  <stop offset="50%" stopColor="#DFB448" />
                  <stop offset="100%" stopColor="#9A6F18" />
                </linearGradient>
                <pattern
                  id="borderFiligree"
                  width="20"
                  height="20"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M0,10 Q5,2 10,10 T20,10 M10,0 Q18,5 10,10 T10,20"
                    fill="none"
                    stroke="url(#mushafGoldFoil)"
                    strokeWidth="1.2"
                  />
                  <circle cx="10" cy="10" r="2.1" fill="url(#mushafGoldFoil)" />
                </pattern>
              </defs>

              {/* Outer Gold Double Frame */}
              <rect
                x="11"
                y="11"
                width="278"
                height="398"
                rx="3"
                fill="none"
                stroke="url(#mushafGoldFoil)"
                strokeWidth="2.4"
              />
              <rect
                x="15.5"
                y="15.5"
                width="269"
                height="389"
                rx="2"
                fill="none"
                stroke="url(#mushafGoldFoil)"
                strokeWidth="0.9"
                strokeOpacity="0.85"
              />

              {/* Ornate Filigree Border Band */}
              <rect
                x="17"
                y="17"
                width="266"
                height="386"
                fill="none"
                stroke="url(#borderFiligree)"
                strokeWidth="16"
              />

              {/* Inner Double Frame */}
              <rect
                x="26"
                y="26"
                width="248"
                height="368"
                rx="2"
                fill="#0D0E10"
                stroke="url(#mushafGoldFoil)"
                strokeWidth="1.9"
              />
              <rect
                x="30"
                y="30"
                width="240"
                height="360"
                rx="1.5"
                fill="none"
                stroke="url(#mushafGoldFoil)"
                strokeWidth="0.9"
                strokeOpacity="0.8"
              />

              {/* 4 Corner Arabesque Spandrels */}
              {[
                'translate(30, 30)',
                'translate(270, 30) scale(-1, 1)',
                'translate(30, 390) scale(1, -1)',
                'translate(270, 390) scale(-1, -1)',
              ].map((transform, idx) => (
                <g key={idx} transform={transform} stroke="url(#mushafGoldFoil)" fill="none">
                  <path
                    d="M0,58 C18,52 38,34 52,0 L0,0 Z"
                    fill="#121417"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M4,46 C20,38 34,24 42,4"
                    strokeWidth="1.1"
                    strokeOpacity="0.9"
                  />
                  <path
                    d="M6,26 C16,22 22,16 26,6 M12,14 Q20,18 16,28 M14,12 Q24,10 28,16"
                    strokeWidth="1.15"
                  />
                  <circle cx="15" cy="15" r="3" fill="url(#mushafGoldFoil)" />
                </g>
              ))}

              {/* Central Shamsa Medallion & Finials */}
              <g transform="translate(150, 210)">
                {/* Top & Bottom Finials */}
                {[-1, 1].map((dir) => (
                  <g key={dir} transform={`scale(1, ${dir}) translate(0, 102)`}>
                    <path
                      d="M0,-22 C12,-10 14,4 0,18 C-14,4 -12,-10 0,-22 Z"
                      fill="#121417"
                      stroke="url(#mushafGoldFoil)"
                      strokeWidth="1.6"
                    />
                    <path
                      d="M0,-15 C6,-7 6,2 0,10 C-6,2 -6,-7 0,-15 Z"
                      fill="url(#mushafGoldFoil)"
                      fillOpacity="0.3"
                      stroke="url(#mushafGoldFoil)"
                      strokeWidth="0.9"
                    />
                    <line
                      x1="0"
                      y1="-22"
                      x2="0"
                      y2="-30"
                      stroke="url(#mushafGoldFoil)"
                      strokeWidth="1.6"
                    />
                    <circle cx="0" cy="-32" r="2.2" fill="url(#mushafGoldFoil)" />
                  </g>
                ))}

                {/* Outer Lobed Medallion */}
                <path
                  d="M0,-88 C18,-72 34,-66 46,-54 C60,-42 64,-22 72,0 C64,22 60,42 46,54 C34,66 18,72 0,88 C-18,72 -34,66 -46,54 C-60,42 -64,22 -72,0 C-64,-22 -60,-42 -46,-54 C-34,-66 -18,-72 0,-88 Z"
                  fill="#121417"
                  stroke="url(#mushafGoldFoil)"
                  strokeWidth="2"
                />
                <path
                  d="M0,-76 C14,-62 28,-58 38,-46 C50,-36 54,-18 60,0 C54,18 50,36 38,46 C28,58 14,62 0,76 C-14,62 -28,58 -38,46 C-50,36 -54,18 -60,0 C-54,-18 -50,-36 -38,-46 C-28,-58 -14,-62 0,-76 Z"
                  fill="none"
                  stroke="url(#mushafGoldFoil)"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />

                {/* Floral Petals Around Center */}
                {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
                  <g key={angle} transform={`rotate(${angle}) translate(0, -49)`}>
                    <path
                      d="M0,-8 C5,-4 5,4 0,8 C-5,4 -5,-4 0,-8 Z"
                      fill="url(#mushafGoldFoil)"
                      fillOpacity="0.28"
                      stroke="url(#mushafGoldFoil)"
                      strokeWidth="0.9"
                    />
                  </g>
                ))}

                {/* Inner Gold Circle Frame */}
                <circle
                  cx="0"
                  cy="0"
                  r="42"
                  fill="#0B0C0E"
                  stroke="url(#mushafGoldBright)"
                  strokeWidth="2.2"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="38"
                  fill="none"
                  stroke="url(#mushafGoldFoil)"
                  strokeWidth="0.8"
                  strokeOpacity="0.85"
                />

                {/* Classical Gold Calligraphy Title */}
                <text
                  x="0"
                  y="-3"
                  textAnchor="middle"
                  fill="url(#mushafGoldBright)"
                  fontFamily="Amiri, serif"
                  fontWeight="700"
                  fontSize="22"
                >
                  القرآن
                </text>
                <text
                  x="0"
                  y="21"
                  textAnchor="middle"
                  fill="url(#mushafGoldBright)"
                  fontFamily="Amiri, serif"
                  fontWeight="700"
                  fontSize="22"
                >
                  الكريم
                </text>
              </g>
            </svg>
          </div>
        </button>

        {/* Title & Edition Metadata (Clean unboxed · separation) */}
        <div className="mt-5 space-y-1.5 max-w-xs">
          <h2 className="text-2xl font-bold text-[#251A0B] tracking-tight">
            مصحف التلاوة
          </h2>
          <p className="text-xs font-medium text-[#6C5832] leading-relaxed tabular-nums">
            رواية حفص عن عاصم · طبعة المدينة الثالثة ١٤٣٩ هـ · صـ {toArabicDigits(currentPage)}
          </p>
        </div>

        {/* Action Buttons Row */}
        <div className="mt-4 flex items-center justify-center gap-3 w-full max-w-[290px]">
          <button
            type="button"
            onClick={triggerCoverOpen}
            className="flex-1 min-h-[46px] px-5 py-2.5 rounded-full bg-[#68541E] hover:bg-[#574618] active:scale-[0.98] text-[#FFFDF7] text-sm font-bold shadow-[0_10px_24px_rgba(88,68,20,0.28)] transition-all"
          >
            تابع القراءة
          </button>

          <button
            type="button"
            onClick={onEditPreferences}
            className="min-h-[46px] px-5 py-2.5 rounded-full bg-[#FBF4E5]/80 hover:bg-[#FFF9EC] active:scale-[0.98] border border-[#7C6530]/25 text-[#3B2C13] text-sm font-bold flex items-center justify-center gap-2 transition-all"
          >
            <Pencil className="w-4 h-4 text-[#5D491B]" />
            <span>تعديل</span>
          </button>
        </div>
      </div>
    </section>
  );
};
