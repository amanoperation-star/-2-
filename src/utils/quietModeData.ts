import { PrayerName } from '../types';
import { toArabicDigits } from './khatmaData';

export type QuietExceptionPolicy = 'fajr_only' | 'all_adhan' | 'custom' | 'none';
export type ExemptPrayerKey = Exclude<PrayerName, 'sunrise'>;

export interface QuietSchedulePeriod {
  id: string;
  label: string;
  startTime: string; // HH:MM (24h)
  endTime: string; // HH:MM (24h)
  enabled: boolean;
}

export interface QuietModeState {
  manualActive: boolean;
  pauseUntilMs: number | null;
  pauseLabelAr: string | null;
  exceptionPolicy: QuietExceptionPolicy;
  customExemptPrayers?: ExemptPrayerKey[];
  exemptIqama?: boolean;
  exemptScheduledAdhkar?: boolean;
  schedules: QuietSchedulePeriod[];
  updatedAtMs?: number;
}

export interface QuietModeEvaluation {
  isQuietNow: boolean;
  reasonType: 'manual' | 'quick_pause' | 'schedule' | 'none';
  activeSchedule: QuietSchedulePeriod | null;
  remainingPauseMs: number;
  remainingPauseText: string;
  enabledSchedulesCount: number;
  statusHeadlineAr: string;
  statusDetailAr: string;
  tileSubLabelAr: string;
}

export const QUIET_MODE_STORAGE_KEY = 'mihrab_quiet_mode_v1';
export const QUIET_MODE_UPDATED_EVENT = 'mihrab_quiet_mode_changed';

const VALID_EXEMPT_PRAYERS: ExemptPrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const DEFAULT_QUIET_SCHEDULES: QuietSchedulePeriod[] = [
  {
    id: 'sleep_night',
    label: 'فترة النوم الليلية',
    startTime: '23:00',
    endTime: '06:00',
    enabled: false,
  },
  {
    id: 'work_meetings',
    label: 'وقت العمل والاجتماعات',
    startTime: '09:00',
    endTime: '17:00',
    enabled: false,
  },
];

export const DEFAULT_QUIET_MODE_STATE: QuietModeState = {
  manualActive: false,
  pauseUntilMs: null,
  pauseLabelAr: null,
  exceptionPolicy: 'fajr_only',
  customExemptPrayers: ['fajr'],
  exemptIqama: true,
  exemptScheduledAdhkar: false,
  schedules: DEFAULT_QUIET_SCHEDULES,
};

function isValidTimeStr(val: unknown): val is string {
  return typeof val === 'string' && /^\d{2}:\d{2}$/.test(val);
}

export function normalizeQuietModeState(raw: Partial<QuietModeState> | null | undefined): QuietModeState {
  const nowMs = Date.now();
  const pauseUntilMs =
    typeof raw?.pauseUntilMs === 'number' && Number.isFinite(raw.pauseUntilMs) && raw.pauseUntilMs > nowMs
      ? raw.pauseUntilMs
      : null;

  const exceptionPolicy: QuietExceptionPolicy =
    raw?.exceptionPolicy === 'all_adhan' ||
    raw?.exceptionPolicy === 'custom' ||
    raw?.exceptionPolicy === 'none' ||
    raw?.exceptionPolicy === 'fajr_only'
      ? raw.exceptionPolicy
      : DEFAULT_QUIET_MODE_STATE.exceptionPolicy;

  const customExemptPrayers: ExemptPrayerKey[] = Array.isArray(raw?.customExemptPrayers)
    ? Array.from(
        new Set(
          raw.customExemptPrayers.filter((k): k is ExemptPrayerKey =>
            VALID_EXEMPT_PRAYERS.includes(k as ExemptPrayerKey)
          )
        )
      )
    : ['fajr'];

  const schedules: QuietSchedulePeriod[] =
    Array.isArray(raw?.schedules) && raw.schedules.length > 0
      ? raw.schedules
          .filter((item): item is QuietSchedulePeriod => Boolean(item && typeof item === 'object'))
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id.trim() ? item.id : `quiet_slot_${idx + 1}`,
            label: typeof item.label === 'string' && item.label.trim() ? item.label.trim() : `فترة ${idx + 1}`,
            startTime: isValidTimeStr(item.startTime) ? item.startTime : '23:00',
            endTime: isValidTimeStr(item.endTime) ? item.endTime : '06:00',
            enabled: Boolean(item.enabled),
          }))
      : DEFAULT_QUIET_SCHEDULES.map((s) => ({ ...s }));

  return {
    manualActive: Boolean(raw?.manualActive),
    pauseUntilMs,
    pauseLabelAr: pauseUntilMs && typeof raw?.pauseLabelAr === 'string' ? raw.pauseLabelAr : null,
    exceptionPolicy,
    customExemptPrayers,
    exemptIqama: raw?.exemptIqama !== false,
    exemptScheduledAdhkar: Boolean(raw?.exemptScheduledAdhkar),
    schedules,
    updatedAtMs:
      typeof raw?.updatedAtMs === 'number' && Number.isFinite(raw.updatedAtMs)
        ? raw.updatedAtMs
        : undefined,
  };
}

