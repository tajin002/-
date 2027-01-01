import type { DailyEntry, EntriesMap, MoneyItem, PrayerKey, PrayerLog, TourStatus } from '../types';

export const MONTHS_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
] as const;

export const MONTHS_SHORT_BN = [
  'জানু',
  'ফেব্রু',
  'মার্চ',
  'এপ্রি',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টে',
  'অক্টো',
  'নভে',
  'ডিসে',
] as const;

export const WEEKDAYS_SHORT_BN = [
  'রবি',
  'সোম',
  'মঙ্গল',
  'বুধ',
  'বৃহঃ',
  'শুক্র',
  'শনি',
] as const;

export const WEEKDAYS_FULL_BN = [
  'রবিবার',
  'সোমবার',
  'মঙ্গলবার',
  'বুধবার',
  'বৃহস্পতিবার',
  'শুক্রবার',
  'শনিবার',
] as const;

export const TOUR_STATUS_LABELS: Record<TourStatus, string> = {
  departure: 'রওনা দিয়েছি',
  staying: 'অবস্থান করছি',
  return: 'ফিরেছি',
  daytrip: 'একদিনের ট্যুর',
};

export const PRAYER_LIST: { key: PrayerKey; label: string }[] = [
  { key: 'fajr', label: 'ফজর' },
  { key: 'dhuhr', label: 'যোহর' },
  { key: 'asr', label: 'আসর' },
  { key: 'maghrib', label: 'মাগরিব' },
  { key: 'isha', label: 'এশা' },
];

export function createEmptyPrayers(): PrayerLog {
  return {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };
}

export function countPrayers(prayers?: PrayerLog): number {
  if (!prayers) return 0;
  return PRAYER_LIST.reduce((acc, p) => acc + (prayers[p.key] ? 1 : 0), 0);
}

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKey(year: number, monthIndex: number, day: number): string {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): { year: number; monthIndex: number; day: number } {
  const [y, m, d] = dateKey.split('-').map(Number);
  return { year: y, monthIndex: (m || 1) - 1, day: d || 1 };
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function getFirstWeekdayOfMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex, 1).getDay(); // 0 = Sunday
}

export function getWeekdayName(dateKey: string): string {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const idx = new Date(year, monthIndex, day).getDay();
  return WEEKDAYS_FULL_BN[idx] || '';
}

export function isWeekendDay(year: number, monthIndex: number, day: number): boolean {
  const dow = new Date(year, monthIndex, day).getDay();
  return dow === 5 || dow === 6; // Friday & Saturday in Bangladesh
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  const dt = new Date(year, monthIndex, day + deltaDays);
  return formatDateKey(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function getTodayKey(): string {
  const now = new Date();
  return formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatFullDateBn(dateKey: string): string {
  const { year, monthIndex, day } = parseDateKey(dateKey);
  return `${day} ${MONTHS_BN[monthIndex]} ${year}`;
}

export function formatShortDateBn(dateKey: string): string {
  const { monthIndex, day } = parseDateKey(dateKey);
  return `${day} ${MONTHS_SHORT_BN[monthIndex]}`;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(Math.abs(safe));
  return `${safe < 0 ? '-' : ''}৳ ${formatted}`;
}

export function formatNumberCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(safe);
}

export function sumMoneyItems(items: MoneyItem[]): number {
  return items.reduce((acc, item) => acc + (Number(item.amount) || 0), 0);
}

export function createEmptyEntry(date: string): DailyEntry {
  return {
    date,
    note: '',
    tasks: [],
    prayers: createEmptyPrayers(),
    deposits: [],
    expenses: [],
    tour: {
      enabled: false,
      destination: '',
      status: 'departure',
      note: '',
      expenses: [],
    },
    updatedAt: new Date().toISOString(),
  };
}

export function hasEntryContent(entry?: DailyEntry): boolean {
  if (!entry) return false;
  return (
    entry.note.trim().length > 0 ||
    entry.tasks.length > 0 ||
    countPrayers(entry.prayers) > 0 ||
    entry.deposits.length > 0 ||
    entry.expenses.length > 0 ||
    (entry.tour.enabled &&
      (entry.tour.destination.trim().length > 0 ||
        entry.tour.note.trim().length > 0 ||
        entry.tour.expenses.length > 0))
  );
}

export function getMonthTotals(entries: EntriesMap, year: number, monthIndex: number) {
  const prefix = `${year}-${pad2(monthIndex + 1)}-`;
  let deposit = 0;
  let expense = 0;
  let tourExpense = 0;
  let activeDays = 0;
  let tourDays = 0;
  let totalTasks = 0;
  let doneTasks = 0;
  let prayersDone = 0;
  let fullPrayerDays = 0;

  for (const [key, entry] of Object.entries(entries)) {
    if (!key.startsWith(prefix)) continue;
    if (hasEntryContent(entry)) activeDays += 1;
    deposit += sumMoneyItems(entry.deposits);
    expense += sumMoneyItems(entry.expenses);
    if (entry.tour.enabled) {
      tourDays += 1;
      tourExpense += sumMoneyItems(entry.tour.expenses);
    }
    totalTasks += entry.tasks.length;
    doneTasks += entry.tasks.filter((t) => t.done).length;
    const pCount = countPrayers(entry.prayers);
    prayersDone += pCount;
    if (pCount === 5) fullPrayerDays += 1;
  }

  return {
    deposit,
    expense,
    tourExpense,
    totalSpend: expense + tourExpense,
    net: deposit - expense - tourExpense,
    activeDays,
    tourDays,
    totalTasks,
    doneTasks,
    prayersDone,
    fullPrayerDays,
  };
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ].join('\n');

  // UTF-8 BOM ensures Excel opens Bengali text cleanly without garbling
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
