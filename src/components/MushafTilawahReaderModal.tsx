import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  JUZ_START_PAGES,
  MushafPageAyah,
  MushafPageData,
  QURAN_SURAH_CATALOG,
  TOTAL_MADINAH_PAGES,
  fetchMushafPageWithCache,
  getJuzStartPage,
  getSurahStartPage,
  prefetchMushafPage,
} from '../utils/hifzData';
import {
  MushafBookmark,
  MushafReadingTheme,
  formatBookmarkLabel,
} from '../utils/khazainAlNoorData';
import { toArabicDigits } from '../utils/khatmaData';

interface MushafTilawahReaderModalProps {
  isOpen: boolean;
  initialView: 'reader' | 'index';
  currentPage: number;
  onPageChange: (nextPage: number) => void;
  bookmark: MushafBookmark;
  onSaveBookmark: (
    surahNumber: number,
    surahNameAr: string,
    ayahNumber: number,
    pageNumber: number
  ) => void;
  fontSize: number;
  onFontSizeChange: React.Dispatch<React.SetStateAction<number>>;
  readingTheme: MushafReadingTheme;
  onToggleReadingTheme: () => void;
  onClose: () => void;
}

interface SurahSegmentOnPage {
  surahNumber: number;
  surahNameAr: string;
  surahRevelationType: 'مكية' | 'مدنية';
  startsHere: boolean;
  ayahs: MushafPageAyah[];
}

