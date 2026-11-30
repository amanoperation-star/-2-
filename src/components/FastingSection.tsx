import React, { useEffect, useState } from 'react';
import { Check, Home, Moon, Sparkles, Sunrise, Sunset } from 'lucide-react';
import { PrayerTimeData, UserSettings } from '../types';
import {
  countCompletedFastingDays,
  evaluateFastingCalculator,
  loadFastingIntent,
  loadFastingPreferences,
  saveFastingIntent,
  saveFastingPreferences,
} from '../utils/fastingCalculator';

interface FastingSectionProps {
  prayerTimes?: PrayerTimeData;
  settings: UserSettings;
  onUpdateSettings: (newSettings: Partial<UserSettings>) => void;
  onNavigateHome?: () => void;
}

export const FastingSection: React.FC<FastingSectionProps> = ({
  prayerTimes,
  settings,
  onUpdateSettings,
  onNavigateHome,
}) => {
  const initialPrefs = loadFastingPreferences();
  const [whiteDaysEnabled, setWhiteDaysEnabled] = useState<boolean>(
    settings.fastingWhiteDaysEnabled ?? initialPrefs.whiteDaysEnabled
  );
  const [monThuEnabled, setMonThuEnabled] = useState<boolean>(
    settings.fastingMonThuEnabled ?? initialPrefs.monThuEnabled
  );
  const [ashuraArafahEnabled, setAshuraArafahEnabled] = useState<boolean>(
    settings.fastingAshuraArafahEnabled ?? initialPrefs.ashuraArafahEnabled
  );
  const [showStatsInRecord, setShowStatsInRecord] = useState<boolean>(
    settings.showFastingStatsInRecord ?? initialPrefs.showFastingStatsInRecord
  );
  const [isFastingIntent, setIsFastingIntent] = useState<boolean>(() => loadFastingIntent());
  const [completedDaysCount, setCompletedDaysCount] = useState<number>(() =>
    countCompletedFastingDays()
  );

  useEffect(() => {
    setWhiteDaysEnabled(settings.fastingWhiteDaysEnabled ?? initialPrefs.whiteDaysEnabled);
    setMonThuEnabled(settings.fastingMonThuEnabled ?? initialPrefs.monThuEnabled);
    setAshuraArafahEnabled(settings.fastingAshuraArafahEnabled ?? initialPrefs.ashuraArafahEnabled);
    setShowStatsInRecord(settings.showFastingStatsInRecord ?? initialPrefs.showFastingStatsInRecord);
  }, [
    settings.fastingWhiteDaysEnabled,
    settings.fastingMonThuEnabled,
    settings.fastingAshuraArafahEnabled,
    settings.showFastingStatsInRecord,
  ]);

  useEffect(() => {
    const syncFasting = () => {
      setIsFastingIntent(loadFastingIntent());
      setCompletedDaysCount(countCompletedFastingDays());
    };
    window.addEventListener('fasting_intent_changed', syncFasting);
    return () => {
      window.removeEventListener('fasting_intent_changed', syncFasting);
    };
  }, []);

  const fastingInfo = evaluateFastingCalculator(prayerTimes?.fajr, prayerTimes?.maghrib, new Date(), {
    whiteDaysEnabled,
    monThuEnabled,
    ashuraArafahEnabled,
  });

  const handleToggleFastingIntent = () => {
    const next = !isFastingIntent;
    setIsFastingIntent(next);
    saveFastingIntent(next);
    setCompletedDaysCount(countCompletedFastingDays());
  };

  const seasonToggles = [
    {
      id: 'white_days',
      title: 'التنبيهات التلقائية للأيام البيض (١٣، ١٤، ١٥ هجري)',
      desc: 'تذكير يظهر في الصفحة الرئيسية بدءاً من مساء يوم ١٢ من كل شهر هجري',
      checked: whiteDaysEnabled,
      onToggle: () => {
        const next = !whiteDaysEnabled;
        setWhiteDaysEnabled(next);
        saveFastingPreferences({ whiteDaysEnabled: next });
        onUpdateSettings({ fastingWhiteDaysEnabled: next });
      },
    },
    {
      id: 'mon_thu',
      title: 'التنبيهات التلقائية لصيام الإثنين والخميس',
      desc: 'تذكير استباقي بدءاً من مساء يومي الأحد والأربعاء وطوال يومي الإثنين والخميس',
      checked: monThuEnabled,
      onToggle: () => {
        const next = !monThuEnabled;
        setMonThuEnabled(next);
        saveFastingPreferences({ monThuEnabled: next });
        onUpdateSettings({ fastingMonThuEnabled: next });
      },
    },
    {
      id: 'ashura_arafah',
      title: 'التنبيهات التلقائية ليوم عاشوراء وعرفة وست من شوال',
      desc: 'يشمل يوم عرفة (٩ ذو الحجة)، وتاسوعاء وعاشوراء (٩-١٠ محرم)، والست من شوال',
      checked: ashuraArafahEnabled,
      onToggle: () => {
        const next = !ashuraArafahEnabled;
        setAshuraArafahEnabled(next);
        saveFastingPreferences({ ashuraArafahEnabled: next });
        onUpdateSettings({ fastingAshuraArafahEnabled: next });
      },
    },
    {
      id: 'show_stats',
      title: 'عرض عداد «أيام الصيام المنجزة» في لوحة الإحصائيات',
      desc: 'إضافة بطاقة إجمالي أيام الصيام المنجزة داخل نافذة سِجلّ استقامة القلب',
      checked: showStatsInRecord,
      onToggle: () => {
        const next = !showStatsInRecord;
        setShowStatsInRecord(next);
        saveFastingPreferences({ showFastingStatsInRecord: next });
        onUpdateSettings({ showFastingStatsInRecord: next });
      },
    },
  ];

  return (
    <div dir="rtl" className="max-w-4xl mx-auto space-y-5 animate-fade-in text-right">
      {/* Header Banner */}
      <div
        style={{
          background: 'linear-gradient(145deg, #0E231C 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.38)',
        }}
        className="theme-keep-light relative overflow-hidden rounded-[26px] p-4 sm:p-6 shadow-[0_16px_42px_rgba(0,0,0,0.45)] space-y-4"
      >
        <div
          className="pointer-events-none absolute -top-12 -left-12 w-44 h-44 rounded-full bg-[#CFA632]/12 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#34D399]">
            <Moon className="w-4 h-4 shrink-0 text-[#F6D884]" />
            <span>الصيام والتطوع السنوي والموسمي</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3.5 py-2 rounded-xl bg-[#04120D] border border-[#CFA632]/40 text-xs font-bold text-[#F6D884]">
              أيام الصيام المنجزة:{' '}
              <span className="font-mono tabular-nums text-[#34D399]">{completedDaysCount}</span> يوم
            </div>

            {onNavigateHome && (
              <button
                type="button"
                onClick={onNavigateHome}
                style={{
                  background: 'linear-gradient(135deg, #F6D884 0%, #CFA632 100%)',
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl text-[#04120D] font-extrabold text-xs shadow-sm hover:brightness-105 active:scale-95 transition-all flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
                title="العودة إلى المواقيت الرئيسية"
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>الرئيسية</span>
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 space-y-1">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#F6D884] font-amiri">
            متابعة الصيام ومواسم التطوع المباركة
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            فعّل نية الصيام لليوم وتابع السحور والإفطار واضبط التنبيهات التلقائية للأيام البيض والإثنين والخميس وعرفة وعاشوراء بحفظ فوري.
          </p>
        </div>
      </div>

      {/* Today's Fasting Status & Times */}
      <div
        style={{
          background: 'linear-gradient(155deg, #071E17 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.35)',
        }}
        className="theme-keep-light rounded-[24px] p-4 sm:p-6 shadow-[0_14px_38px_rgba(0,0,0,0.4)] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-bold text-base sm:text-lg text-[#F6D884] font-amiri flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#34D399] shrink-0" />
              <span>حالة صيام اليوم</span>
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {fastingInfo.reminderMessage || `المناسبة الحالية: ${fastingInfo.occasionTitle}`}
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleFastingIntent}
            className={`min-h-[44px] px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shrink-0 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
              isFastingIntent
                ? 'bg-[#34D399] text-[#04120D] shadow-[0_0_18px_rgba(52,211,153,0.4)]'
                : 'bg-gradient-to-r from-[#F6D884] to-[#CFA632] text-[#04120D] hover:brightness-105 shadow-md'
            }`}
          >
            {isFastingIntent ? (
              <>
                <Check className="w-4 h-4 stroke-[3] shrink-0" />
                <span>تم تفعيل نية الصيام ✓</span>
              </>
            ) : (
              <span>نويت صيام اليوم ✓</span>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#CFA632]/20">
          <div className="p-3.5 rounded-2xl bg-[#04120D]/90 border border-[#CFA632]/25 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#071E17] border border-[#34D399]/35 flex items-center justify-center shrink-0">
                <Sunrise className="w-4 h-4 text-[#34D399]" />
              </div>
              <div>
                <span className="text-xs text-slate-300 block">وقت السحور والإمساك المقترح</span>
                <span className="text-[11px] text-slate-400">قبل أذان الفجر بـ ١٠ دقائق</span>
              </div>
            </div>
            <span className="font-mono tabular-nums text-[#34D399] text-base font-extrabold shrink-0">
              {fastingInfo.suhoorTimeStr}
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#04120D]/90 border border-[#CFA632]/25 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#071E17] border border-[#CFA632]/40 flex items-center justify-center shrink-0">
                <Sunset className="w-4 h-4 text-[#F6D884]" />
              </div>
              <div>
                <span className="text-xs text-slate-300 block">وقت الإفطار (أذان المغرب)</span>
                <span className="text-[11px] text-slate-400">حسب توقيت موقعك الحالي</span>
              </div>
            </div>
            <span className="font-mono tabular-nums text-[#F6D884] text-base font-extrabold shrink-0">
              {prayerTimes?.maghrib || '17:59'}
            </span>
          </div>
        </div>
      </div>

      {/* Auto Alerts Preferences */}
      <div
        style={{
          background: 'linear-gradient(155deg, #071E17 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.35)',
        }}
        className="theme-keep-light rounded-[24px] p-4 sm:p-6 shadow-[0_14px_38px_rgba(0,0,0,0.4)] space-y-3"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#CFA632]/20">
          <h3 className="font-bold text-base sm:text-lg text-[#F6D884] font-amiri">
            ❖ التنبيهات التلقائية لمواسم الصيام ❖
          </h3>
          <span className="text-[11px] font-bold text-[#34D399]">حفظ تلقائي فوري</span>
        </div>

        <div className="space-y-2.5">
          {seasonToggles.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 p-3.5 sm:p-4 rounded-2xl bg-[#04120D]/85 border border-[#CFA632]/20 hover:border-[#CFA632]/45 transition-colors"
            >
              <div className="space-y-0.5 text-right min-w-0">
                <div className="text-xs sm:text-sm font-bold text-white leading-snug">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-300 leading-relaxed">{item.desc}</div>
              </div>

              <button
                type="button"
                onClick={item.onToggle}
                role="switch"
                aria-checked={item.checked}
                aria-label={item.title}
                className={`relative w-12 h-7 min-h-[28px] rounded-full transition-colors shrink-0 border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                  item.checked
                    ? 'bg-[#34D399] border-emerald-300'
                    : 'bg-slate-800 border-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    item.checked ? 'left-1' : 'right-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
