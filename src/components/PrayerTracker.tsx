import React, { useState } from 'react';
import { CheckCircle2, Circle, Calendar, Award } from 'lucide-react';
import { PrayerTrackerEntry } from '../types';
import { DailyStreakTrackerCard } from './PostPrayerCheckinCard';
import {
  CheckinPrayerKey,
  DailyCheckinState,
  PrayerCheckinItem,
  loadTodayCheckinState,
  toggleCheckinField,
} from '../utils/postPrayerCheckinData';

export type DailyPrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

const PRAYERS_LIST: { key: DailyPrayerKey; nameAr: string }[] = [
  { key: 'fajr', nameAr: 'الفجر' },
  { key: 'dhuhr', nameAr: 'الظهر' },
  { key: 'asr', nameAr: 'العصر' },
  { key: 'maghrib', nameAr: 'المغرب' },
  { key: 'isha', nameAr: 'العشاء' },
];

interface PrayerTrackerProps {
  checkinState?: DailyCheckinState;
  onToggleCheckinField?: (
    prayerKey: CheckinPrayerKey,
    field: keyof PrayerCheckinItem,
    forceValue?: boolean
  ) => void;
}

export const PrayerTracker: React.FC<PrayerTrackerProps> = ({
  checkinState: controlledCheckinState,
  onToggleCheckinField,
}) => {
  const [internalCheckinState, setInternalCheckinState] = useState<DailyCheckinState>(() =>
    loadTodayCheckinState()
  );
  const activeCheckinState = controlledCheckinState ?? internalCheckinState;
  const handleToggleStreakField = (
    prayerKey: CheckinPrayerKey,
    field: keyof PrayerCheckinItem,
    forceValue?: boolean
  ) => {
    if (onToggleCheckinField) {
      onToggleCheckinField(prayerKey, field, forceValue);
    } else {
      setInternalCheckinState(toggleCheckinField(prayerKey, field, forceValue));
    }
  };
  const getTodayStr = () => new Date().toISOString().split('T')[0];

  const [history, setHistory] = useState<Record<string, PrayerTrackerEntry>>(() => {
    try {
      const saved = localStorage.getItem('al_mawaqeet_prayer_tracker');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const todayStr = getTodayStr();

  const todayEntry: PrayerTrackerEntry = history[todayStr] || {
    date: todayStr,
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
    fajrMosque: false,
    dhuhrMosque: false,
    asrMosque: false,
    maghribMosque: false,
    ishaMosque: false,
  };

  const saveHistory = (newHistory: Record<string, PrayerTrackerEntry>) => {
    setHistory(newHistory);
    try {
      localStorage.setItem('al_mawaqeet_prayer_tracker', JSON.stringify(newHistory));
    } catch (e) {
      console.warn('Failed saving prayer tracker:', e);
    }
  };

  const togglePrayer = (prayerKey: DailyPrayerKey, field: 'completed' | 'mosque') => {
    const updatedToday = { ...todayEntry };
    if (field === 'completed') {
      updatedToday[prayerKey] = !updatedToday[prayerKey];
      if (!updatedToday[prayerKey]) {
        const mosqueKey = `${prayerKey}Mosque` as keyof PrayerTrackerEntry;
        (updatedToday as Record<string, unknown>)[mosqueKey] = false;
      }
    } else {
      const mosqueKey = `${prayerKey}Mosque` as keyof PrayerTrackerEntry;
      const nextMosque = !(todayEntry[mosqueKey] as boolean);
      (updatedToday as Record<string, unknown>)[mosqueKey] = nextMosque;
      if (nextMosque) {
        updatedToday[prayerKey] = true;
      }
    }

    saveHistory({
      ...history,
      [todayStr]: updatedToday,
    });
  };

  const getWeeklyStats = () => {
    let totalCompleted = 0;
    const totalPossible = 7 * 5;
    let mosqueCount = 0;

    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dStr = d.toISOString().split('T')[0];
      const entry = history[dStr];
      if (entry) {
        PRAYERS_LIST.forEach((p) => {
          if (entry[p.key]) totalCompleted++;
          const mosqueKey = `${p.key}Mosque` as keyof PrayerTrackerEntry;
          if (entry[mosqueKey]) mosqueCount++;
        });
      }
    }

    const percentage = Math.round((totalCompleted / totalPossible) * 100);
    return { percentage, totalCompleted, mosqueCount };
  };

  const weeklyStats = getWeeklyStats();
  const todayCompletedCount = PRAYERS_LIST.filter((p) => todayEntry[p.key]).length;

  return (
    <div dir="rtl" className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      {/* Header & Stats Banner — Unified Royal Emerald & Gold Mihrab */}
      <div
        style={{
          background: 'linear-gradient(145deg, #0E231C 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.42)',
        }}
        className="theme-keep-light rounded-[26px] p-5 sm:p-7 shadow-[0_16px_42px_rgba(0,0,0,0.45)] flex flex-col md:flex-row items-center justify-between gap-5"
      >
        <div className="space-y-2 text-center md:text-right">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#34D399]">
            <Award className="w-4 h-4 text-[#F6D884] shrink-0" />
            <span>متتبع الصلوات اليومية</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-[#F6D884] font-amiri">
            متابعة أداء الصلوات في وقتها وفي المسجد
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            قال رسول الله ﷺ: «أحب الأعمال إلى الله الصلاة على وقتها»
          </p>
        </div>

        {/* Weekly Score Summary */}
        <div className="flex items-center gap-4 bg-[#04120D]/90 px-5 py-4 rounded-2xl border border-[#CFA632]/35 shadow-inner shrink-0">
          <div className="text-center">
            <div className="text-3xl font-black text-[#34D399] font-mono tabular-nums">
              {weeklyStats.percentage}%
            </div>
            <span className="text-[11px] text-slate-300 block mt-0.5">الالتزام الأسبوعي</span>
          </div>
          <div className="w-px h-10 bg-[#CFA632]/25" />
          <div className="text-center">
            <div className="text-2xl font-black text-[#F6D884] font-mono tabular-nums">
              {weeklyStats.mosqueCount}
            </div>
            <span className="text-[11px] text-slate-300 block mt-0.5">في المسجد جماعة</span>
          </div>
        </div>
      </div>

      {/* Compact Single-Line Expandable Post-Prayer Daily Streak Tracker */}
      <DailyStreakTrackerCard
        checkinState={activeCheckinState}
        onToggleField={handleToggleStreakField}
      />

      {/* Today Checklist Cards */}
      <div
        style={{
          background: 'linear-gradient(155deg, #071E17 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.35)',
        }}
        className="theme-keep-light rounded-[26px] p-5 sm:p-7 shadow-[0_14px_38px_rgba(0,0,0,0.45)] space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#CFA632]/20 pb-4 flex-wrap gap-2">
          <h3 className="text-lg font-bold text-[#F6D884] font-amiri flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#34D399] shrink-0" />
            <span>صلوات اليوم (اضغط لتعليم ما صليته):</span>
          </h3>
          <span className="text-xs text-slate-300 font-mono tabular-nums">
            المكتمل اليوم: <strong className="text-[#34D399] text-base">{todayCompletedCount}</strong> / 5
          </span>
        </div>

        <div className="space-y-3">
          {PRAYERS_LIST.map((prayer) => {
            const isDone = todayEntry[prayer.key];
            const mosqueKey = `${prayer.key}Mosque` as keyof PrayerTrackerEntry;
            const isMosque = !!todayEntry[mosqueKey];

            return (
              <div
                key={prayer.key}
                className={`p-4 md:p-5 rounded-2xl border transition-all flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 ${
                  isDone
                    ? 'bg-[#0A241C] border-[#34D399]/60 shadow-md ring-1 ring-[#34D399]/25'
                    : 'bg-[#04120D]/85 border-[#CFA632]/20 hover:border-[#CFA632]/45'
                }`}
              >
                {/* Prayer Name & Status */}
                <div className="text-right">
                  <h4 className="text-xl font-bold text-white font-amiri tracking-wide">
                    صلاة {prayer.nameAr}
                  </h4>
                  <span className="text-xs text-slate-300">
                    {isMosque
                      ? 'صُليت في بيت من بيوت الله مع الجماعة'
                      : isDone
                      ? 'تمت الصلاة والحمد لله'
                      : 'بانتظار أدائها'}
                  </span>
                </div>

                {/* Action buttons (>=44px touch target & TV focus ring) */}
                <div className="flex flex-wrap items-center gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => togglePrayer(prayer.key, 'mosque')}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                      isMosque
                        ? 'bg-gradient-to-r from-[#F6D884] to-[#CFA632] text-[#04120D] border-[#F6D884] shadow'
                        : 'bg-[#071E17] border-[#CFA632]/30 text-slate-300 hover:text-[#F6D884]'
                    }`}
                  >
                    <span>🕌 في المسجد جماعة</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => togglePrayer(prayer.key, 'completed')}
                    className={`min-h-[44px] flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all border whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884] ${
                      isDone
                        ? 'bg-[#34D399] text-[#04120D] border-emerald-300 shadow-md'
                        : 'bg-[#071E17] border-[#CFA632]/30 text-slate-200 hover:border-[#F6D884]/60'
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-4 h-4 fill-current shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{isDone ? 'تمت الصلاة في وقتها ✓' : 'لم تُسجَّل بعد'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
