export type ViewTab = 'calendar' | 'prayers' | 'deposits' | 'expenses' | 'tours';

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
