import type { EntriesMap, PrayerKey, PrayerSchedule, PrayerStatus } from '../types';
import { PRAYER_LIST, countPrayers, getTodayKey } from './calendar';

const SCHEDULE_STORAGE_KEY = 'dinlipi_prayer_times_v1';
const START_DATE_STORAGE_KEY = 'dinlipi_prayer_start_v1';

// Sensible default waqt schedule (24-hour HH:MM format, customizable by the user)
export const DEFAULT_PRAYER_SCHEDULE: PrayerSchedule = {
  fajr: { start: '05:15', end: '06:40' },
  dhuhr: { start: '12:05', end: '16:00' },
  asr: { start: '16:00', end: '17:25' },
  maghrib: { start: '17:25', end: '18:50' },
  isha: { start: '18:50', end: '23:59' },
};

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function loadPrayerSchedule(): PrayerSchedule {
  try {
    const raw = localStorage.getItem(SCHEDULE_STORAGE_KEY);
    if (!raw) return DEFAULT_PRAYER_SCHEDULE;
    const parsed = JSON.parse(raw) as Partial<PrayerSchedule>;
    const result: PrayerSchedule = { ...DEFAULT_PRAYER_SCHEDULE };
    for (const { key } of PRAYER_LIST) {
      const candidate = parsed?.[key];
      if (
        candidate &&
        typeof candidate.start === 'string' &&
        typeof candidate.end === 'string' &&
        TIME_RE.test(candidate.start) &&
        TIME_RE.test(candidate.end)
      ) {
        result[key] = { start: candidate.start, end: candidate.end };
      }
    }
    return result;
  } catch {
    return DEFAULT_PRAYER_SCHEDULE;
  }
}

export function savePrayerSchedule(schedule: PrayerSchedule): void {
  try {
    localStorage.setItem(SCHEDULE_STORAGE_KEY, JSON.stringify(schedule));
  } catch {
    // ignore storage errors
  }
}

export function loadTrackingStartDate(entries: EntriesMap): string {
  const today = getTodayKey();
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(START_DATE_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const base = stored && /^\d{4}-\d{2}-\d{2}$/.test(stored) ? stored : today;
  if (!stored) {
    try {
      localStorage.setItem(START_DATE_STORAGE_KEY, base);
    } catch {
      // ignore
    }
  }
  // If user already has prayer logs on an earlier date, start tracking from there
  let earliest = base;
  for (const [dateKey, entry] of Object.entries(entries)) {
    if (countPrayers(entry.prayers) > 0 && dateKey < earliest) {
      earliest = dateKey;
    }
  }
  return earliest;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function formatTime12h(timeStr: string): string {
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  const h = hRaw || 0;
  const m = String(mRaw || 0).padStart(2, '0');
  const period = h < 12 ? 'AM' : 'PM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

export function getPrayerStatus(
  dateKey: string,
  prayerKey: PrayerKey,
  isDone: boolean,
  schedule: PrayerSchedule,
  options?: {
    now?: Date;
    trackingStartDate?: string;
    hasEntryOnDate?: boolean;
  }
): PrayerStatus {
  if (isDone) return 'done';

  const now = options?.now ?? new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  if (dateKey > todayKey) {
    return 'upcoming';
  }

  if (dateKey === todayKey) {
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const win = schedule[prayerKey] || DEFAULT_PRAYER_SCHEDULE[prayerKey];
    const startMin = parseTimeToMinutes(win.start);
    const endMin = parseTimeToMinutes(win.end);

    if (nowMinutes >= endMin) {
      return 'qaza';
    }
    if (nowMinutes >= startMin) {
      return 'active';
    }
    return 'upcoming';
  }

  // Past date (< todayKey): mark as automatic Qaza if on/after tracking start OR if user already recorded activity on that day
  const start = options?.trackingStartDate;
  if (options?.hasEntryOnDate || (start && dateKey >= start)) {
    return 'qaza';
  }

  return 'upcoming';
}

export function countDayQaza(
  dateKey: string,
  entries: EntriesMap,
  schedule: PrayerSchedule,
  trackingStartDate: string,
  now: Date
): number {
  const entry = entries[dateKey];
  const prayers = entry?.prayers;
  const hasEntryOnDate = Boolean(entry);
  let qaza = 0;
  for (const { key } of PRAYER_LIST) {
    const status = getPrayerStatus(dateKey, key, Boolean(prayers?.[key]), schedule, {
      now,
      trackingStartDate,
      hasEntryOnDate,
    });
    if (status === 'qaza') qaza += 1;
  }
  return qaza;
}

export function getPrayerStatusLabel(status: PrayerStatus): string {
  switch (status) {
    case 'done':
      return 'আদায়';
    case 'qaza':
      return 'কাজা';
    case 'active':
      return 'চলমান';
    case 'upcoming':
      return 'আসন্ন';
  }
}
