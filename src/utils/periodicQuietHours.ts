function parseTimeMinutes(hhmm: string | undefined, fallbackMinutes: number): number {
  if (!hhmm || !hhmm.includes(':')) return fallbackMinutes;
  const [hRaw, mRaw] = hhmm.trim().split(':').map(Number);
  if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return fallbackMinutes;
  const h = Math.max(0, Math.min(23, Math.floor(hRaw)));
  const m = Math.max(0, Math.min(59, Math.floor(mRaw)));
  return h * 60 + m;
}

export function isWithinPeriodicQuietHours(
  date: Date,
  startHHmm: string = '23:00',
  endHHmm: string = '06:00'
): boolean {
  const startMin = parseTimeMinutes(startHHmm, 23 * 60);
  const endMin = parseTimeMinutes(endHHmm, 6 * 60);
  if (startMin === endMin) return false;

  const currentMin = date.getHours() * 60 + date.getMinutes();
  if (startMin > endMin) {
    // Spans across midnight (e.g. 23:00 -> 06:00)
    return currentMin >= startMin || currentMin < endMin;
  }
  // Same-day window (e.g. 00:30 -> 05:30)
  return currentMin >= startMin && currentMin < endMin;
}

export function getNextTimeAfterPeriodicQuietHours(
  date: Date,
  startHHmm: string = '23:00',
  endHHmm: string = '06:00'
): Date {
  if (!isWithinPeriodicQuietHours(date, startHHmm, endHHmm)) {
    return new Date(date.getTime());
  }
  const startMin = parseTimeMinutes(startHHmm, 23 * 60);
  const endMin = parseTimeMinutes(endHHmm, 6 * 60);
  const endHour = Math.floor(endMin / 60);
  const endMinute = endMin % 60;

  const target = new Date(date.getTime());
  target.setSeconds(0, 0);
  target.setHours(endHour, endMinute, 0, 0);

  const currentMin = date.getHours() * 60 + date.getMinutes();
  if (startMin > endMin && currentMin >= startMin) {
    target.setDate(target.getDate() + 1);
  }
  if (target.getTime() <= date.getTime()) {
    target.setDate(target.getDate() + 1);
  }
  return target;
}

