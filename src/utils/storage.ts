import type { AppBackup, DailyEntry, EntriesMap, PrayerLog } from '../types';
import {
  createEmptyEntry,
  createEmptyPrayers,
  createId,
  formatDateKey,
  hasEntryContent,
} from './calendar';

const STORAGE_KEY = 'dinlipi_entries_v1';

function normalizeEntry(date: string, raw: unknown): DailyEntry {
  const base = createEmptyEntry(date);
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<DailyEntry>;

  const tasks = Array.isArray(obj.tasks)
    ? obj.tasks
        .filter((t) => t && typeof t === 'object' && typeof t.text === 'string')
        .map((t) => ({
          id: typeof t.id === 'string' ? t.id : createId(),
          text: t.text,
          done: Boolean(t.done),
        }))
    : [];

  const sanitizeMoneyList = (list: unknown) =>
    Array.isArray(list)
      ? list
          .filter((item) => item && typeof item === 'object' && Number.isFinite(Number(item.amount)))
          .map((item) => ({
            id: typeof item.id === 'string' ? item.id : createId(),
            amount: Math.max(0, Number(item.amount)),
            note: typeof item.note === 'string' ? item.note : '',
          }))
      : [];

  const rawTour = obj.tour && typeof obj.tour === 'object' ? obj.tour : undefined;
  const validStatuses = ['departure', 'staying', 'return', 'daytrip'] as const;
  const status =
    rawTour && validStatuses.includes(rawTour.status as (typeof validStatuses)[number])
      ? rawTour.status!
      : 'departure';

  const rawPrayers =
    obj.prayers && typeof obj.prayers === 'object'
      ? (obj.prayers as Partial<PrayerLog>)
      : undefined;
  const prayers: PrayerLog = {
    fajr: Boolean(rawPrayers?.fajr),
    dhuhr: Boolean(rawPrayers?.dhuhr),
    asr: Boolean(rawPrayers?.asr),
    maghrib: Boolean(rawPrayers?.maghrib),
    isha: Boolean(rawPrayers?.isha),
  };

  return {
    date,
    note: typeof obj.note === 'string' ? obj.note : '',
    tasks,
    prayers,
    deposits: sanitizeMoneyList(obj.deposits),
    expenses: sanitizeMoneyList(obj.expenses),
    tour: {
      enabled: Boolean(rawTour?.enabled),
      destination: typeof rawTour?.destination === 'string' ? rawTour.destination : '',
      status,
      note: typeof rawTour?.note === 'string' ? rawTour.note : '',
      expenses: sanitizeMoneyList(rawTour?.expenses),
    },
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString(),
  };
}

export function loadEntries(): EntriesMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const map: EntriesMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        const entry = normalizeEntry(key, val);
        if (hasEntryContent(entry)) {
          map[key] = entry;
        }
      }
    }
    return map;
  } catch {
    return {};
  }
}

