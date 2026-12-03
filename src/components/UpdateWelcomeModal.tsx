import React, { useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';
import { APP_FEATURES, APP_RELEASE_INFO, markLatestReleaseSeen } from '../utils/appReleaseInfo';

interface UpdateWelcomeModalProps {
  isOpen: boolean;
  onDismiss: () => void;
  onExploreFeatures: () => void;
}

export const UpdateWelcomeModal: React.FC<UpdateWelcomeModalProps> = ({
  isOpen,
  onDismiss,
  onExploreFeatures,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        markLatestReleaseSeen();
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const handleDismiss = () => {
    markLatestReleaseSeen();
    onDismiss();
  };

  const handleExplore = () => {
    markLatestReleaseSeen();
    onExploreFeatures();
  };

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="update-welcome-title"
      className="theme-keep-light fixed inset-0 z-[78] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleDismiss();
      }}
    >
      <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-[#04120D] border border-[#D4AF37]/45 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden text-right">
        <div className="px-5 pt-5 pb-4 border-b border-[#D4AF37]/20 bg-[#061A13] flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#34D399]">
              <span className="tabular-nums">الإصدار {APP_RELEASE_INFO.version}</span>
              <span aria-hidden="true" className="mx-1.5 text-[#D4AF37]/50">
                ·
              </span>
              <span>{APP_RELEASE_INFO.releaseDateAr}</span>
            </p>
            <h2
              id="update-welcome-title"
              className="mt-1 font-amiri text-xl sm:text-2xl font-bold text-[#F3D078]"
            >
              مرحباً بك في {APP_RELEASE_INFO.appNameAr}
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
              {APP_RELEASE_INFO.titleAr}
            </p>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="إغلاق الرسالة الترحيبية"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#082218] border border-[#D4AF37]/25 hover:border-[#F3D078] text-slate-200 hover:text-[#F3D078] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-3">
          <p className="text-xs sm:text-sm font-bold text-[#F8F5EC]">
            أبرز ما يتضمنه هذا الإصدار:
          </p>

          <ul className="space-y-2.5 divide-y divide-[#D4AF37]/10">
            {APP_RELEASE_INFO.highlightsAr.map((line, idx) => (
              <li
                key={idx}
                className={`flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-200 leading-relaxed ${
                  idx > 0 ? 'pt-2.5' : ''
                }`}
              >
                <span className="font-mono text-[11px] font-bold text-[#D4AF37] tabular-nums mt-0.5 shrink-0">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="px-5 py-4 bg-[#061A13] border-t border-[#D4AF37]/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={handleExplore}
            className="min-h-[46px] flex-1 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F3D078] text-[#04120D] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
          >
            <span>
              استعراض كل المميزات (<span className="tabular-nums">{APP_FEATURES.length}</span>)
            </span>
            <ArrowLeft className="w-4 h-4 shrink-0" />
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#082218] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-[#F8F5EC] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            حسناً، متابعة
          </button>
        </div>
      </div>
    </div>
  );
};
