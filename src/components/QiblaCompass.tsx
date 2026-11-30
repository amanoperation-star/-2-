import React, { useState, useEffect } from 'react';
import { Compass, LocateFixed, Loader2, MapPin, RotateCw } from 'lucide-react';
import { CityLocation } from '../types';
import { calculateQiblaDirection } from '../utils/prayerCalculator';
import { calculateDistanceToMakkahKm } from '../utils/gpsLocation';

interface QiblaCompassProps {
  currentLocation: CityLocation;
  onDetectGpsLocation?: () => Promise<{ ok: boolean; message: string }>;
}

export const QiblaCompass: React.FC<QiblaCompassProps> = ({
  currentLocation,
  onDetectGpsLocation,
}) => {
  const [heading, setHeading] = useState<number>(0);
  const [manualRotation, setManualRotation] = useState<number>(0);
  const [isDetectingGps, setIsDetectingGps] = useState<boolean>(false);
  const [gpsStatusMsg, setGpsStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const qiblaAngle = calculateQiblaDirection(currentLocation.lat, currentLocation.lng);
  const distanceToMakkahKm = calculateDistanceToMakkahKm(currentLocation.lat, currentLocation.lng);

  useEffect(() => {
    // Try to use DeviceOrientation API if available on mobile
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha !== null) {
        setHeading(e.alpha);
      }
    };

    if (window.DeviceOrientationEvent) {
      window.addEventListener('deviceorientation', handleOrientation, true);
    }

    return () => {
      if (window.DeviceOrientationEvent) {
        window.removeEventListener('deviceorientation', handleOrientation, true);
      }
    };
  }, []);

  const totalRotation = (qiblaAngle - heading + manualRotation) % 360;

  const handleGpsClick = async () => {
    if (!onDetectGpsLocation || isDetectingGps) return;
    setIsDetectingGps(true);
    setGpsStatusMsg(null);
    try {
      const res = await onDetectGpsLocation();
      setGpsStatusMsg({ ok: res.ok, text: res.message });
    } finally {
      setIsDetectingGps(false);
    }
  };

  return (
    <div dir="rtl" className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div
        style={{
          background: 'linear-gradient(155deg, #071E17 0%, #04120D 100%)',
          border: '1px solid rgba(207, 166, 50, 0.42)',
        }}
        className="theme-keep-light relative overflow-hidden rounded-[26px] p-5 sm:p-8 text-center shadow-[0_18px_46px_rgba(0,0,0,0.5)]"
      >
        <div
          className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-[#CFA632]/10 blur-2xl"
          aria-hidden="true"
        />

        <div className="relative z-10 inline-flex items-center gap-2 text-xs font-bold text-[#34D399] mb-2">
          <Compass className="w-4 h-4 text-[#F6D884] shrink-0" />
          <span>تحديد اتجاه القبلة بدقة</span>
        </div>

        <h2 className="relative z-10 text-2xl sm:text-3xl font-bold text-[#F6D884] font-amiri mb-2">
          الوجهة نحو الكعبة المشرفة
        </h2>

        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 mb-5">
          <p className="text-slate-200 text-xs sm:text-sm flex items-center justify-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#34D399] shrink-0" />
            <span>
              الموقع الحالي:{' '}
              <strong className="text-white">
                {currentLocation.nameAr} ({currentLocation.countryAr})
              </strong>
            </span>
          </p>

          {onDetectGpsLocation && (
            <button
              type="button"
              onClick={handleGpsClick}
              disabled={isDetectingGps}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0A241C] border border-[#CFA632]/50 hover:border-[#F6D884] text-[#F6D884] text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
            >
              {isDetectingGps ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#34D399]" />
              ) : (
                <LocateFixed className="w-3.5 h-3.5 text-[#34D399]" />
              )}
              <span>{isDetectingGps ? 'جاري التحديد...' : 'تحديث عبر GPS'}</span>
            </button>
          )}
        </div>

        {gpsStatusMsg && (
          <div
            className={`relative z-10 max-w-md mx-auto mb-4 px-3.5 py-2 rounded-xl border text-xs font-semibold ${
              gpsStatusMsg.ok
                ? 'bg-[#0A241C] border-[#34D399]/50 text-[#34D399]'
                : 'bg-amber-950/70 border-amber-500/45 text-amber-200'
            }`}
          >
            {gpsStatusMsg.text}
          </div>
        )}

        {/* Compass Dial */}
        <div className="relative z-10 w-64 h-64 sm:w-72 sm:h-72 md:w-80 md:h-80 mx-auto my-6 flex items-center justify-center">
          {/* Outer Ring */}
          <div className="absolute inset-0 rounded-full border-4 border-[#CFA632]/55 bg-gradient-to-br from-[#04120D] via-[#071E17] to-[#0A241C] shadow-[0_0_40px_rgba(207,166,50,0.18)] flex items-center justify-center">
            <div className="absolute inset-3 rounded-full border border-[#CFA632]/25 pointer-events-none" />

            {/* Cardinal points */}
            <span className="absolute top-3 text-[11px] font-bold text-[#F6D884]">الشمال (N)</span>
            <span className="absolute bottom-3 text-[11px] font-bold text-slate-300">الجنوب (S)</span>
            <span className="absolute right-3 text-[11px] font-bold text-slate-300">الشرق (E)</span>
            <span className="absolute left-3 text-[11px] font-bold text-slate-300">الغرب (W)</span>

            {/* Rotating Needle / Kaaba Indicator */}
            <div
              className="absolute inset-0 flex items-center justify-center transition-transform duration-300 ease-out"
              style={{ transform: `rotate(${totalRotation}deg)` }}
            >
              <div className="w-full h-full relative flex items-center justify-center">
                <div className="absolute top-6 w-10 h-24 bg-gradient-to-t from-[#059669] via-[#CFA632] to-[#F6D884] rounded-t-full shadow-[0_0_18px_rgba(246,216,132,0.45)] flex flex-col items-center pt-2">
                  <span className="text-xs text-[#04120D] font-black">🕋</span>
                </div>
              </div>
            </div>

            {/* Center Pin */}
            <div className="w-8 h-8 rounded-full bg-[#CFA632] border-4 border-[#04120D] z-10 shadow-lg flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-[#04120D]"></div>
            </div>
          </div>
        </div>

        {/* Angle & Exact Haversine Distance Info */}
        <div className="relative z-10 grid grid-cols-2 gap-3 sm:gap-4 max-w-md mx-auto mb-6">
          <div className="bg-[#04120D]/90 p-4 rounded-2xl border border-[#CFA632]/30">
            <span className="text-xs text-slate-300 block mb-1">زاوية القبلة</span>
            <span className="text-2xl font-extrabold text-[#34D399] font-mono tabular-nums">
              {qiblaAngle.toFixed(1)}°
            </span>
          </div>
          <div className="bg-[#04120D]/90 p-4 rounded-2xl border border-[#CFA632]/30">
            <span className="text-xs text-slate-300 block mb-1">المسافة إلى مكة</span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#F6D884] font-mono tabular-nums">
              {distanceToMakkahKm.toLocaleString('en-US')} كم
            </span>
          </div>
        </div>

        {/* Manual adjustment controls (>=44px touch targets & TV D-Pad focus rings) */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setManualRotation((prev) => prev - 15)}
            className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#04120D] border border-[#CFA632]/30 hover:border-[#F6D884] text-slate-200 hover:text-[#F6D884] text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
          >
            <RotateCw className="w-4 h-4 -scale-x-100 shrink-0" />
            <span>تدوير لليسار</span>
          </button>
          <button
            type="button"
            onClick={() => setManualRotation(0)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A241C] border border-[#34D399]/40 text-[#34D399] hover:bg-[#0E3126] text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
          >
            إعادة ضبط
          </button>
          <button
            type="button"
            onClick={() => setManualRotation((prev) => prev + 15)}
            className="min-h-[44px] flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#04120D] border border-[#CFA632]/30 hover:border-[#F6D884] text-slate-200 hover:text-[#F6D884] text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F6D884]"
          >
            <span>تدوير لليمين</span>
            <RotateCw className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