export function loadQuietModeState(): QuietModeState {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_QUIET_MODE_STATE, schedules: DEFAULT_QUIET_SCHEDULES.map((s) => ({ ...s })) };
  }
  try {
    const raw = localStorage.getItem(QUIET_MODE_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_QUIET_MODE_STATE, schedules: DEFAULT_QUIET_SCHEDULES.map((s) => ({ ...s })) };
    }
    const parsed = JSON.parse(raw) as Partial<QuietModeState>;
    return normalizeQuietModeState(parsed);
  } catch {
    return { ...DEFAULT_QUIET_MODE_STATE, schedules: DEFAULT_QUIET_SCHEDULES.map((s) => ({ ...s })) };
  }
}

export function saveQuietModeState(state: QuietModeState): QuietModeState {
  const normalized = normalizeQuietModeState({
    ...state,
    updatedAtMs: typeof state.updatedAtMs === 'number' ? state.updatedAtMs : Date.now(),
  });
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(QUIET_MODE_STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(QUIET_MODE_UPDATED_EVENT, { detail: normalized }));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  const safeH = Number.isFinite(h) ? Math.min(23, Math.max(0, h)) : 0;
  const safeM = Number.isFinite(m) ? Math.min(59, Math.max(0, m)) : 0;
  return safeH * 60 + safeM;
}

export function isTimeWithinQuietWindow(now: Date, startTime: string, endTime: string): boolean {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (startMinutes === endMinutes) {
    return true;
  }
  if (startMinutes < endMinutes) {
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  }
  // Overnight window (e.g. 23:00 -> 06:00)
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}