export const MushafTilawahReaderModal: React.FC<MushafTilawahReaderModalProps> = ({
  isOpen,
  initialView,
  currentPage,
  onPageChange,
  bookmark,
  onSaveBookmark,
  fontSize,
  onFontSizeChange,
  readingTheme,
  onToggleReadingTheme,
  onClose,
}) => {
  const [view, setView] = useState<'reader' | 'index'>(initialView);
  const [indexTab, setIndexTab] = useState<'surahs' | 'juz' | 'page'>('surahs');
  const [surahSearch, setSurahSearch] = useState('');
  const [pageJumpInput, setPageJumpInput] = useState(String(currentPage));

  const [pageData, setPageData] = useState<MushafPageData | null>(null);
  const [loadingPage, setLoadingPage] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [flipDirection, setFlipDirection] = useState<'next' | 'prev' | null>(null);
  const [flipKey, setFlipKey] = useState(0);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setPageJumpInput(String(currentPage));
    }
  }, [isOpen, initialView, currentPage]);

  // Fetch active page + prefetch adjacent pages
  useEffect(() => {
    if (!isOpen || view !== 'reader') return;
    let active = true;
    setLoadingPage(true);
    setPageError(null);

    fetchMushafPageWithCache(currentPage)
      .then((data) => {
        if (!active) return;
        setPageData(data);
        setLoadingPage(false);
        prefetchMushafPage(currentPage + 1);
        prefetchMushafPage(currentPage - 1);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setPageError(err instanceof Error ? err.message : 'تعذر تحميل صفحة المصحف');
        setLoadingPage(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, view, currentPage, reloadNonce]);

  const navigateToPage = useCallback(
    (targetPage: number, dir?: 'next' | 'prev') => {
      const clamped = Math.min(TOTAL_MADINAH_PAGES, Math.max(1, Math.floor(targetPage)));
      if (clamped === currentPage && view === 'reader') return;
      const inferredDir =
        dir || (clamped > currentPage ? 'next' : clamped < currentPage ? 'prev' : 'next');
      setFlipDirection(inferredDir);
      setFlipKey((k) => k + 1);
      onPageChange(clamped);
      setView('reader');
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [currentPage, onPageChange, view]
  );

  const handlePrevPage = useCallback(() => {
    if (currentPage <= 1) return;
    navigateToPage(currentPage - 1, 'prev');
  }, [currentPage, navigateToPage]);

  const handleNextPage = useCallback(() => {
    if (currentPage >= TOTAL_MADINAH_PAGES) return;
    navigateToPage(currentPage + 1, 'next');
  }, [currentPage, navigateToPage]);

  // Keyboard navigation (RTL: ArrowLeft -> Next Page, ArrowRight -> Prev Page)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (view !== 'reader') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleNextPage();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handlePrevPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, view, handleNextPage, handlePrevPage, onClose]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    if (Math.abs(dx) < 52 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    // RTL Arabic Mushaf: swipe right (dx > 0) turns leaf to next page; swipe left (dx < 0) returns to previous page
    if (dx > 0) {
      handleNextPage();
    } else {
      handlePrevPage();
    }
  };

  // Group ayahs by Surah within this page
  const surahSegments: SurahSegmentOnPage[] = useMemo(() => {
    if (!pageData) return [];
    const groups: SurahSegmentOnPage[] = [];
    for (const ayah of pageData.ayahs) {
      const last = groups[groups.length - 1];
      if (!last || last.surahNumber !== ayah.surahNumber) {
        groups.push({
          surahNumber: ayah.surahNumber,
          surahNameAr: ayah.surahNameAr,
          surahRevelationType: ayah.surahRevelationType,
          startsHere: ayah.numberInSurah === 1,
          ayahs: [ayah],
        });
      } else {
        last.ayahs.push(ayah);
      }
    }
    return groups;
  }, [pageData]);

  const filteredSurahs = useMemo(() => {
    const q = surahSearch.trim();
    if (!q) return QURAN_SURAH_CATALOG;
    const normalizedDigits = q.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
    return QURAN_SURAH_CATALOG.filter(
      (s) => s.nameAr.includes(q) || String(s.number) === normalizedDigits
    );
  }, [surahSearch]);

  if (!isOpen) return null;

  const isCream = readingTheme === 'cream';
  const primarySurahName =
    surahSegments[0]?.surahNameAr || bookmark.surahNameAr || 'الفاتحة';
  const primarySurahNumber =
    surahSegments[0]?.surahNumber || bookmark.surahNumber || 1;
  const firstAyahOnPage = pageData?.ayahs[0]?.numberInSurah || 1;
  const activeJuz = pageData?.juz || 1;

  const handleSaveCurrentPageBookmark = () => {
    const first = pageData?.ayahs[0];
    onSaveBookmark(
      first?.surahNumber || primarySurahNumber,
      first?.surahNameAr || primarySurahName,
      first?.numberInSurah || firstAyahOnPage,
      currentPage
    );
  };

  const handleJumpInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = pageJumpInput.replace(/[٠-٩]/g, (d) =>
      String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    );
    const num = Number.parseInt(normalized, 10);
    if (!Number.isNaN(num) && num >= 1 && num <= TOTAL_MADINAH_PAGES) {
      navigateToPage(num);
    }
  };

  return (
    <div
      dir="rtl"
      className={`mushaf-reader-isolated fixed inset-0 z-[75] flex flex-col text-right transition-colors duration-300 ${
        isCream ? 'bg-[#E9DBBC] text-[#241A0C]' : 'bg-[#04120D] text-[#F8F5EC]'
      }`}
    >
      {/* Top Sticky Toolbar */}
      <header
        className={`shrink-0 border-b px-3 sm:px-4 py-2.5 transition-colors duration-300 ${
          isCream
            ? 'bg-[#F3E6C8] border-[#C4A25B]/45'
            : 'bg-[#071E17] border-[#D4AF37]/30'
        }`}
      >
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          {/* Right cluster: Index + Title */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setView(view === 'reader' ? 'index' : 'reader')}
              className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors ${
                isCream
                  ? 'bg-[#E5D3AC] border border-[#B89448]/45 text-[#3B2B10] hover:bg-[#DEC89A]'
                  : 'bg-[#0C2A21] border border-[#D4AF37]/35 text-[#F3D078] hover:bg-[#11372B]'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>{view === 'reader' ? 'الفهرس' : 'العودة للصفحة'}</span>
            </button>

            <div className="min-w-0">
              <h3
                className={`font-amiri text-base sm:text-lg font-bold truncate ${
                  isCream ? 'text-[#2C1E0B]' : 'text-[#F3D078]'
                }`}
              >
                {view === 'index'
                  ? 'فهرس مصحف التلاوة'
                  : `سورة ${primarySurahName}`}
              </h3>
              <div
                className={`text-[11px] font-medium truncate tabular-nums ${
                  isCream ? 'text-[#6A5229]' : 'text-[#9ADBC2]'
                }`}
              >
                {view === 'index'
                  ? `الوقوف: ${formatBookmarkLabel(bookmark)}`
                  : `الجزء ${toArabicDigits(activeJuz)} · صـ ${toArabicDigits(currentPage)} من ${toArabicDigits(TOTAL_MADINAH_PAGES)}`}
              </div>
            </div>
          </div>

          {/* Left cluster: Font Size, Theme Toggle, Bookmark, Close */}
          <div className="flex items-center gap-1.5 shrink-0">
            {view === 'reader' && (
              <>
                <div
                  className={`hidden sm:flex items-center rounded-xl border p-0.5 ${
                    isCream
                      ? 'bg-[#E8D7B2] border-[#B89448]/40'
                      : 'bg-[#04130E] border-[#D4AF37]/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onFontSizeChange((s) => Math.max(18, s - 2))}
                    className={`min-w-[38px] min-h-[38px] rounded-lg text-xs font-bold ${
                      isCream ? 'text-[#3A2A10]' : 'text-slate-200 hover:text-[#F3D078]'
                    }`}
                    title="تصغير الخط"
                  >
                    أ-
                  </button>
                  <button
                    type="button"
                    onClick={() => onFontSizeChange((s) => Math.min(38, s + 2))}
                    className={`min-w-[38px] min-h-[38px] rounded-lg text-xs font-bold ${
                      isCream ? 'text-[#3A2A10]' : 'text-slate-200 hover:text-[#F3D078]'
                    }`}
                    title="تكبير الخط"
                  >
                    أ+
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleSaveCurrentPageBookmark}
                  title="حفظ علامة الوقوف لهذه الصفحة"
                  className={`min-h-[44px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    isCream
                      ? 'bg-[#68541E] text-[#FFFDF7] hover:bg-[#574618]'
                      : 'royal-gold-foil font-black'
                  }`}
                >
                  <Bookmark className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xs:inline sm:inline">حفظ</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onToggleReadingTheme}
              title={isCream ? 'التبديل إلى الوضع الليلي' : 'التبديل إلى ورق المصحف الكريمي'}
              aria-label={isCream ? 'تفعيل الوضع الليلي' : 'تفعيل الورق الكريمي'}
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                isCream
                  ? 'bg-[#E5D3AC] border-[#B89448]/45 text-[#473311] hover:bg-[#DEC89A]'
                  : 'bg-[#0C2A21] border-[#D4AF37]/35 text-[#F3D078] hover:bg-[#11372B]'
              }`}
            >
              {isCream ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق مصحف التلاوة"
              className={`min-w-[44px] min-h-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                isCream
                  ? 'bg-[#E5D3AC] border-[#B89448]/45 text-[#3B2B10] hover:bg-[#DEC89A]'
                  : 'bg-[#0C2A21] border-[#D4AF37]/35 text-slate-200 hover:text-[#F3D078]'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto px-3 sm:px-5 py-3 sm:py-5"
      >
        <div className="max-w-2xl mx-auto h-full">
          {view === 'index' ? (
            <div className="space-y-4 pb-6">
              {/* Resume Bookmark Bar */}
              <button
                type="button"
                onClick={() =>
                  navigateToPage(bookmark.pageNumber || getSurahStartPage(bookmark.surahNumber))
                }
                className={`w-full min-h-[50px] px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 text-xs sm:text-sm font-bold transition-colors ${
                  isCream
                    ? 'bg-[#F8EED8] border-[#B89448]/50 text-[#2E200B] hover:bg-[#F3E5C7]'
                    : 'bg-[#0A3628] border-[#34D399]/40 text-[#9ADBC2] hover:bg-[#0D4231]'
                }`}
              >
                <span>متابعة من الوقوف: {formatBookmarkLabel(bookmark)}</span>
                <ChevronLeft className="w-4 h-4 shrink-0" />
              </button>

              {/* Index Sub-Tabs (Surahs · Juz · Page & Display) */}
              <div
                className={`grid grid-cols-3 gap-1.5 p-1 rounded-2xl border ${
                  isCream
                    ? 'bg-[#E3D0A8] border-[#B89448]/40'
                    : 'bg-[#071E17] border-[#D4AF37]/30'
                }`}
              >
                {(
                  [
                    { id: 'surahs', label: 'السور (١١٤)' },
                    { id: 'juz', label: 'الأجزاء (٣٠)' },
                    { id: 'page', label: 'الصفحة والمظهر' },
                  ] as const
                ).map((t) => {
                  const active = indexTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setIndexTab(t.id)}
                      className={`min-h-[44px] rounded-xl text-xs font-bold transition-all ${
                        active
                          ? isCream
                            ? 'bg-[#68541E] text-[#FFFDF7] shadow-sm'
                            : 'royal-gold-foil font-black shadow-sm'
                          : isCream
                          ? 'text-[#4B3818] hover:bg-[#EADAB7]'
                          : 'text-slate-300 hover:text-[#F3D078]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {indexTab === 'surahs' && (
                <div className="space-y-3">
                  <div className="relative">
                    <Search
                      className={`w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${
                        isCream ? 'text-[#7B6235]' : 'text-slate-400'
                      }`}
                    />
                    <input
                      type="text"
                      value={surahSearch}
                      onChange={(e) => setSurahSearch(e.target.value)}
                      placeholder="ابحث باسم السورة أو رقمها (١ - ١١٤)..."
                      className={`w-full min-h-[46px] pr-10 pl-4 rounded-xl border text-sm focus:outline-none ${
                        isCream
                          ? 'bg-[#FAF2E0] border-[#B89448]/50 text-[#241A0C] placeholder-[#8A7245] focus:border-[#68541E]'
                          : 'bg-[#071E17] border-[#D4AF37]/40 text-white placeholder-slate-400 focus:border-[#F3D078]'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredSurahs.map((s) => {
                      const startPage = getSurahStartPage(s.number);
                      return (
                        <button
                          key={s.number}
                          type="button"
                          onClick={() => navigateToPage(startPage)}
                          className={`min-h-[58px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-right transition-all ${
                            isCream
                              ? 'bg-[#F8EFE0] border-[#C5A45E]/40 hover:border-[#7C6024] hover:bg-[#F3E5C8]'
                              : 'bg-[#071E17] border-[#D4AF37]/30 hover:border-[#F3D078] hover:bg-[#0C2A21]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-9 h-9 rounded-xl border text-xs font-mono font-bold tabular-nums flex items-center justify-center shrink-0 ${
                                isCream
                                  ? 'bg-[#EFE0BE] border-[#B89448]/55 text-[#5D4415]'
                                  : 'bg-[#04130E] border-[#D4AF37]/45 text-[#F3D078]'
                              }`}
                            >
                              {toArabicDigits(s.number)}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`font-amiri text-base font-bold truncate ${
                                  isCream ? 'text-[#241A0C]' : 'text-white'
                                }`}
                              >
                                سورة {s.nameAr}
                              </div>
                              <div
                                className={`text-[11px] tabular-nums ${
                                  isCream ? 'text-[#6A5229]' : 'text-slate-400'
                                }`}
                              >
                                {s.revelationType} · {toArabicDigits(s.ayahCount)} آية · صـ {toArabicDigits(startPage)}
                              </div>
                            </div>
                          </div>
                          <ChevronLeft
                            className={`w-4 h-4 shrink-0 ${
                              isCream ? 'text-[#7C6024]' : 'text-[#D4AF37]'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {indexTab === 'juz' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {JUZ_START_PAGES.map((startPg, idx) => {
                    const juzNum = idx + 1;
                    return (
                      <button
                        key={juzNum}
                        type="button"
                        onClick={() => navigateToPage(startPg)}
                        className={`min-h-[54px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-right transition-all ${
                          isCream
                            ? 'bg-[#F8EFE0] border-[#C5A45E]/40 hover:border-[#7C6024] hover:bg-[#F3E5C8]'
                            : 'bg-[#071E17] border-[#D4AF37]/30 hover:border-[#F3D078] hover:bg-[#0C2A21]'
                        }`}
                      >
                        <div>
                          <div
                            className={`font-amiri text-base font-bold ${
                              isCream ? 'text-[#241A0C]' : 'text-white'
                            }`}
                          >
                            الجزء {toArabicDigits(juzNum)}
                          </div>
                          <div
                            className={`text-[11px] tabular-nums ${
                              isCream ? 'text-[#6A5229]' : 'text-slate-400'
                            }`}
                          >
                            يبدأ صـ {toArabicDigits(startPg)}
                          </div>
                        </div>
                        <ChevronLeft
                          className={`w-4 h-4 shrink-0 ${
                            isCream ? 'text-[#7C6024]' : 'text-[#D4AF37]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
              )}

              {indexTab === 'page' && (
                <div className="space-y-4">
                  {/* Direct Page Jump */}
                  <form
                    onSubmit={handleJumpInputSubmit}
                    className={`rounded-2xl border p-4 space-y-3 ${
                      isCream
                        ? 'bg-[#F8EFE0] border-[#C5A45E]/45'
                        : 'bg-[#071E17] border-[#D4AF37]/35'
                    }`}
                  >
                    <label
                      htmlFor="mushaf-page-jump-input"
                      className={`block text-xs font-bold ${
                        isCream ? 'text-[#473311]' : 'text-[#F3D078]'
                      }`}
                    >
                      الانتقال المباشر برقم الصفحة (١ – ٦٠٤)
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="mushaf-page-jump-input"
                        type="number"
                        min={1}
                        max={TOTAL_MADINAH_PAGES}
                        value={pageJumpInput}
                        onChange={(e) => setPageJumpInput(e.target.value)}
                        className={`flex-1 min-h-[44px] px-3.5 rounded-xl border text-sm font-bold tabular-nums focus:outline-none ${
                          isCream
                            ? 'bg-[#FBF5E8] border-[#B89448]/50 text-[#241A0C]'
                            : 'bg-[#04130E] border-[#D4AF37]/40 text-white'
                        }`}
                      />
                      <button
                        type="submit"
                        className={`min-h-[44px] px-5 rounded-xl text-xs font-bold ${
                          isCream
                            ? 'bg-[#68541E] text-[#FFFDF7] hover:bg-[#574618]'
                            : 'royal-gold-foil font-black'
                        }`}
                      >
                        فتح الصفحة
                      </button>
                    </div>
                  </form>

                  {/* Paper Appearance Selection */}
                  <div
                    className={`rounded-2xl border p-4 space-y-3 ${
                      isCream
                        ? 'bg-[#F8EFE0] border-[#C5A45E]/45'
                        : 'bg-[#071E17] border-[#D4AF37]/35'
                    }`}
                  >
                    <div
                      className={`text-xs font-bold ${
                        isCream ? 'text-[#473311]' : 'text-[#F3D078]'
                      }`}
                    >
                      مظهر ورق القراءة
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!isCream) onToggleReadingTheme();
                        }}
                        className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                          isCream
                            ? 'bg-[#68541E] border-[#68541E] text-[#FFFDF7]'
                            : 'bg-[#0C2A21] border-[#D4AF37]/30 text-slate-200 hover:border-[#F3D078]'
                        }`}
                      >
                        <Sun className="w-4 h-4" />
                        <span>ورق المدينة الكريمي</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isCream) onToggleReadingTheme();
                        }}
                        className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                          !isCream
                            ? 'royal-gold-foil border-[#F3D078] font-black'
                            : 'bg-[#EFE0BE] border-[#B89448]/45 text-[#3B2B10] hover:bg-[#E7D4AB]'
                        }`}
                      >
                        <Moon className="w-4 h-4" />
                        <span>الوضع الليلي الداكن</span>
                      </button>
                    </div>
                  </div>

                  {/* Font Size Controls */}
                  <div
                    className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                      isCream
                        ? 'bg-[#F8EFE0] border-[#C5A45E]/45'
                        : 'bg-[#071E17] border-[#D4AF37]/35'
                    }`}
                  >
                    <div>
                      <div
                        className={`text-xs font-bold ${
                          isCream ? 'text-[#473311]' : 'text-[#F3D078]'
                        }`}
                      >
                        حجم خط التلاوة
                      </div>
                      <div
                        className={`text-[11px] tabular-nums ${
                          isCream ? 'text-[#6A5229]' : 'text-slate-400'
                        }`}
                      >
                        الحجم الحالي: {toArabicDigits(fontSize)} نقطة
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onFontSizeChange((s) => Math.max(18, s - 2))}
                        className={`min-w-[44px] min-h-[44px] rounded-xl border text-sm font-bold ${
                          isCream
                            ? 'bg-[#EFE0BE] border-[#B89448]/50 text-[#3B2B10]'
                            : 'bg-[#0C2A21] border-[#D4AF37]/35 text-slate-100'
                        }`}
                      >
                        أ-
                      </button>
                      <button
                        type="button"
                        onClick={() => onFontSizeChange((s) => Math.min(38, s + 2))}
                        className={`min-w-[44px] min-h-[44px] rounded-xl border text-sm font-bold ${
                          isCream
                            ? 'bg-[#EFE0BE] border-[#B89448]/50 text-[#3B2B10]'
                            : 'bg-[#0C2A21] border-[#D4AF37]/35 text-slate-100'
                        }`}
                      >
                        أ+
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* ============================================================
               3D PAGE-FLIPPING READER VIEW
               ============================================================ */
            <div
              className="mushaf-book-perspective relative pb-4"
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
            >
              {loadingPage && !pageData ? (
                <div
                  className={`rounded-3xl border py-24 flex flex-col items-center justify-center gap-3 ${
                    isCream
                      ? 'bg-[#F9F1DF] border-[#C5A45E]/50 text-[#5D4620]'
                      : 'bg-[#071E17] border-[#D4AF37]/35 text-slate-300'
                  }`}
                >
                  <Loader2
                    className={`w-8 h-8 animate-spin ${
                      isCream ? 'text-[#8B641E]' : 'text-[#F3D078]'
                    }`}
                  />
                  <span className="text-sm font-medium tabular-nums">
                    جاري فتح الصفحة {toArabicDigits(currentPage)}...
                  </span>
                </div>
              ) : pageError ? (
                <div
                  className={`rounded-3xl border py-16 px-5 text-center space-y-4 ${
                    isCream
                      ? 'bg-[#F9F1DF] border-[#C5A45E]/50 text-[#5D4620]'
                      : 'bg-[#071E17] border-[#D4AF37]/35 text-slate-200'
                  }`}
                >
                  <p className="text-sm font-medium">{pageError}</p>
                  <button
                    type="button"
                    onClick={() => setReloadNonce((n) => n + 1)}
                    className={`min-h-[44px] px-5 py-2 rounded-xl text-xs font-bold ${
                      isCream
                        ? 'bg-[#68541E] text-[#FFFDF7]'
                        : 'royal-gold-foil font-black'
                    }`}
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : (
                <article
                  key={`${currentPage}-${flipKey}`}
                  className={`relative rounded-[24px] border-2 p-2 sm:p-3 transition-colors duration-300 ${
                    flipDirection === 'next'
                      ? 'mushaf-page-flip-next'
                      : flipDirection === 'prev'
                      ? 'mushaf-page-flip-prev'
                      : ''
                  } ${
                    isCream
                      ? 'bg-[#FBF4E3] border-[#BE9644]/75 shadow-[0_18px_40px_rgba(61,42,10,0.16)]'
                      : 'bg-[#071F17] border-[#D4AF37]/55 shadow-[0_18px_44px_rgba(0,0,0,0.55)]'
                  }`}
                  style={{
                    backgroundImage: isCream
                      ? 'radial-gradient(ellipse at center, rgba(255,253,247,0.65) 0%, rgba(244,231,203,0.45) 100%)'
                      : 'radial-gradient(ellipse at center, rgba(12,48,36,0.42) 0%, rgba(5,23,17,0.75) 100%)',
                  }}
                >
                  {/* Subtle inner double ornamental border */}
                  <div
                    className={`relative rounded-[18px] border px-7 sm:px-9 py-5 sm:py-7 min-h-[58vh] flex flex-col justify-between ${
                      isCream ? 'border-[#C6A254]/55' : 'border-[#D4AF37]/30'
                    }`}
                  >
                    {/* Spine shading cue along right edge in RTL book */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 bottom-0 right-0 w-4 rounded-r-[18px]"
                      style={{
                        background: isCream
                          ? 'linear-gradient(to left, rgba(130,96,35,0.11), transparent)'
                          : 'linear-gradient(to left, rgba(0,0,0,0.34), transparent)',
                      }}
                    />

                    {/* Subtle Edge Tap Flip Triggers (Left = Next in RTL, Right = Prev in RTL) */}
                    {currentPage > 1 && (
                      <button
                        type="button"
                        onClick={handlePrevPage}
                        aria-label="الصفحة السابقة"
                        title="الصفحة السابقة"
                        className="flex absolute right-0.5 top-1/2 -translate-y-1/2 z-20 min-w-[30px] sm:min-w-[36px] min-h-[72px] items-center justify-center rounded-xl opacity-55 hover:opacity-100 active:scale-95 transition-all"
                      >
                        <ChevronRight
                          className={`w-5 h-5 ${
                            isCream ? 'text-[#7C5A1D]' : 'text-[#F3D078]'
                          }`}
                        />
                      </button>
                    )}

                    {currentPage < TOTAL_MADINAH_PAGES && (
                      <button
                        type="button"
                        onClick={handleNextPage}
                        aria-label="الصفحة التالية"
                        title="الصفحة التالية"
                        className="flex absolute left-0.5 top-1/2 -translate-y-1/2 z-20 min-w-[30px] sm:min-w-[36px] min-h-[72px] items-center justify-center rounded-xl opacity-55 hover:opacity-100 active:scale-95 transition-all"
                      >
                        <ChevronLeft
                          className={`w-5 h-5 ${
                            isCream ? 'text-[#7C5A1D]' : 'text-[#F3D078]'
                          }`}
                        />
                      </button>
                    )}

                    {/* Page Verses Flow */}
                    <div className="space-y-5">
                      {surahSegments.map((seg) => (
                        <div key={`${seg.surahNumber}-${seg.ayahs[0]?.numberInSurah}`} className="space-y-3.5">
                          {seg.startsHere && (
                            <div className="space-y-3 text-center pt-1">
                              {/* Ornate Surah Banner */}
                              <div
                                className={`rounded-xl border px-4 py-2 font-amiri text-xl sm:text-2xl font-bold ${
                                  isCream
                                    ? 'bg-[#EFE0BE] border-[#B88B2E]/65 text-[#3B2609]'
                                    : 'bg-[#0C2F23] border-[#D4AF37]/50 text-[#F3D078]'
                                }`}
                              >
                                سورة {seg.surahNameAr}
                              </div>

                              {/* Bismillah except Al-Fatiha (1) and At-Tawbah (9) */}
                              {seg.surahNumber !== 1 && seg.surahNumber !== 9 && (
                                <div
                                  className={`font-amiri text-xl sm:text-2xl ${
                                    isCream ? 'text-[#5A3F12]' : 'text-[#F3D078]'
                                  }`}
                                >
                                  بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                                </div>
                              )}
                            </div>
                          )}

                          <div
                            className={`font-amiri text-justify leading-[2.45] select-text ${
                              isCream ? 'text-[#20160A]' : 'text-[#F8F1DF]'
                            }`}
                            style={{ fontSize: `${fontSize}px` }}
                          >
                            {seg.ayahs.map((ayah) => {
                              const isBookmarkedHere =
                                bookmark.surahNumber === ayah.surahNumber &&
                                bookmark.ayahNumber === ayah.numberInSurah;
                              return (
                                <React.Fragment key={ayah.globalNumber}>
                                  <span
                                    onClick={() =>
                                      onSaveBookmark(
                                        ayah.surahNumber,
                                        ayah.surahNameAr,
                                        ayah.numberInSurah,
                                        currentPage
                                      )
                                    }
                                    title="اضغط لحفظ علامة الوقوف عند هذه الآية"
                                    className={`cursor-pointer rounded-md px-0.5 transition-colors ${
                                      isBookmarkedHere
                                        ? isCream
                                          ? 'bg-[#E5CE9A] text-[#3B2404]'
                                          : 'bg-[#0B3C2B] text-[#6EE7B7]'
                                        : isCream
                                        ? 'hover:bg-[#F1E2C1]'
                                        : 'hover:bg-[#0D3024]'
                                    }`}
                                  >
                                    {ayah.text}
                                  </span>{' '}
                                  <span
                                    className={`inline-block text-[0.82em] tabular-nums select-none mx-0.5 ${
                                      isCream ? 'text-[#8C6114]' : 'text-[#F3D078]'
                                    }`}
                                  >
                                    ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                                  </span>{' '}
                                </React.Fragment>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Page Footer Inside Leaf */}
                    <div
                      className={`mt-6 pt-3 border-t flex items-center justify-between text-[11px] font-semibold tabular-nums ${
                        isCream
                          ? 'border-[#C6A254]/45 text-[#6D5224]'
                          : 'border-[#D4AF37]/25 text-[#9ADBC2]'
                      }`}
                    >
                      <span>اضغط على أي آية لحفظ الوقوف</span>
                      <span>صفحة {toArabicDigits(currentPage)}</span>
                    </div>
                  </div>
                </article>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Page-Flip Controls Bar (visible in reader view) */}
      {view === 'reader' && (
        <footer
          className={`shrink-0 border-t px-3 sm:px-4 py-2.5 transition-colors duration-300 ${
            isCream
              ? 'bg-[#F3E6C8] border-[#C4A25B]/45'
              : 'bg-[#071E17] border-[#D4AF37]/30'
          }`}
        >
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
            {/* In RTL, Right button = Previous Page, Left button = Next Page */}
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={handlePrevPage}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 transition-all ${
                isCream
                  ? 'bg-[#F9F0DB] border-[#B89448]/50 text-[#3B2B10] hover:bg-[#EFE0BE]'
                  : 'bg-[#0C2A21] border-[#D4AF37]/35 text-[#F3D078] hover:bg-[#11372B]'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
              <span>الصفحة السابقة</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIndexTab('page');
                setView('index');
              }}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold tabular-nums transition-colors ${
                isCream
                  ? 'text-[#4F3913] hover:bg-[#E7D4AB]'
                  : 'text-[#9ADBC2] hover:bg-[#0C2A21]'
              }`}
            >
              {toArabicDigits(currentPage)} / {toArabicDigits(TOTAL_MADINAH_PAGES)}
            </button>

            <button
              type="button"
              disabled={currentPage >= TOTAL_MADINAH_PAGES}
              onClick={handleNextPage}
              className={`min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 transition-all ${
                isCream
                  ? 'bg-[#68541E] text-[#FFFDF7] hover:bg-[#574618]'
                  : 'royal-gold-foil font-black'
              }`}
            >
              <span>الصفحة التالية</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
};
