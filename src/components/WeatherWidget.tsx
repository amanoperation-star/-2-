import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Sun,
  CloudSun,
  Cloud,
  CloudRain,
  CloudLightning,
  CloudSnow,
  CloudFog,
  Wind,
  Droplets,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  X,
  Gauge,
  Compass,
  Sunrise,
  Sunset,
  Check,
  Copy,
  Umbrella,
  Thermometer,
} from 'lucide-react';
import { CityLocation } from '../types';
import {
  WeatherData,
  fetchWeather,
  formatTemp,
  getUvLabelAr,
  getWeatherPrayerGuidanceAr,
} from '../utils/weatherService';

interface WeatherWidgetProps {
  currentLocation: CityLocation;
  compact?: boolean;
  showFullStripOnMobile?: boolean;
}

const WEATHER_UNIT_STORAGE_KEY = 'mihrab_weather_unit';

export const WeatherWidget: React.FC<WeatherWidgetProps> = ({
  currentLocation,
  compact = false,
  showFullStripOnMobile = false,
}) => {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshSuccess, setRefreshSuccess] = useState<boolean>(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);
  const [unit, setUnit] = useState<'C' | 'F'>(() => {
    if (typeof window === 'undefined') return 'C';
    try {
      return window.localStorage.getItem(WEATHER_UNIT_STORAGE_KEY) === 'F' ? 'F' : 'C';
    } catch {
      return 'C';
    }
  });
  const [selectedHourIdx, setSelectedHourIdx] = useState<number>(0);
  const [expandedDayIdx, setExpandedDayIdx] = useState<number>(0);
  const [copiedDua, setCopiedDua] = useState<boolean>(false);

  const loadWeather = useCallback(
    async (forceRefresh: boolean = false) => {
      setLoading(true);
      try {
        const data = await fetchWeather(
          currentLocation.lat,
          currentLocation.lng,
          currentLocation.id,
          forceRefresh
        );
        setWeather(data);
        setSelectedHourIdx(0);
        if (forceRefresh && !data.isFallback) {
          setRefreshSuccess(true);
          window.setTimeout(() => setRefreshSuccess(false), 2200);
        }
      } catch (e) {
        console.warn('Weather fetch error:', e);
      } finally {
        setLoading(false);
      }
    },
    [currentLocation.lat, currentLocation.lng, currentLocation.id]
  );

  useEffect(() => {
    void loadWeather(false);
    const intervalId = window.setInterval(() => {
      void loadWeather(true);
    }, 15 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [loadWeather]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => {
      if (weather?.isFallback) {
        void loadWeather(true);
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [weather?.isFallback, loadWeather]);

  useEffect(() => {
    if (!isDetailsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsDetailsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isDetailsOpen]);

  const handleToggleUnit = (nextUnit: 'C' | 'F') => {
    setUnit(nextUnit);
    try {
      window.localStorage.setItem(WEATHER_UNIT_STORAGE_KEY, nextUnit);
    } catch {
      // ignore storage errors
    }
  };

  const handleCopyDua = (duaText: string) => {
    if (!duaText || typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(duaText);
    setCopiedDua(true);
    window.setTimeout(() => setCopiedDua(false), 2000);
  };

  const renderIcon = (type?: WeatherData['iconType'], sizeClass: string = 'w-5 h-5') => {
    switch (type) {
      case 'sun':
        return <Sun className={`${sizeClass} text-amber-400 animate-spin-slow`} />;
      case 'cloud-sun':
        return <CloudSun className={`${sizeClass} text-amber-300`} />;
      case 'cloud':
        return <Cloud className={`${sizeClass} text-slate-300`} />;
      case 'rain':
        return <CloudRain className={`${sizeClass} text-sky-400`} />;
      case 'storm':
        return <CloudLightning className={`${sizeClass} text-amber-400`} />;
      case 'snow':
        return <CloudSnow className={`${sizeClass} text-sky-200`} />;
      case 'fog':
        return <CloudFog className={`${sizeClass} text-slate-300`} />;
      default:
        return <CloudSun className={`${sizeClass} text-amber-300`} />;
    }
  };

  const activeTempStr = formatTemp(weather?.temperature ?? 23, unit);
  const feelsLikeStr = formatTemp(weather?.feelsLike ?? weather?.temperature ?? 23, unit);
  const uvInfo = getUvLabelAr(weather?.uvIndex);
  const guidance = weather ? getWeatherPrayerGuidanceAr(weather) : null;

  const weekTempBounds = useMemo(() => {
    if (!weather?.daily || weather.daily.length === 0) {
      return { min: 10, max: 35 };
    }
    const mins = weather.daily.map((d) => d.tempMin);
    const maxs = weather.daily.map((d) => d.tempMax);
    return {
      min: Math.min(...mins),
      max: Math.max(...maxs),
    };
  }, [weather?.daily]);

  const selectedHour = weather?.hourly?.[selectedHourIdx] || null;

  const renderDetailsSheet = () => {
    if (!isDetailsOpen || typeof document === 'undefined') return null;

    const todayHigh = weather?.daily?.[0]?.tempMax;
    const todayLow = weather?.daily?.[0]?.tempMin;

    return createPortal(
      <div
        dir="rtl"
        role="dialog"
        aria-modal="true"
        aria-label={`تفاصيل الطقس في ${currentLocation.nameAr}`}
        className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-150"
        style={{ fontFamily: "'Cairo', sans-serif" }}
        onClick={() => setIsDetailsOpen(false)}
      >
        <div
          className="w-full sm:max-w-xl max-h-[88vh] bg-[#061A14] border border-[#D4AF37]/40 rounded-t-3xl sm:rounded-3xl shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-slate-100 flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile grab handle */}
          <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-10 h-1.5 rounded-full bg-[#D4AF37]/35" />
          </div>

          {/* Modal Header */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#D4AF37]/20 flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-[#F3D078] truncate">
                الطقس في {currentLocation.nameAr}
              </h2>
              <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5 tabular-nums">
                <span>{currentLocation.countryAr}</span>
                {weather?.updatedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>تحديث {weather.updatedAt}</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {/* Unit Segmented Control */}
              <div
                className="flex items-center p-1 rounded-xl bg-[#04110D] border border-[#D4AF37]/25"
                role="group"
                aria-label="وحدة الحرارة"
              >
                <button
                  type="button"
                  onClick={() => handleToggleUnit('C')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 ${
                    unit === 'C'
                      ? 'bg-[#D4AF37] text-[#04110D]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  °C
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleUnit('F')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 ${
                    unit === 'F'
                      ? 'bg-[#D4AF37] text-[#04110D]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  °F
                </button>
              </div>

              <button
                type="button"
                onClick={() => void loadWeather(true)}
                disabled={loading}
                title="تحديث حالة الطقس الآن"
                aria-label="تحديث حالة الطقس الآن"
                className="min-h-[42px] min-w-[42px] px-2.5 rounded-xl bg-[#0A261D] hover:bg-[#0F3529] border border-[#D4AF37]/35 text-[#F3D078] flex items-center justify-center gap-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {refreshSuccess && !loading ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                )}
                <span className="hidden sm:inline">
                  {loading ? 'جاري التحديث' : refreshSuccess ? 'تم التحديث' : 'تحديث'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                title="إغلاق"
                aria-label="إغلاق نافذة الطقس"
                className="min-h-[42px] min-w-[42px] rounded-xl bg-[#0A261D] hover:bg-rose-950/60 border border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-rose-200 flex items-center justify-center transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
            {weather?.isFallback && (
              <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
                <span>تعذر الاتصال بخادم الطقس المباشر؛ تُعرض أحدث بيانات متاحة.</span>
                <button
                  type="button"
                  onClick={() => void loadWeather(true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 font-bold whitespace-nowrap shrink-0"
                >
                  إعادة المحاولة
                </button>
              </div>
            )}

            {/* Hero Current Summary */}
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#D4AF37]/15">
              <div className="flex items-center gap-3.5">
                <div className="w-16 h-16 rounded-2xl bg-[#0A261D] border border-[#D4AF37]/30 flex items-center justify-center shrink-0">
                  {renderIcon(weather?.iconType, 'w-9 h-9')}
                </div>
                <div>
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className="text-4xl font-black text-[#F3D078] font-mono tabular-nums"
                      dir="ltr"
                    >
                      {activeTempStr}
                    </span>
                    <span className="text-sm sm:text-base font-bold text-slate-100">
                      {weather?.descriptionAr || 'غائم جزئياً'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mt-1 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Thermometer className="w-3.5 h-3.5 text-[#D4AF37]" />
                      <span>المحسوسة {feelsLikeStr}</span>
                    </span>
                    {typeof todayHigh === 'number' && typeof todayLow === 'number' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr">
                          {formatTemp(todayHigh, unit)} / {formatTemp(todayLow, unit)}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 Key Metrics Grid (clean unboxed metrics with hairline surface) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-2xl bg-[#08221A] border border-[#D4AF37]/20">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span>الرطوبة</span>
                </div>
                <p className="text-base font-bold text-sky-300 font-mono tabular-nums mt-1">
                  {weather?.humidity ?? 50}%
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-[#08221A] border border-[#D4AF37]/20">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Wind className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>الرياح</span>
                </div>
                <p className="text-base font-bold text-emerald-300 font-mono tabular-nums mt-1">
                  {weather?.windSpeed ?? 10} كم/س
                </p>
                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                  {weather?.windDirectionAr || 'شمالية'}
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-[#08221A] border border-[#D4AF37]/20">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Gauge className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>الضغط الجوي</span>
                </div>
                <p className="text-base font-bold text-amber-200 font-mono tabular-nums mt-1">
                  {weather?.pressure ?? 1013} hPa
                </p>
              </div>

              <div className="p-3 rounded-2xl bg-[#08221A] border border-[#D4AF37]/20">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>الأشعة UV</span>
                </div>
                <p className="text-sm font-bold text-slate-100 tabular-nums mt-1">
                  {uvInfo.label}
                </p>
                <p className="text-[11px] text-slate-400 tabular-nums mt-0.5">
                  غيوم {weather?.cloudCover ?? 0}%
                </p>
              </div>
            </div>

            {/* Interactive Hourly Forecast */}
            {weather?.hourly && weather.hourly.length > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-[#F3D078]">
                    توقعات الساعات القادمة
                  </h3>
                  {selectedHour && (
                    <span className="text-[11px] text-slate-300 tabular-nums truncate">
                      {selectedHour.hourLabelAr} · {selectedHour.descriptionAr} · مطر{' '}
                      {selectedHour.precipitationProbability}%
                    </span>
                  )}
                </div>

                <div className="flex items-stretch gap-2 overflow-x-auto pb-1.5 no-scrollbar touch-pan-x">
                  {weather.hourly.slice(0, 18).map((item, idx) => {
                    const isSelected = idx === selectedHourIdx;
                    return (
                      <button
                        key={item.timeIso}
                        type="button"
                        onClick={() => setSelectedHourIdx(idx)}
                        className={`min-w-[68px] min-h-[88px] px-2.5 py-2 rounded-2xl border flex flex-col items-center justify-between gap-1.5 transition-all shrink-0 ${
                          isSelected
                            ? 'bg-[#0E3126] border-[#F3D078] text-[#F3D078] shadow-md'
                            : 'bg-[#08221A] border-[#D4AF37]/20 text-slate-200 hover:border-[#D4AF37]/50'
                        }`}
                      >
                        <span className="text-[11px] font-medium whitespace-nowrap">
                          {item.hourLabelAr}
                        </span>
                        {renderIcon(item.iconType, 'w-5 h-5')}
                        <span className="text-xs font-bold font-mono tabular-nums" dir="ltr">
                          {formatTemp(item.temperature, unit)}
                        </span>
                        {item.precipitationProbability > 0 && (
                          <span className="text-[10px] text-sky-300 font-mono tabular-nums inline-flex items-center gap-0.5">
                            <Umbrella className="w-2.5 h-2.5" />
                            {item.precipitationProbability}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Interactive 7-Day Forecast */}
            {weather?.daily && weather.daily.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs sm:text-sm font-bold text-[#F3D078]">
                  توقعات الأسبوع
                </h3>
                <div className="divide-y divide-[#D4AF37]/15 rounded-2xl bg-[#08221A] border border-[#D4AF37]/20 overflow-hidden">
                  {weather.daily.map((day, idx) => {
                    const isExpanded = expandedDayIdx === idx;
                    const rangeSpan = Math.max(1, weekTempBounds.max - weekTempBounds.min);
                    const leftPct = ((day.tempMin - weekTempBounds.min) / rangeSpan) * 100;
                    const widthPct = Math.max(
                      12,
                      ((day.tempMax - day.tempMin) / rangeSpan) * 100
                    );

                    return (
                      <div key={day.dateIso}>
                        <button
                          type="button"
                          onClick={() => setExpandedDayIdx(isExpanded ? -1 : idx)}
                          className="w-full min-h-[48px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-[#0D2E24] transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-[96px]">
                            {renderIcon(day.iconType, 'w-4 h-4 shrink-0')}
                            <div className="text-right">
                              <span className="text-xs font-bold text-slate-100 block">
                                {day.dayNameAr}
                              </span>
                              <span className="text-[10px] text-slate-400 tabular-nums">
                                {day.dateLabelAr}
                              </span>
                            </div>
                          </div>

                          <div className="flex-1 flex items-center gap-2 max-w-[170px]" dir="ltr">
                            <span className="text-[11px] text-slate-400 font-mono tabular-nums w-8 text-right">
                              {formatTemp(day.tempMin, unit)}
                            </span>
                            <div className="flex-1 h-1.5 rounded-full bg-[#04110D] relative overflow-hidden">
                              <div
                                className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-sky-400 via-[#F3D078] to-amber-500"
                                style={{
                                  left: `${Math.min(88, Math.max(0, leftPct))}%`,
                                  width: `${Math.min(100, widthPct)}%`,
                                }}
                              />
                            </div>
                            <span className="text-[11px] text-[#F3D078] font-bold font-mono tabular-nums w-8">
                              {formatTemp(day.tempMax, unit)}
                            </span>
                          </div>

                          <span className="text-slate-400 shrink-0">
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-[#D4AF37]" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="px-3.5 pb-3 pt-1 bg-[#051611] text-xs text-slate-300 grid grid-cols-2 sm:grid-cols-4 gap-2 border-t border-[#D4AF37]/10">
                            <div className="flex items-center gap-1.5">
                              <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                              <span>الشروق: {day.sunrise}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Sunset className="w-3.5 h-3.5 text-orange-300 shrink-0" />
                              <span>الغروب: {day.sunset}</span>
                            </div>
                            <div className="flex items-center gap-1.5 tabular-nums">
                              <Umbrella className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              <span>المطر: {day.precipitationProbMax}%</span>
                            </div>
                            <div className="flex items-center gap-1.5 tabular-nums">
                              <Wind className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>الرياح: {day.windSpeedMax} كم/س</span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Islamic & Prayer Guidance */}
            {guidance && (
              <div className="p-3.5 rounded-2xl bg-[#08221A] border border-[#D4AF37]/25 space-y-1.5">
                <p className="text-xs font-bold text-[#F3D078]">{guidance.titleAr}</p>
                <p className="text-xs text-slate-200 leading-relaxed">{guidance.bodyAr}</p>
                {guidance.duaAr && (
                  <div className="pt-2 mt-1 border-t border-[#D4AF37]/15 flex items-start justify-between gap-2">
                    <p className="text-sm font-amiri text-emerald-200 leading-relaxed">
                      «{guidance.duaAr}»
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyDua(guidance.duaAr!)}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0C2D22] hover:bg-[#113D2F] border border-[#D4AF37]/30 text-[#F3D078] text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      {copiedDua ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedDua ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>,
      document.body
    );
  };

  if (showFullStripOnMobile) {
    return (
      <>
        <div
          className="w-full flex items-center justify-between gap-1 px-2.5 py-1 rounded-xl bg-[#071E17] border border-[#D4AF37]/35 hover:border-[#F3D078]/70 text-xs text-slate-100 shadow-inner transition-colors"
          title={`اضغط لعرض تفاصيل وتوقعات الطقس في ${currentLocation.nameAr}`}
        >
          <button
            type="button"
            onClick={() => setIsDetailsOpen(true)}
            aria-label={`عرض تفاصيل الطقس في ${currentLocation.nameAr}: ${activeTempStr} ${weather?.descriptionAr || ''}`}
            className="flex-1 min-w-0 min-h-[36px] flex items-center justify-between gap-2 text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D078]/60 rounded-lg px-1 active:scale-[0.99] transition-transform"
          >
            <div className="flex items-center gap-2 min-w-0">
              {loading ? (
                <RefreshCw className="w-4 h-4 text-[#D4AF37] animate-spin shrink-0" />
              ) : (
                <span className="shrink-0">{renderIcon(weather?.iconType)}</span>
              )}
              <span className="font-bold text-[#F3D078] font-mono tabular-nums shrink-0" dir="ltr">
                {activeTempStr}
              </span>
              <span className="text-slate-100 font-semibold truncate">
                {weather?.descriptionAr || 'جاري التحميل...'}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-[11px] tabular-nums">
              <span className="text-[#D4AF37]/35" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1 text-sky-300 font-mono">
                <Droplets className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                <span>{weather?.humidity ?? 48}%</span>
              </span>
              <span className="text-[#D4AF37]/35" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1 text-[#34D399] font-mono">
                <Wind className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{weather?.windSpeed ?? 8} كم/س</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#D4AF37]/80 shrink-0" aria-hidden="true" />
            </div>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void loadWeather(true);
            }}
            disabled={loading}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#D4AF37]/85 hover:text-[#F3D078] hover:bg-[#0B2B21] active:scale-95 transition-all shrink-0 disabled:opacity-60"
            title="تحديث الطقس الآن"
            aria-label="تحديث حالة الطقس الآن"
          >
            {refreshSuccess && !loading ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            )}
          </button>
        </div>
        {renderDetailsSheet()}
      </>
    );
  }

  if (compact) {
    return (
      <>
        <div
          className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#041d17]/90 border border-[#e5b869]/35 hover:border-[#F3D078]/75 text-xs text-slate-200 backdrop-blur-md whitespace-nowrap shadow-inner transition-colors"
          title={`اضغط لعرض تفاصيل وتوقعات الطقس في ${currentLocation.nameAr}`}
        >
          <button
            type="button"
            onClick={() => setIsDetailsOpen(true)}
            aria-label={`عرض تفاصيل الطقس في ${currentLocation.nameAr}`}
            className="flex items-center gap-2 min-h-[32px] px-1.5 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3D078]/60"
          >
            {loading ? (
              <RefreshCw className="w-3.5 h-3.5 text-[#e5b869] animate-spin shrink-0" />
            ) : (
              <span className="shrink-0">{renderIcon(weather?.iconType)}</span>
            )}
            <span className="font-bold text-[#fbbf24] font-mono tabular-nums" dir="ltr">
              {activeTempStr}
            </span>
            <span className="text-slate-200 font-medium text-[11px]">
              {weather?.descriptionAr || 'غائم جزئياً'}
            </span>
            <span className="hidden lg:inline text-[#e5b869]/40" aria-hidden="true">|</span>
            <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-sky-300 font-mono tabular-nums">
              <Droplets className="w-3 h-3 text-sky-400 shrink-0" aria-hidden="true" />
              <span>{weather?.humidity ?? 44}%</span>
            </span>
            <span className="hidden lg:inline text-[#e5b869]/40" aria-hidden="true">|</span>
            <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-emerald-300 font-mono tabular-nums">
              <Wind className="w-3 h-3 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{weather?.windSpeed ?? 18} كم/س</span>
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-[#e5b869]/80 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void loadWeather(true);
            }}
            disabled={loading}
            title="تحديث الطقس الآن"
            aria-label="تحديث حالة الطقس"
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-full text-[#e5b869]/80 hover:text-[#fbbf24] hover:bg-white/5 transition-colors shrink-0 disabled:opacity-60"
          >
            {refreshSuccess && !loading ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            )}
          </button>
        </div>
        {renderDetailsSheet()}
      </>
    );
  }

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsDetailsOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsDetailsOpen(true);
          }
        }}
        className="bg-slate-900/70 hover:bg-slate-900/85 border border-emerald-900/40 hover:border-amber-400/40 rounded-2xl p-4 shadow-lg backdrop-blur-md flex items-center justify-between gap-4 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/60">
            {loading ? (
              <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin" />
            ) : (
              renderIcon(weather?.iconType)
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black text-amber-300 font-mono tabular-nums" dir="ltr">
                {activeTempStr}
              </span>
              <span className="text-xs text-emerald-300 font-medium">
                · {weather?.descriptionAr || 'أجواء معتدلة'}
              </span>
            </div>
            <span className="text-xs text-slate-400 block mt-0.5">
              حالة الطقس في {currentLocation.nameAr} · اضغط للتوقعات
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-300">
          <div className="flex items-center gap-1 bg-slate-950/50 px-2.5 py-1.5 rounded-lg border border-slate-800 tabular-nums" title="الرطوبة">
            <Droplets className="w-3.5 h-3.5 text-sky-400" />
            <span className="font-mono">{weather?.humidity ?? 50}%</span>
          </div>
          <div className="flex items-center gap-1 bg-slate-950/50 px-2.5 py-1.5 rounded-lg border border-slate-800 tabular-nums" title="سرعة الرياح">
            <Wind className="w-3.5 h-3.5 text-teal-400" />
            <span className="font-mono">{weather?.windSpeed ?? 12} كم/س</span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void loadWeather(true);
            }}
            disabled={loading}
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 transition-colors"
            title="تحديث الطقس"
            aria-label="تحديث الطقس"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>
      {renderDetailsSheet()}
    </>
  );
};