export function formatTime12ArShort(timeStr: string): string {
  const total = parseTimeToMinutes(timeStr);
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 >= 12 ? 'م' : 'ص';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${toArabicDigits(String(h12))}:${toArabicDigits(String(m).padStart(2, '0'))} ${period}`;
}

export function formatRemainingDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeUntilFajrTimestamp(
  fajrTimeStr: string,
  now: Date = new Date()
): { untilMs: number; labelAr: string } {
  const [fh, fm] = fajrTimeStr.split(':').map(Number);
  const fajrH = Number.isFinite(fh) ? fh : 4;
  const fajrM = Number.isFinite(fm) ? fm : 30;

  const target = new Date(now);
  target.setHours(fajrH, fajrM, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return {
    untilMs: target.getTime(),
    labelAr: `حتى صلاة الفجر (${formatTime12ArShort(fajrTimeStr)})`,
  };
}

export function evaluateQuietMode(
  state: QuietModeState,
  now: Date = new Date()
): QuietModeEvaluation {
  const nowMs = now.getTime();
  const enabledSchedules = state.schedules.filter((s) => s.enabled);
  const activeSchedule =
    enabledSchedules.find((s) => isTimeWithinQuietWindow(now, s.startTime, s.endTime)) || null;

  const remainingPauseMs =
    state.pauseUntilMs !== null && state.pauseUntilMs > nowMs ? state.pauseUntilMs - nowMs : 0;

  const exceptionSummary = getExceptionPolicyLabelAr(
    state.exceptionPolicy,
    state.customExemptPrayers
  );

  if (state.manualActive) {
    return {
      isQuietNow: true,
      reasonType: 'manual',
      activeSchedule,
      remainingPauseMs,
      remainingPauseText: remainingPauseMs > 0 ? formatRemainingDuration(remainingPauseMs) : '',
      enabledSchedulesCount: enabledSchedules.length,
      statusHeadlineAr: 'وضع السكون التام نشط الآن (يدوي)',
      statusDetailAr: `تم إيقاف كافة الأصوات والإشعارات حالياً (${exceptionSummary}).`,
      tileSubLabelAr: 'نشط الآن',
    };
  }

  if (remainingPauseMs > 0) {
    const countdown = formatRemainingDuration(remainingPauseMs);
    return {
      isQuietNow: true,
      reasonType: 'quick_pause',
      activeSchedule,
      remainingPauseMs,
      remainingPauseText: countdown,
      enabledSchedulesCount: enabledSchedules.length,
      statusHeadlineAr: state.pauseLabelAr
        ? `سكون مؤقت (${state.pauseLabelAr})`
        : 'وضع السكون المؤقت نشط الآن',
      statusDetailAr: `تم إيقاف الصوت والإشعارات وتعود تلقائياً بعد ${countdown} (${exceptionSummary}).`,
      tileSubLabelAr: 'مؤقت نشط',
    };
  }

  if (activeSchedule) {
    return {
      isQuietNow: true,
      reasonType: 'schedule',
      activeSchedule,
      remainingPauseMs: 0,
      remainingPauseText: '',
      enabledSchedulesCount: enabledSchedules.length,
      statusHeadlineAr: `وضع السكون المجدول نشط (${activeSchedule.label})`,
      statusDetailAr: `من ${formatTime12ArShort(activeSchedule.startTime)} إلى ${formatTime12ArShort(
        activeSchedule.endTime
      )} · ${exceptionSummary}`,
      tileSubLabelAr: 'نشط الآن',
    };
  }

  if (enabledSchedules.length > 0) {
    return {
      isQuietNow: false,
      reasonType: 'none',
      activeSchedule: null,
      remainingPauseMs: 0,
      remainingPauseText: '',
      enabledSchedulesCount: enabledSchedules.length,
      statusHeadlineAr: 'الإشعارات تعمل بشكل طبيعي',
      statusDetailAr: `لديك ${toArabicDigits(enabledSchedules.length)} ${
        enabledSchedules.length === 1 ? 'فترة سكون مجدولة' : 'فترات سكون مجدولة'
      } ستعمل تلقائياً في وقتها.`,
      tileSubLabelAr: 'مجدول',
    };
  }

  return {
    isQuietNow: false,
    reasonType: 'none',
    activeSchedule: null,
    remainingPauseMs: 0,
    remainingPauseText: '',
    enabledSchedulesCount: 0,
    statusHeadlineAr: 'الإشعارات والتذكيرات مفعّلة',
    statusDetailAr: 'تحكّم في السكون التام، الفترات المجدولة، ساعات الهدوء، والاستثناءات من مكان واحد.',
    tileSubLabelAr: 'متاح',
  };
}

/**
 * Suppresses non-Fard reminders (Salawat, Periodic Verses/Hadith, Duha/Sunrise,
 * Post-Prayer check-in, Last Third Qiyam/Witr/Suhoor, Qada/Hifz, Asma Allah) when Quiet Mode is active.
 */
export function shouldSuppressGeneralNotification(
  state: QuietModeState,
  now: Date = new Date()
): boolean {
  return evaluateQuietMode(state, now).isQuietNow;
}

/**
 * Suppresses Morning/Evening Scheduled Adhkar popup + sound + notification during Quiet Mode
 * unless the user explicitly enabled `exemptScheduledAdhkar`.
 */
export function shouldSuppressScheduledAdhkar(
  state: QuietModeState,
  now: Date = new Date()
): boolean {
  if (!evaluateQuietMode(state, now).isQuietNow) return false;
  return state.exemptScheduledAdhkar !== true;
}

/**
 * Evaluates whether a Prayer's Pre-Adhan or Adhan audio/alert should be suppressed
 * under Quiet Mode while honoring the user's Adhan / Fajr / Custom prayer exception policy.
 */
export function shouldSuppressPrayerAudioOrAlert(
  state: QuietModeState,
  prayerKey: PrayerName,
  now: Date = new Date()
): boolean {
  const { isQuietNow } = evaluateQuietMode(state, now);
  if (!isQuietNow) return false;

  if (prayerKey === 'sunrise') return true;

  if (state.exceptionPolicy === 'all_adhan') {
    return false;
  }
  if (state.exceptionPolicy === 'fajr_only') {
    return prayerKey !== 'fajr';
  }
  if (state.exceptionPolicy === 'custom') {
    const allowed = Array.isArray(state.customExemptPrayers) ? state.customExemptPrayers : [];
    return !allowed.includes(prayerKey as ExemptPrayerKey);
  }
  return true;
}

/**
 * Evaluates whether Iqama audio/alert should be suppressed during Quiet Mode.
 * If the prayer's Adhan is suppressed, Iqama is always suppressed. If the Adhan is exempt,
 * Iqama is allowed unless `exemptIqama` is explicitly disabled.
 */
export function shouldSuppressIqamaOrAlert(
  state: QuietModeState,
  prayerKey: PrayerName,
  now: Date = new Date()
): boolean {
  if (!evaluateQuietMode(state, now).isQuietNow) return false;
  if (shouldSuppressPrayerAudioOrAlert(state, prayerKey, now)) {
    return true;
  }
  return state.exemptIqama === false;
}

const EXEMPT_PRAYER_NAMES_AR: Record<ExemptPrayerKey, string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  asr: 'العصر',
  maghrib: 'المغرب',
  isha: 'العشاء',
};

export function getExceptionPolicyLabelAr(
  policy: QuietExceptionPolicy,
  customPrayers?: ExemptPrayerKey[]
): string {
  switch (policy) {
    case 'fajr_only':
      return 'استثناء أذان الفجر فقط';
    case 'all_adhan':
      return 'استثناء الأذانات الخمسة';
    case 'custom': {
      const list = Array.isArray(customPrayers) ? customPrayers : [];
      if (list.length === 0) return 'كتم شامل (بلا استثناءات)';
      if (list.length === 5) return 'استثناء الأذانات الخمسة';
      return `استثناء: ${list.map((p) => EXEMPT_PRAYER_NAMES_AR[p]).join('، ')}`;
    }
    case 'none':
      return 'كتم شامل (صوت وإشعارات)';
  }
}
