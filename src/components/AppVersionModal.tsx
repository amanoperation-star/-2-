import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  History,
  Layers,
  Search,
  Smartphone,
  X,
} from 'lucide-react';
import {
  APP_FEATURES,
  APP_FEATURE_CATEGORIES,
  APP_RELEASE_INFO,
  AppFeatureCategoryId,
  CHANGELOG_RELEASES,
  buildCopyableReleaseSummary,
  collectDeviceAndBuildDetails,
  copyTextWithFallback,
  markLatestReleaseSeen,
} from '../utils/appReleaseInfo';

export type VersionModalTabId = 'features' | 'changelog' | 'diagnostics';

interface AppVersionModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: VersionModalTabId;
  onSeenRelease?: () => void;
}

const CATEGORY_LABEL_MAP: Record<string, string> = Object.fromEntries(
  APP_FEATURE_CATEGORIES.map((c) => [c.id, c.labelAr])
);

export const AppVersionModal: React.FC<AppVersionModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'features',
  onSeenRelease,
}) => {
  const [activeTab, setActiveTab] = useState<VersionModalTabId>(initialTab);
  const [selectedCategory, setSelectedCategory] = useState<AppFeatureCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedState, setCopiedState] = useState<'idle' | 'copied' | 'error'>('idle');
  const onSeenReleaseRef = useRef(onSeenRelease);
  onSeenReleaseRef.current = onSeenRelease;

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setCopiedState('idle');
    markLatestReleaseSeen();
    onSeenReleaseRef.current?.();
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const categoryCounts = useMemo(() => {
    const counts: Record<AppFeatureCategoryId, number> = {
      all: APP_FEATURES.length,
      prayers_adhan: 0,
      quiet_audio: 0,
      quran_khatma: 0,
      adhkar_sunan: 0,
      smart_android: 0,
    };
    for (const item of APP_FEATURES) {
      counts[item.category] += 1;
    }
    return counts;
  }, []);

  const filteredFeatures = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return APP_FEATURES.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.titleAr.toLowerCase().includes(q) ||
        item.descriptionAr.toLowerCase().includes(q) ||
        (CATEGORY_LABEL_MAP[item.category] || '').toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, searchQuery]);

  const diagnosticRows = useMemo(() => {
    if (!isOpen) return [];
    return collectDeviceAndBuildDetails();
  }, [isOpen]);

  const handleCopyDetails = async () => {
    const ok = await copyTextWithFallback(buildCopyableReleaseSummary());
    setCopiedState(ok ? 'copied' : 'error');
    window.setTimeout(() => {
      setCopiedState('idle');
    }, 2600);
  };

  if (!isOpen) return null;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-version-modal-title"
      className="theme-keep-light fixed inset-0 z-[80] bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92vh] sm:max-h-[88vh] rounded-t-3xl sm:rounded-3xl bg-[#04120D] border border-[#D4AF37]/40 shadow-[0_24px_70px_rgba(0,0,0,0.8)] flex flex-col overflow-hidden text-right">
        {/* Header */}
        <header className="px-4 sm:px-6 pt-4 pb-3.5 border-b border-[#D4AF37]/20 bg-[#061A13] flex items-start justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-[#D4AF37] font-semibold leading-snug">
              <span className="tabular-nums">الإصدار {APP_RELEASE_INFO.version}</span>
              <span aria-hidden="true" className="mx-1.5 text-[#D4AF37]/50">
                ·
              </span>
              <span className="tabular-nums">البناء {APP_RELEASE_INFO.buildCode}</span>
              <span aria-hidden="true" className="mx-1.5 text-[#D4AF37]/50">
                ·
              </span>
              <span>{APP_RELEASE_INFO.releaseDateAr}</span>
            </p>
            <h2
              id="app-version-modal-title"
              className="mt-1 font-amiri text-xl sm:text-2xl font-bold text-[#F8F5EC] leading-snug"
            >
              {APP_RELEASE_INFO.appNameAr}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300/90 mt-0.5 leading-relaxed">
              {APP_RELEASE_INFO.titleAr}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة الإصدار والمميزات"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-[#082218] border border-[#D4AF37]/30 hover:border-[#F3D078] text-slate-200 hover:text-[#F3D078] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Primary Tab Switcher */}
        <nav
          aria-label="أقسام نافذة الإصدار"
          className="px-4 sm:px-6 py-2.5 bg-[#051610] border-b border-[#D4AF37]/15 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0"
        >
          <button
            type="button"
            onClick={() => setActiveTab('features')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'features'
                ? 'bg-[#D4AF37] text-[#04120D] shadow-sm'
                : 'bg-[#082017] text-slate-200 border border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
            }`}
          >
            <Layers className="w-4 h-4 shrink-0" />
            <span>المميزات الكاملة</span>
            <span className="tabular-nums opacity-85">({APP_FEATURES.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('changelog')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'changelog'
                ? 'bg-[#D4AF37] text-[#04120D] shadow-sm'
                : 'bg-[#082017] text-slate-200 border border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
            }`}
          >
            <History className="w-4 h-4 shrink-0" />
            <span>سجل التحديثات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('diagnostics')}
            className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === 'diagnostics'
                ? 'bg-[#D4AF37] text-[#04120D] shadow-sm'
                : 'bg-[#082017] text-slate-200 border border-[#D4AF37]/20 hover:border-[#D4AF37]/50'
            }`}
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>تفاصيل الإصدار والجهاز</span>
          </button>
        </nav>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
          {activeTab === 'features' && (
            <>
              {/* Search & Category Filter */}
              <div className="space-y-3">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="w-4 h-4 text-[#D4AF37]/80 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث داخل مميزات التطبيق (مثل: السكون، الأذان، الختمة، القبلة)..."
                    aria-label="البحث في مميزات التطبيق"
                    className="w-full min-h-[44px] pr-10 pl-4 py-2 rounded-xl bg-[#071D15] border border-[#D4AF37]/25 focus:border-[#D4AF37] text-sm text-[#F8F5EC] placeholder:text-slate-400 focus:outline-none"
                  />
                </div>

                <div
                  role="tablist"
                  aria-label="تصفية المميزات حسب القسم"
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                >
                  {APP_FEATURE_CATEGORIES.map((cat) => {
                    const isSelected = selectedCategory === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#0C3325] border border-[#34D399]/60 text-[#6EE7B7]'
                            : 'bg-[#061A13] border border-[#D4AF37]/15 text-slate-300 hover:text-[#F3D078] hover:border-[#D4AF37]/40'
                        }`}
                      >
                        <span>{cat.labelAr}</span>
                        <span className="ms-1.5 tabular-nums opacity-75">
                          ({categoryCounts[cat.id]})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Filtered Features List */}
              {filteredFeatures.length === 0 ? (
                <div className="py-10 text-center border border-[#D4AF37]/15 rounded-2xl bg-[#061A13]/60">
                  <p className="text-sm font-bold text-[#F3D078]">
                    لا توجد نتائج مطابقة لعبارة البحث الحالية
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="mt-3 min-h-[40px] px-4 py-2 rounded-xl bg-[#0A291E] border border-[#D4AF37]/40 text-xs font-bold text-[#F8F5EC] hover:border-[#D4AF37] cursor-pointer"
                  >
                    إظهار كل المميزات
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredFeatures.map((feature, idx) => (
                    <article
                      key={feature.id}
                      className="rounded-2xl bg-[#071D15]/85 border border-[#D4AF37]/20 p-4 flex flex-col gap-1.5"
                    >
                      <div className="text-[11px] font-semibold text-[#D4AF37]/90">
                        <span className="tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true" className="mx-1.5 text-[#D4AF37]/45">
                          ·
                        </span>
                        <span>{CATEGORY_LABEL_MAP[feature.category]}</span>
                      </div>
                      <h3 className="text-sm sm:text-[15px] font-bold text-[#F8F5EC] leading-snug">
                        {feature.titleAr}
                      </h3>
                      <p className="text-xs sm:text-[13px] text-slate-300/90 leading-relaxed">
                        {feature.descriptionAr}
                      </p>
                    </article>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === 'changelog' && (
            <div className="space-y-4">
              {CHANGELOG_RELEASES.map((release) => (
                <article
                  key={release.version}
                  className="rounded-2xl bg-[#071D15]/85 border border-[#D4AF37]/25 p-4 sm:p-5 space-y-4"
                >
                  <div className="pb-3 border-b border-[#D4AF37]/15">
                    <div className="text-xs font-semibold text-[#34D399]">
                      <span dir="ltr" className="font-mono tabular-nums">
                        v{release.version}
                      </span>
                      <span aria-hidden="true" className="mx-1.5 text-[#D4AF37]/50">
                        ·
                      </span>
                      <span className="tabular-nums">البناء {release.buildCode}</span>
                      <span aria-hidden="true" className="mx-1.5 text-[#D4AF37]/50">
                        ·
                      </span>
                      <span>{release.releaseDateAr}</span>
                    </div>
                    <h3 className="mt-1 font-amiri text-lg sm:text-xl font-bold text-[#F3D078]">
                      {release.titleAr}
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-slate-300/95 leading-relaxed">
                      {release.summaryAr}
                    </p>
                  </div>

                  <div className="space-y-4">
                    {release.sections.map((section) => (
                      <div key={section.groupAr} className="space-y-2">
                        <h4 className="text-xs sm:text-sm font-extrabold text-[#F8F5EC]">
                          {section.groupAr}
                        </h4>
                        <ul className="space-y-2">
                          {section.itemsAr.map((line, i) => (
                            <li
                              key={i}
                              className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-300 leading-relaxed"
                            >
                              <span className="text-[#D4AF37] font-mono text-[11px] tabular-nums mt-0.5 shrink-0">
                                {String(i + 1).padStart(2, '0')}.
                              </span>
                              <span>{line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'diagnostics' && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-[#071D15]/85 border border-[#D4AF37]/25 divide-y divide-[#D4AF37]/15">
                {diagnosticRows.map((row) => (
                  <div
                    key={row.labelAr}
                    className="min-h-[48px] px-4 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm"
                  >
                    <span className="text-slate-300 font-medium shrink-0">{row.labelAr}</span>
                    <span
                      dir="auto"
                      className="text-[#F8F5EC] font-bold tabular-nums text-left break-all"
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-xs text-slate-300/80 leading-relaxed px-1">
                يمكنك نسخ هذه التفاصيل بضغطة واحدة لمشاركتها عند الحاجة أو التحقق من نسخة البناء المثبتة على جهازك.
              </p>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <footer className="px-4 sm:px-6 py-3 bg-[#061A13] border-t border-[#D4AF37]/20 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopyDetails}
            className="min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#F3D078] text-[#04120D] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 hover:brightness-105 active:scale-[0.985] transition-all cursor-pointer"
          >
            {copiedState === 'copied' ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>تم نسخ تفاصيل الإصدار والجهاز</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span>
                  {copiedState === 'error'
                    ? 'تعذر النسخ التلقائي · أعد المحاولة'
                    : 'نسخ تفاصيل الإصدار والجهاز'}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#082218] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-[#F8F5EC] font-bold text-xs sm:text-sm transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </footer>
      </div>
    </div>
  );
};
