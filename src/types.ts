export type ViewTab = 'calendar' | 'prayers' | 'expenses' | 'tours';

export type CalendarViewMode = 'grid' | 'list';

export type LedgerScope = 'month' | 'year' | 'all';

export type TourStatus = 'departure' | 'staying' | 'return' | 'daytrip';

export type PrayerKey = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerLog = Record<PrayerKey, boolean>;

export type PrayerStatus = 'done' | 'qaza' | 'active' | 'upcoming';

export interface PrayerTimeWindow {
  start: string; // HH:MM 24h format
  end: string; // HH:MM 24h format
}

export type PrayerSchedule = Record<PrayerKey, PrayerTimeWindow>;

export type PrayerMethodId = 'karachi' | 'mwl' | 'umm_al_qura' | 'egyptian' | 'isna';

export type PrayerMadhabId = 'hanafi' | 'shafi';

export type PrayerScheduleMode = 'auto' | 'manual';

export interface PrayerLocation {
  id: string;
  nameBn: string;
  nameEn: string;
  regionBn: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export interface PrayerSettings {
  mode: PrayerScheduleMode;
  location: PrayerLocation;
  method: PrayerMethodId;
  madhab: PrayerMadhabId;
}

export interface DayPrayerInfo {
  schedule: PrayerSchedule;
  sunrise: string; // HH:MM 24h
  locationLabel: string;
  isAuto: boolean;
}

export interface TaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface MoneyItem {
  id: string;
  amount: number;
  note: string;
}

export interface TourInfo {
  enabled: boolean;
  destination: string;
  status: TourStatus;
  note: string;
  expenses: MoneyItem[];
}

export interface DailyEntry {
  date: string; // YYYY-MM-DD
  note: string;
  tasks: TaskItem[];
  prayers: PrayerLog;
  deposits: MoneyItem[];
  expenses: MoneyItem[];
  tour: TourInfo;
  updatedAt: string;
}

export type EntriesMap = Record<string, DailyEntry>;

export interface AppBackup {
  version: number;
  exportedAt: string;
  entries: EntriesMap;
}