export function saveEntries(entries: EntriesMap): boolean {
  try {
    const cleaned: EntriesMap = {};
    for (const [key, entry] of Object.entries(entries)) {
      if (hasEntryContent(entry)) {
        cleaned[key] = entry;
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
    return true;
  } catch {
    return false;
  }
}

export function exportBackupJson(entries: EntriesMap) {
  const payload: AppBackup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    entries,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `dinlipi-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(text: string): EntriesMap | null {
  try {
    const parsed = JSON.parse(text);
    const source = parsed && typeof parsed === 'object' && 'entries' in parsed ? parsed.entries : parsed;
    if (!source || typeof source !== 'object') return null;
    const result: EntriesMap = {};
    for (const [key, val] of Object.entries(source)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        const entry = normalizeEntry(key, val);
        if (hasEntryContent(entry)) {
          result[key] = entry;
        }
      }
    }
    return result;
  } catch {
    return null;
  }
}

export function buildSampleEntries(year: number, monthIndex: number): EntriesMap {
  const d = (day: number) => formatDateKey(year, monthIndex, day);
  const now = new Date().toISOString();

  return {
    [d(1)]: {
      date: d(1),
      note: 'নতুন মাসের পরিকল্পনা সাজিয়েছি এবং জরুরি বাজার সেরেছি। সন্ধ্যায় বন্ধুদের সাথে কক্সবাজার ট্যুরের প্রস্তুতি নেওয়া হয়েছে।',
      tasks: [
        { id: createId(), text: 'মাসিক বাজেট নোট করা', done: true },
        { id: createId(), text: 'ট্যুরের ব্যাগ গোছানো', done: true },
        { id: createId(), text: 'রুমের বিদ্যুৎ বিল পরিশোধ', done: false },
      ],
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      deposits: [{ id: createId(), amount: 25000, note: 'মাসিক বেতন / জমা' }],
      expenses: [
        { id: createId(), amount: 180, note: 'সকালের নাস্তা ও চা' },
        { id: createId(), amount: 1450, note: 'মাসিক বাজার' },
      ],
      tour: {
        enabled: true,
        destination: 'কক্সবাজার',
        status: 'departure',
        note: 'রাত ১০টায় ঢাকা থেকে এসি বাসে রওনা দিয়েছি।',
        expenses: [{ id: createId(), amount: 1600, note: 'ঢাকা-কক্সবাজার বাস টিকেট' }],
      },
      updatedAt: now,
    },
    [d(2)]: {
      date: d(2),
      note: 'সকালে কক্সবাজার পৌঁছে হোটেলে চেক-ইন করলাম। বিকেলে সুগন্ধা ও লাবনী বিচে সূর্যাস্ত দেখেছি।',
      tasks: [{ id: createId(), text: 'হোটেলে চেক-ইন ও বিশ্রাম', done: true }],
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: false },
      deposits: [],
      expenses: [{ id: createId(), amount: 220, note: 'চা-নাস্তা ও শুকনা খাবার' }],
      tour: {
        enabled: true,
        destination: 'কক্সবাজার',
        status: 'staying',
        note: 'মেরিন ড্রাইভ দিয়ে ইনানী বিচ ঘুরে এসেছি। আবহাওয়া দারুণ ছিল।',
        expenses: [
          { id: createId(), amount: 3500, note: 'হোটেল রুম ভাড়া (১ম রাত)' },
          { id: createId(), amount: 1150, note: 'দুপুর ও রাতের খাবার (সি-ফুড)' },
          { id: createId(), amount: 700, note: 'অটো ও মেরিন ড্রাইভ যাতায়াত' },
        ],
      },
      updatedAt: now,
    },
    [d(3)]: {
      date: d(3),
      note: 'সকালে হিমছড়ি ঘুরে দুপুরের পর ঢাকার উদ্দেশ্যে রওনা দিয়েছি। দারুণ একটি ট্রিপ ছিল।',
      tasks: [{ id: createId(), text: 'পরিবারের জন্য শুঁটকি ও উপহার কেনা', done: true }],
      prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      deposits: [],
      expenses: [],
      tour: {
        enabled: true,
        destination: 'কক্সবাজার',
        status: 'return',
        note: 'সকাল ১১টায় হোটেল চেক-আউট করে বাসে ঢাকায় ফিরেছি।',
        expenses: [
          { id: createId(), amount: 1600, note: 'ফেরার বাস টিকেট' },
          { id: createId(), amount: 850, note: 'দুপুরের খাবার ও উপহার' },
        ],
      },
      updatedAt: now,
    },
    [d(5)]: {
      date: d(5),
      note: 'অফিসের প্রজেক্ট রিপোর্ট জমা দিয়েছি এবং বাসার ইন্টারনেট বিল দিয়েছি।',
      tasks: [
        { id: createId(), text: 'প্রজেক্ট রিপোর্ট সাবমিট', done: true },
        { id: createId(), text: 'ওয়াইফাই বিল পরিশোধ', done: true },
      ],
      prayers: { ...createEmptyPrayers(), fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
      deposits: [{ id: createId(), amount: 4500, note: 'ফ্রিল্যান্স কাজ থেকে জমা' }],
      expenses: [
        { id: createId(), amount: 1000, note: 'বাসার ওয়াইফাই বিল' },
        { id: createId(), amount: 320, note: 'অফিস যাতায়াত ও দুপুরের খাবার' },
      ],
      tour: { enabled: false, destination: '', status: 'departure', note: '', expenses: [] },
      updatedAt: now,
    },
    [d(8)]: {
      date: d(8),
      note: 'বিকালে বইমেলায় গিয়েছিলাম, নতুন দুটি বই কিনেছি।',
      tasks: [{ id: createId(), text: 'সন্ধ্যায় হাঁটাহাঁটি ৩০ মিনিট', done: true }],
      prayers: { fajr: false, dhuhr: true, asr: true, maghrib: true, isha: true },
      deposits: [],
      expenses: [
        { id: createId(), amount: 650, note: 'বই কেনা' },
        { id: createId(), amount: 240, note: 'কফি ও স্ন্যাক্স' },
      ],
      tour: { enabled: false, destination: '', status: 'departure', note: '', expenses: [] },
      updatedAt: now,
    },
  };
}
