import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';
import type {
  DayPrayerInfo,
  EntriesMap,
  PrayerKey,
  PrayerLocation,
  PrayerMadhabId,
  PrayerMethodId,
  PrayerSchedule,
  PrayerSettings,
  PrayerStatus,
} from '../types';
import { PRAYER_LIST, countPrayers, getTodayKey, parseDateKey } from './calendar';
import { DEFAULT_LOCATION } from './prayerLocations';

const SCHEDULE_STORAGE_KEY = 'dinlipi_prayer_times_v1';
const SETTINGS_STORAGE_KEY = 'dinlipi_prayer_location_v1';
const START_DATE_STORAGE_KEY = 'dinlipi_prayer_start_v1';

// Fallback manual waqt schedule (24-hour HH:MM format)
export const DEFAULT_PRAYER_SCHEDULE: PrayerSchedule = {
  fajr: { start: '05:15', end: '06:40' },
  dhuhr: { start: '12:05', end: '16:00' },
  asr: { start: '16:00', end: '17:25' },
  maghrib: { start: '17:25', end: '18:50' },
  isha: { start: '18:50', end: '23:59' },
};

export const DEFAULT_PRAYER_SETTINGS: PrayerSettings = {
  mode: 'auto',
  location: DEFAULT_LOCATION,
  method: 'karachi',
  madhab: 'hanafi',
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

function isValidLocation(loc: unknown): loc is PrayerLocation {
  if (!loc || typeof loc !== 'object') return false;
  const o = loc as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.nameBn === 'string' &&
    typeof o.nameEn === 'string' &&
    typeof o.regionBn === 'string' &&
    typeof o.latitude === 'number' &&
    Number.isFinite(o.latitude) &&
    typeof o.longitude === 'number' &&
    Number.isFinite(o.longitude) &&
    typeof o.timeZone === 'string' &&
    o.timeZone.length > 0
  );
}

export function loadPrayerSettings(): PrayerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_PRAYER_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PrayerSettings>;
    const mode = parsed.mode === 'manual' ? 'manual' : 'auto';
    const method: PrayerMethodId =
      parsed.method === 'karachi' ||
      parsed.method === 'mwl' ||
      parsed.method === 'umm_al_qura' ||
      parsed.method === 'egyptian' ||
      parsed.method === 'isna'
        ? parsed.method
        : DEFAULT_PRAYER_SETTINGS.method;
    const madhab: PrayerMadhabId =
      parsed.madhab === 'shafi' || parsed.madhab === 'hanafi'
        ? parsed.madhab
        : DEFAULT_PRAYER_SETTINGS.madhab;
    const location = isValidLocation(parsed.location) ? parsed.location : DEFAULT_LOCATION;
    return { mode, location, method, madhab };
  } catch {
    return DEFAULT_PRAYER_SETTINGS;
  }
}

export function savePrayerSettings(settings: PrayerSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function buildCalculationParams(method: PrayerMethodId, madhab: PrayerMadhabId) {
  let params;
  switch (method) {
    case 'mwl':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'umm_al_qura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'isna':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'karachi':
    default:
      params = CalculationMethod.Karachi();
      break;
  }
  params.madhab = madhab === 'shafi' ? Madhab.Shafi : Madhab.Hanafi;
  return params;
}

function formatDateToHHMMInZone(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(date);
    const hourRaw = parts.find((p) => p.type === 'hour')?.value ?? '00';
    const hour = hourRaw === '24' ? '00' : hourRaw;
    const minute = parts.find((p) => p.type === 'minute')?.value ?? '00';
    return `${hour.padStart(2, '0')}:${minute.padStart(2, '0')}`;
  } catch {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
      2,
      '0'
    )}`;
  }
}

// Computes exact astronomical prayer times for a specific calendar date (YYYY-MM-DD) & location
export function computePrayerTimesForDate(
  dateKey: string,
  location: PrayerLocation,
  method: PrayerMethodId = 'karachi',
  madhab: PrayerMadhabId = 'hanafi'
): { schedule: PrayerSchedule; sunrise: string } {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildCalculationParams(method, madhab);
  // Use local midday-safe UTC anchor for the target calendar date
  const targetDate = new Date(year, monthIndex, day, 12, 0, 0);
  const times = new PrayerTimes(coords, targetDate, params);

  const fajrStart = formatDateToHHMMInZone(times.fajr, location.timeZone);
  const sunrise = formatDateToHHMMInZone(times.sunrise, location.timeZone);
  const dhuhrStart = formatDateToHHMMInZone(times.dhuhr, location.timeZone);
  const asrStart = formatDateToHHMMInZone(times.asr, location.timeZone);
  const maghribStart = formatDateToHHMMInZone(times.maghrib, location.timeZone);
  const ishaStart = formatDateToHHMMInZone(times.isha, location.timeZone);

  return {
    schedule: {
      fajr: { start: fajrStart, end: sunrise },
      dhuhr: { start: dhuhrStart, end: asrStart },
      asr: { start: asrStart, end: maghribStart },
      maghrib: { start: maghribStart, end: ishaStart },
      isha: { start: ishaStart, end: '23:59' },
    },
    sunrise,
  };
}

// Resolves exact prayer schedule for any dateKey respecting auto (location) vs manual mode
export function resolveDayPrayerInfo(
  dateKey: string,
  manualSchedule: PrayerSchedule,
  settings?: PrayerSettings
): DayPrayerInfo {
  const activeSettings = settings ?? DEFAULT_PRAYER_SETTINGS;
  if (activeSettings.mode === 'manual') {
    return {
      schedule: manualSchedule,
      sunrise: manualSchedule.fajr.end,
      locationLabel: 'ম্যানুয়াল সময়',
      isAuto: false,
    };
  }
  const computed = computePrayerTimesForDate(
    dateKey,
    activeSettings.location,
    activeSettings.method,
    activeSettings.madhab
  );
  return {
    schedule: computed.schedule,
    sunrise: computed.sunrise,
    locationLabel: activeSettings.location.nameBn,
    isAuto: true,
  };
}

export function getScheduleForDate(
  dateKey: string,
  manualSchedule: PrayerSchedule,
  settings?: PrayerSettings
): PrayerSchedule {
  return resolveDayPrayerInfo(dateKey, manualSchedule, settings).schedule;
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

export function formatTime12hCompact(timeStr: string): string {
  const [hRaw, mRaw] = timeStr.split(':').map(Number);
  const h = hRaw || 0;
  const m = String(mRaw || 0).padStart(2, '0');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m}`;
}

export function getNowMinutesInZone(now: Date, timeZone?: string): number {
  if (!timeZone) {
    return now.getHours() * 60 + now.getMinutes();
  }
  return parseTimeToMinutes(formatDateToHHMMInZone(now, timeZone));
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
    timeZone?: string;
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
    const nowMinutes = getNowMinutesInZone(now, options?.timeZone);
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
  now: Date,
  timeZone?: string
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
      timeZone,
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
