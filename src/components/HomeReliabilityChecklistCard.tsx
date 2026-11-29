import React, { useState } from 'react';
import {
  AlarmClockCheck,
  BatteryCharging,
  Bell,
  Check,
  Layers,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { NativeBackgroundReliabilityStatus } from '../utils/nativeAndroidBridge';
import { toArabicDigits } from '../utils/khatmaData';

interface HomeReliabilityChecklistCardProps {
  status: NativeBackgroundReliabilityStatus;
  onRequestNotifications: () => Promise<void> | void;
  onRequestExactAlarms: () => Promise<void> | void;
  onRequestFullScreenIntent: () => Promise<void> | void;
  onRequestBatteryOptimization: () => Promise<void> | void;
  onRequestOverlay: () => Promise<void> | void;
  onOpenAppInfoSettings: () => Promise<void> | void;
  onDismiss: () => void;
}

export function isAllNativeReliabilityGranted(
  status: NativeBackgroundReliabilityStatus | null | undefined
): boolean {
  if (!status) return false;
  return Boolean(
    status.notificationsGranted &&
      status.exactAlarmsGranted &&
      status.fullScreenIntentGranted &&
      status.batteryOptimizationIgnored &&
      status.overlayGranted
  );
}

export const HomeReliabilityChecklistCard: React.FC<HomeReliabilityChecklistCardProps> = ({
  status,
  onRequestNotifications,
  onRequestExactAlarms,
  onRequestFullScreenIntent,
  onRequestBatteryOptimization,
  onRequestOverlay,
  onOpenAppInfoSettings,
  onDismiss,
}) => {
  const [notificationsTried, setNotificationsTried] = useState(false);

  const items = [
    {
      id: 'notifications',
      title: 'إذن الإشعارات والتنبيهات',
      subtitle: 'لظهور إشعارات الأذان والصلاة على النبي ﷺ والآيات في الشريط العلوي',
      granted: status.notificationsGranted,
      grantedLabel: 'مفعّل',
      actionLabel: 'تفعيل',
      icon: Bell,
      onAction: async () => {
        setNotificationsTried(true);
        await onRequestNotifications();
      },
    },
    {
      id: 'exactAlarms',
      title: 'المنبه الدقيق للأذان',
      subtitle: 'لضمان انطلاق الأذان والتذكير في موعده بدقة الثانية حتى في الخلفية',
      granted: status.exactAlarmsGranted,
      grantedLabel: 'مفعّل',
      actionLabel: 'تفعيل',
      icon: AlarmClockCheck,
      onAction: onRequestExactAlarms,
    },
    {
      id: 'fullScreenIntent',
      title: 'شاشة الأذان الكاملة فوق القفل',
      subtitle: 'لفتح شاشة الأذان تلقائياً عند دخول وقت الصلاة والشاشة مغلقة',
      granted: status.fullScreenIntentGranted,
      grantedLabel: 'مفعّل',
      actionLabel: 'تفعيل',
      icon: Smartphone,
      onAction: onRequestFullScreenIntent,
    },
    {
      id: 'batteryOptimization',
      title: 'استثناء توفير البطارية (مهم لسامسونج وشاومي وأوبو)',
      subtitle: 'لمنع النظام من إيقاف الأذان والتذكير بالصلاة على النبي ﷺ في الخلفية',
      granted: status.batteryOptimizationIgnored,
      grantedLabel: 'مستثنى ومستقر',
      actionLabel: 'تفعيل',
      icon: BatteryCharging,
      onAction: onRequestBatteryOptimization,
    },
    {
      id: 'overlay',
      title: 'إذن الظهور فوق التطبيقات الأخرى',
      subtitle: 'لعرض بطاقة الآيات والأحاديث العائمة فوق أي تطبيق في الموعد المحدد',
      granted: status.overlayGranted,
      grantedLabel: 'مفعّل',
      actionLabel: 'السماح بالظهور',
      icon: Layers,
      onAction: onRequestOverlay,
    },
  ] as const;

  const totalCount = items.length;
  const grantedCount = items.filter((item) => item.granted).length;
  const progressPercent = Math.round((grantedCount / totalCount) * 100);

  return (
    <section
      dir="rtl"
      aria-label="تهيئة أذونات الأذان والتنبيهات"
      className="mb-4 rounded-2xl border border-[#fbbf24]/55 bg-gradient-to-br from-[#05241c]/95 via-[#031914]/98 to-[#02110d]/98 p-3.5 sm:p-4 shadow-[0_12px_32px_rgba(0,0,0,0.45)] text-right space-y-3"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#073329] border border-[#fbbf24]/50 flex items-center justify-center text-[#fbbf24] shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs sm:text-sm font-bold text-[#fbbf24]">
                تهيئة مفاتيح الأذان والعمل في الخلفية
              </h4>
              <span className="px-2 py-0.5 rounded-lg bg-[#073329] border border-[#e5b869]/35 text-[11px] font-bold text-emerald-300 tabular-nums">
                مكتمل {toArabicDigits(grantedCount)} من {toArabicDigits(totalCount)}
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-300 leading-relaxed">
              فعّل المفاتيح الخمسة التالية مرة واحدة عند فتح التطبيق، وستختفي هذه البطاقة تلقائياً فور اكتمالها.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="إخفاء مؤقتاً"
          title="إخفاء مؤقتاً"
          className="w-8 h-8 rounded-lg bg-[#031713] border border-[#e5b869]/30 text-slate-300 hover:text-white flex items-center justify-center shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-[#02120e] overflow-hidden border border-[#e5b869]/15">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#fbbf24] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 5 Permission Switches */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isOverlayPending = item.id === 'overlay' && !item.granted;
          const isNotifNeedsSettingsHint =
            item.id === 'notifications' && !item.granted && notificationsTried;

          return (
            <div
              key={item.id}
              className={`p-3 rounded-xl border transition-all space-y-2 ${
                item.id === 'overlay' || item.id === 'batteryOptimization' ? 'md:col-span-2' : ''
              } ${
                item.granted
                  ? 'bg-[#04231b]/90 border-emerald-500/40'
                  : 'bg-[#031612]/95 border-[#e5b869]/30'
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      item.granted
                        ? 'bg-emerald-950/80 border-emerald-500/45 text-emerald-300'
                        : 'bg-[#07261E] border-[#fbbf24]/35 text-[#fbbf24]'
                    }`}
                  >
                    {item.granted ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0 text-right">
                    <div className="text-xs font-bold text-white leading-snug">{item.title}</div>
                    <div className="text-[11px] text-slate-400 leading-relaxed mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>

                {/* Interactive Switch + Action */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.granted}
                  disabled={item.granted}
                  onClick={() => {
                    if (!item.granted) {
                      void item.onAction();
                    }
                  }}
                  className={`shrink-0 flex items-center gap-2 rounded-xl px-2.5 py-1.5 border transition-all min-h-[38px] ${
                    item.granted
                      ? 'bg-emerald-950/90 border-emerald-500/45 text-emerald-300 cursor-default'
                      : 'bg-[#fbbf24] hover:brightness-105 border-[#fbbf24] text-slate-950 font-black cursor-pointer shadow-sm'
                  }`}
                >
                  <span className="text-[11px] font-bold whitespace-nowrap">
                    {item.granted ? item.grantedLabel : item.actionLabel}
                  </span>
                  <span
                    className={`w-8 h-4.5 rounded-full p-0.5 flex items-center transition-colors ${
                      item.granted
                        ? 'bg-emerald-500 justify-start'
                        : 'bg-slate-900/35 justify-end'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full bg-white shadow-sm block" />
                  </span>
                </button>
              </div>

              {isOverlayPending && (
                <div className="pt-2 border-t border-[#e5b869]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                  <span className="leading-relaxed">
                    <strong className="text-[#fbbf24]">في Android 13+:</strong> إن رُفض الإذن افتح{' '}
                    <strong className="text-white">فك الإعدادات المقيدة</strong> ← الثلاث نقاط (⋮) ← السماح بالإعدادات المقيدة.
                  </span>
                  <button
                    type="button"
                    onClick={() => void onOpenAppInfoSettings()}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#052019] border border-[#e5b869]/40 text-[#fbbf24] font-bold whitespace-nowrap"
                  >
                    فك الإعدادات المقيدة
                  </button>
                </div>
              )}

              {isNotifNeedsSettingsHint && (
                <div className="pt-2 border-t border-[#e5b869]/15 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                  <span>إذا لم تظهر نافذة النظام، يمكنك تفعيل الإشعارات يدوياً من إعدادات التطبيق.</span>
                  <button
                    type="button"
                    onClick={() => void onOpenAppInfoSettings()}
                    className="min-h-[32px] px-2.5 py-1 rounded-lg bg-[#052019] border border-[#e5b869]/40 text-[#fbbf24] font-bold whitespace-nowrap"
                  >
                    فتح إعدادات التطبيق
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