export function formatQuietTime12Ar(hhmm: string | undefined): string {
  if (!hhmm || !hhmm.includes(':')) return '--:--';
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  if (!Number.isFinite(hRaw) || !Number.isFinite(mRaw)) return '--:--';
  const suffix = hRaw >= 12 ? 'م' : 'ص';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${String(h12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${suffix}`;
}

export function isWithinTimeWindow(
  date: Date,
  startHHmm: string = '07:00',
  endHHmm: string = '22:00'
): boolean {
  const startMin = parseTimeMinutes(startHHmm, 7 * 60);
  const endMin = parseTimeMinutes(endHHmm, 22 * 60);
  if (startMin === endMin) return true;

  const currentMin = date.getHours() * 60 + date.getMinutes();
  if (startMin > endMin) {
    return currentMin >= startMin || currentMin < endMin;
  }
  return currentMin >= startMin && currentMin < endMin;
}

export const SALAWAT_ANCHOR_STORAGE_KEY = 'mihrab_salawat_anchor_ms_v1';
export const SALAWAT_LAST_FIRED_STORAGE_KEY = 'mihrab_salawat_last_fired_ms_v1';

export function readStoredTimestampMs(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 0;
  } catch {
    return 0;
  }
}

export function writeStoredTimestampMs(key: string, valueMs: number): void {
  if (typeof window === 'undefined' || !Number.isFinite(valueMs) || valueMs <= 0) return;
  try {
    localStorage.setItem(key, String(Math.floor(valueMs)));
  } catch {
    // ignore storage errors
  }
}

export function isSalawatAllowedAtDate(
  date: Date,
  options: {
    quietEnabled: boolean;
    quietStart: string;
    quietEnd: string;
    scheduleEnabled: boolean;
    scheduleStart: string;
    scheduleEnd: string;
  }
): boolean {
  if (options.quietEnabled && isWithinPeriodicQuietHours(date, options.quietStart, options.quietEnd)) {
    return false;
  }
  if (options.scheduleEnabled && !isWithinTimeWindow(date, options.scheduleStart, options.scheduleEnd)) {
    return false;
  }
  return true;
}

export function computeNextSalawatTargetMs(params: {
  nowMs: number;
  intervalMinutes: number;
  anchorMs: number;
  lastFiredMs: number;
  quietEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  scheduleEnabled: boolean;
  scheduleStart: string;
  scheduleEnd: string;
}): number | null {
  const safeInterval = Math.max(1, Math.round(params.intervalMinutes || 10));
  const intervalMs = safeInterval * 60_000;
  const baselineMs = Math.max(params.anchorMs || 0, params.lastFiredMs || 0);
  const effectiveBase = baselineMs > 0 ? baselineMs : params.nowMs;
  let candidate = effectiveBase + intervalMs;

  if (candidate < params.nowMs) {
    candidate = params.nowMs;
  }

  const candidateDate = new Date(candidate);
  if (isSalawatAllowedAtDate(candidateDate, params)) {
    return candidate;
  }

  const probe = new Date(candidate);
  probe.setSeconds(0, 0);
  probe.setMinutes(probe.getMinutes() + 1);
  for (let i = 0; i < 1445; i++) {
    if (isSalawatAllowedAtDate(probe, params)) {
      return probe.getTime();
    }
    probe.setMinutes(probe.getMinutes() + 1);
  }
  return null;
}

export function getSalawatSlotInfo(
  date: Date,
  intervalMinutes: number
): { slotEpochMs: number; slotKey: string } {
  const safeInterval = Math.max(1, Math.round(intervalMinutes || 10));
  const totalMins = date.getHours() * 60 + date.getMinutes();
  const alignedMins = Math.floor(totalMins / safeInterval) * safeInterval;
  const h = Math.floor(alignedMins / 60);
  const m = alignedMins % 60;
  const slotDate = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    h,
    m,
    0,
    0
  );
  const y = slotDate.getFullYear();
  const mon = String(slotDate.getMonth() + 1).padStart(2, '0');
  const d = String(slotDate.getDate()).padStart(2, '0');
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return {
    slotEpochMs: slotDate.getTime(),
    slotKey: `${y}-${mon}-${d}|${hh}:${mm}|${safeInterval}`,
  };
}

export const ASMA_ALLAH_ANCHOR_STORAGE_KEY = 'mihrab_asma_anchor_ms_v1';
export const ASMA_ALLAH_LAST_FIRED_STORAGE_KEY = 'mihrab_asma_last_fired_ms_v1';
export const ASMA_ALLAH_LAST_DAILY_DATE_KEY = 'mihrab_asma_last_daily_date_v1';

export function getAsmaLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayAsmaDailyTargetMs(now: Date, dailyTimeHHmm: string = '08:00'): number {
  const mins = parseTimeMinutes(dailyTimeHHmm, 8 * 60);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const target = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    h,
    m,
    0,
    0
  );
  return target.getTime();
}

export function computeNextAsmaTargetMs(params: {
  nowMs: number;
  scheduleMode: 'daily' | 'interval';
  dailyTime: string;
  intervalHours: number;
  anchorMs: number;
  lastFiredMs: number;
  respectQuietHours: boolean;
  quietEnabled: boolean;
  quietStart: string;
  quietEnd: string;
}): number | null {
  const effectiveQuiet = params.respectQuietHours && params.quietEnabled;
  if (params.scheduleMode === 'daily') {
    const mins = parseTimeMinutes(params.dailyTime, 8 * 60);
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const base = new Date(params.nowMs);
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const candidate = new Date(
        base.getFullYear(),
        base.getMonth(),
        base.getDate() + dayOffset,
        h,
        m,
        0,
        0
      );
      const ms = candidate.getTime();
      if (ms <= params.nowMs) continue;
      if (params.lastFiredMs > 0 && Math.abs(ms - params.lastFiredMs) < 120_000) continue;
      if (effectiveQuiet && isWithinPeriodicQuietHours(candidate, params.quietStart, params.quietEnd)) {
        continue;
      }
      return ms;
    }
    return null;
  }

  const safeHours = Math.max(1, Math.min(24, Math.round(params.intervalHours || 4)));
  const intervalMs = safeHours * 60 * 60_000;
  const baselineMs = Math.max(params.anchorMs || 0, params.lastFiredMs || 0);
  const effectiveBase = baselineMs > 0 ? baselineMs : params.nowMs;
  let candidate = effectiveBase + intervalMs;
  if (candidate < params.nowMs) {
    candidate = params.nowMs;
  }

  const candidateDate = new Date(candidate);
  if (!effectiveQuiet || !isWithinPeriodicQuietHours(candidateDate, params.quietStart, params.quietEnd)) {
    return candidate;
  }
  return getNextTimeAfterPeriodicQuietHours(
    candidateDate,
    params.quietStart,
    params.quietEnd
  ).getTime();
}

