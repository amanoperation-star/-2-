import React from 'react';
import { ChevronLeft, Info } from 'lucide-react';
import { APP_FEATURES, APP_RELEASE_INFO } from '../utils/appReleaseInfo';

interface AppVersionHomeBadgeProps {
  hasUnseenUpdate?: boolean;
  onOpenVersionModal: () => void;
}

export const AppVersionHomeBadge: React.FC<AppVersionHomeBadgeProps> = ({
  hasUnseenUpdate = false,
  onOpenVersionModal,
}) => {
  return (
    <div dir="rtl" className="theme-keep-light w-full flex justify-center">
      <button
        type="button"
        onClick={onOpenVersionModal}
        aria-label={`عرض تفاصيل إصدار التطبيق ${APP_RELEASE_INFO.version} ومميزاته`}
        className="group w-full max-w-[420px] min-h-[44px] px-3.5 py-2 rounded-2xl bg-[#04120D]/90 hover:bg-[#071D15] border border-[#D4AF37]/30 hover:border-[#D4AF37]/65 transition-all duration-200 flex items-center justify-between gap-2 text-right shadow-[0_6px_18px_rgba(0,0,0,0.35)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-8 h-8 rounded-[10px] bg-[#082218] border border-[#D4AF37]/35 text-[#F3D078] flex items-center justify-center shrink-0 group-hover:border-[#F3D078]/65 transition-colors"
          >
            <Info className="w-4 h-4" />
          </span>

          <div className="min-w-0 flex flex-col">
            <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#F8F5EC] leading-tight">
              <span className="whitespace-nowrap">إصدار التطبيق</span>
              <span dir="ltr" className="font-mono text-[#F3D078] tabular-nums">
                {APP_RELEASE_INFO.version}
              </span>
              {hasUnseenUpdate && (
                <>
                  <span aria-hidden="true" className="text-[#D4AF37]/50">
                    ·
                  </span>
                  <span className="text-[11px] font-extrabold text-[#34D399] whitespace-nowrap">
                    جديد
                  </span>
                </>
              )}
            </div>
            <span className="text-[11px] text-slate-300/85 truncate leading-snug">
              <span className="tabular-nums">{APP_FEATURES.length}</span> ميزة · سجل التحديثات وتفاصيل البناء
            </span>
          </div>
        </div>

        <span className="flex items-center gap-1 text-xs font-bold text-[#D4AF37] group-hover:text-[#F3D078] whitespace-nowrap shrink-0">
          <span>المميزات</span>
          <ChevronLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
        </span>
      </button>
    </div>
  );
};
