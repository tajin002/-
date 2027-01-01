import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { DailyEntry, EntriesMap, PrayerLog, PrayerSchedule } from '../types';
import { createEmptyEntry, createEmptyPrayers, hasEntryContent } from './calendar';
import { DEFAULT_PRAYER_SCHEDULE } from './prayerTimes';

const MAX_LIST_ITEMS = 100;
const MAX_NOTE_LEN = 5000;
const MAX_DEST_LEN = 200;
const MAX_TOUR_NOTE_LEN = 2000;

function sanitizeEntryPayload(uid: string, entry: DailyEntry, existingCreatedAt?: Timestamp | null) {
  const validStatuses = ['departure', 'staying', 'return', 'daytrip'] as const;
  const status = validStatuses.includes(entry.tour.status) ? entry.tour.status : 'departure';
  const prayers: PrayerLog = {
    fajr: Boolean(entry.prayers?.fajr),
    dhuhr: Boolean(entry.prayers?.dhuhr),
    asr: Boolean(entry.prayers?.asr),
    maghrib: Boolean(entry.prayers?.maghrib),
    isha: Boolean(entry.prayers?.isha),
  };

  return {
    ownerId: uid,
    date: entry.date,
    note: (entry.note || '').slice(0, MAX_NOTE_LEN),
    tasks: entry.tasks.slice(0, MAX_LIST_ITEMS).map((t) => ({
      id: String(t.id),
      text: String(t.text).slice(0, 500),
      done: Boolean(t.done),
    })),
    prayers,
    deposits: entry.deposits.slice(0, MAX_LIST_ITEMS).map((m) => ({
      id: String(m.id),
      amount: Math.max(0, Number(m.amount) || 0),
      note: String(m.note || '').slice(0, 500),
    })),
    expenses: entry.expenses.slice(0, MAX_LIST_ITEMS).map((m) => ({
      id: String(m.id),
      amount: Math.max(0, Number(m.amount) || 0),
      note: String(m.note || '').slice(0, 500),
    })),
    tour: {
      enabled: Boolean(entry.tour.enabled),
      destination: String(entry.tour.destination || '').slice(0, MAX_DEST_LEN),
      status,
      note: String(entry.tour.note || '').slice(0, MAX_TOUR_NOTE_LEN),
      expenses: entry.tour.expenses.slice(0, MAX_LIST_ITEMS).map((m) => ({
        id: String(m.id),
        amount: Math.max(0, Number(m.amount) || 0),
        note: String(m.note || '').slice(0, 500),
      })),
    },
    createdAt: existingCreatedAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export interface CloudFetchResult {
  entries: EntriesMap;
  createdAtMap: Record<string, Timestamp>;
  preferences: {
    prayerSchedule: PrayerSchedule;
    trackingStartDate: string;
    createdAt: Timestamp;
  } | null;
}

export async function fetchUserCloudData(uid: string): Promise<CloudFetchResult> {
  const entriesPath = `users/${uid}/entries`;
  const entries: EntriesMap = {};
  const createdAtMap: Record<string, Timestamp> = {};

  try {
    const q = query(
      collection(db, entriesPath),
      where('ownerId', '==', uid),
      limit(500)
    );
    const snap = await getDocs(q);
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const dateKey = typeof data.date === 'string' ? data.date : docSnap.id;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) continue;

      const base = createEmptyEntry(dateKey);
      const rawPrayers = (data.prayers || {}) as Partial<PrayerLog>;
      const rawTour = (data.tour || {}) as Partial<DailyEntry['tour']>;
      const validStatuses = ['departure', 'staying', 'return', 'daytrip'] as const;

      const normalized: DailyEntry = {
        ...base,
        date: dateKey,
        note: typeof data.note === 'string' ? data.note : '',
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        prayers: {
          ...createEmptyPrayers(),
          fajr: Boolean(rawPrayers.fajr),
          dhuhr: Boolean(rawPrayers.dhuhr),
          asr: Boolean(rawPrayers.asr),
          maghrib: Boolean(rawPrayers.maghrib),
          isha: Boolean(rawPrayers.isha),
        },
        deposits: Array.isArray(data.deposits) ? data.deposits : [],
        expenses: Array.isArray(data.expenses) ? data.expenses : [],
        tour: {
          enabled: Boolean(rawTour.enabled),
          destination: typeof rawTour.destination === 'string' ? rawTour.destination : '',
          status:
            rawTour.status && validStatuses.includes(rawTour.status)
              ? rawTour.status
              : 'departure',
          note: typeof rawTour.note === 'string' ? rawTour.note : '',
          expenses: Array.isArray(rawTour.expenses) ? rawTour.expenses : [],
        },
        updatedAt:
          data.updatedAt && typeof data.updatedAt.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : new Date().toISOString(),
      };

      if (hasEntryContent(normalized)) {
        entries[dateKey] = normalized;
        if (data.createdAt) {
          createdAtMap[dateKey] = data.createdAt as Timestamp;
        }
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, entriesPath);
  }

  let preferences: CloudFetchResult['preferences'] = null;
  const prefPath = `users/${uid}/settings/preferences`;
  try {
    const prefSnap = await getDoc(doc(db, 'users', uid, 'settings', 'preferences'));
    if (prefSnap.exists()) {
      const data = prefSnap.data();
      const rawSchedule = (data.prayerSchedule || {}) as Partial<PrayerSchedule>;
      const mergedSchedule: PrayerSchedule = {
        fajr: rawSchedule.fajr || DEFAULT_PRAYER_SCHEDULE.fajr,
        dhuhr: rawSchedule.dhuhr || DEFAULT_PRAYER_SCHEDULE.dhuhr,
        asr: rawSchedule.asr || DEFAULT_PRAYER_SCHEDULE.asr,
        maghrib: rawSchedule.maghrib || DEFAULT_PRAYER_SCHEDULE.maghrib,
        isha: rawSchedule.isha || DEFAULT_PRAYER_SCHEDULE.isha,
      };
      preferences = {
        prayerSchedule: mergedSchedule,
        trackingStartDate:
          typeof data.trackingStartDate === 'string' ? data.trackingStartDate : '',
        createdAt: data.createdAt as Timestamp,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, prefPath);
  }

  return { entries, createdAtMap, preferences };
}

export async function saveEntryToCloud(
  uid: string,
  entry: DailyEntry,
  existingCreatedAt?: Timestamp | null
): Promise<Timestamp | null> {
  const path = `users/${uid}/entries/${entry.date}`;
  try {
    const ref = doc(db, 'users', uid, 'entries', entry.date);
    const payload = sanitizeEntryPayload(uid, entry, existingCreatedAt);
    await setDoc(ref, payload);
    if (existingCreatedAt) return existingCreatedAt;
    const fresh = await getDoc(ref);
    return fresh.exists() ? (fresh.data().createdAt as Timestamp) : null;
  } catch (error) {
    handleFirestoreError(error, existingCreatedAt ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteEntryFromCloud(uid: string, dateKey: string): Promise<void> {
  const path = `users/${uid}/entries/${dateKey}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', dateKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePreferencesToCloud(
  uid: string,
  prayerSchedule: PrayerSchedule,
  trackingStartDate: string,
  existingCreatedAt?: Timestamp | null
): Promise<Timestamp | null> {
  const path = `users/${uid}/settings/preferences`;
  try {
    const ref = doc(db, 'users', uid, 'settings', 'preferences');
    await setDoc(ref, {
      ownerId: uid,
      prayerSchedule: {
        fajr: { start: prayerSchedule.fajr.start, end: prayerSchedule.fajr.end },
        dhuhr: { start: prayerSchedule.dhuhr.start, end: prayerSchedule.dhuhr.end },
        asr: { start: prayerSchedule.asr.start, end: prayerSchedule.asr.end },
        maghrib: { start: prayerSchedule.maghrib.start, end: prayerSchedule.maghrib.end },
        isha: { start: prayerSchedule.isha.start, end: prayerSchedule.isha.end },
      },
      trackingStartDate,
      createdAt: existingCreatedAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (existingCreatedAt) return existingCreatedAt;
    const fresh = await getDoc(ref);
    return fresh.exists() ? (fresh.data().createdAt as Timestamp) : null;
  } catch (error) {
    handleFirestoreError(
      error,
      existingCreatedAt ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}
