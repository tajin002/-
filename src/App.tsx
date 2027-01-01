/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import type { Timestamp } from 'firebase/firestore';
import { AccountModal } from './components/AccountModal';
import { BackupModal } from './components/BackupModal';
import { DayEntryPanel } from './components/DayEntryPanel';
import { Header } from './components/Header';
import { LedgerView } from './components/LedgerView';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PrayerView } from './components/PrayerView';
import { TourView } from './components/TourView';
import { useTabSwipe } from './hooks/useTabSwipe';
import { auth, googleProvider } from './firebase';
import type {
  CalendarViewMode,
  DailyEntry,
  EntriesMap,
  PrayerKey,
  PrayerSchedule,
  PrayerSettings,
  TourStatus,
  ViewTab,
} from './types';
import {
  createEmptyEntry,
  createEmptyPrayers,
  createId,
  hasEntryContent,
  parseDateKey,
} from './utils/calendar';
import { isRunningInIframe, mapFirebaseAuthError } from './utils/authErrors';
import {
  deleteEntryFromCloud,
  fetchUserCloudData,
  saveEntryToCloud,
  savePreferencesToCloud,
} from './utils/cloudSync';
import {
  loadPrayerSchedule,
  loadPrayerSettings,
  loadTrackingStartDate,
  savePrayerSchedule,
  savePrayerSettings,
} from './utils/prayerTimes';
import { buildSampleEntries, loadEntries, saveEntries } from './utils/storage';

const TAB_ORDER: ViewTab[] = ['calendar', 'prayers', 'expenses', 'tours'];

function formatSyncTimeBn(): string {
  const now = new Date();
  return now.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
}

export default function App() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState<ViewTab>('calendar');
  const [tabDirection, setTabDirection] = useState<'none' | 'next' | 'prev'>('none');
  const [year, setYear] = useState<number>(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState<number>(now.getMonth());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('grid');
  const [entries, setEntries] = useState<EntriesMap>(() => loadEntries());
  const [prayerSchedule, setPrayerSchedule] = useState<PrayerSchedule>(() => loadPrayerSchedule());
  const [prayerSettings, setPrayerSettings] = useState<PrayerSettings>(() => loadPrayerSettings());
  const [nowTick, setNowTick] = useState<Date>(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  // Firebase Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);

  const createdAtMapRef = useRef<Record<string, Timestamp>>({});
  const prefCreatedAtRef = useRef<Timestamp | null>(null);
  const saveTimersRef = useRef<Record<string, number>>({});
  const prefTimerRef = useRef<number | null>(null);
  const entriesRef = useRef<EntriesMap>(entries);
  const scheduleRef = useRef<PrayerSchedule>(prayerSchedule);
  const skipNextPrefUploadRef = useRef(false);

  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  useEffect(() => {
    scheduleRef.current = prayerSchedule;
  }, [prayerSchedule]);

  const trackingStartDate = loadTrackingStartDate(entries);

  // Always mirror locally for instant offline access
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  useEffect(() => {
    savePrayerSchedule(prayerSchedule);
  }, [prayerSchedule]);

  useEffect(() => {
    savePrayerSettings(prayerSettings);
  }, [prayerSettings]);

  // Keep clock fresh every 30s so passed waqts flip to Qaza automatically
  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync user data from Firestore and push any local-only entries created before login
  const syncWithCloud = useCallback(
    async (activeUser: User) => {
      setSyncing(true);
      setSyncError(null);
      try {
        const result = await fetchUserCloudData(activeUser.uid);
        createdAtMapRef.current = { ...result.createdAtMap };

        // Merge: cloud wins for overlapping dates, local-only dates get preserved and uploaded
        const currentLocal = entriesRef.current;
        const merged: EntriesMap = { ...result.entries };
        const localOnlyEntries: DailyEntry[] = [];

        for (const [dateKey, localEntry] of Object.entries(currentLocal)) {
          if (!merged[dateKey] && hasEntryContent(localEntry)) {
            merged[dateKey] = localEntry;
            localOnlyEntries.push(localEntry);
          }
        }

        // Upload any local-only entries created prior to login
        for (const item of localOnlyEntries) {
          const ts = await saveEntryToCloud(activeUser.uid, item, null);
          if (ts) createdAtMapRef.current[item.date] = ts;
        }

        setEntries(merged);

        // Sync preferences
        if (result.preferences) {
          prefCreatedAtRef.current = result.preferences.createdAt;
          skipNextPrefUploadRef.current = true;
          setPrayerSchedule(result.preferences.prayerSchedule);
        } else {
          const ts = await savePreferencesToCloud(
            activeUser.uid,
            scheduleRef.current,
            loadTrackingStartDate(merged),
            null
          );
          if (ts) prefCreatedAtRef.current = ts;
        }

        setLastSyncedAt(formatSyncTimeBn());
      } catch (err) {
        console.error('Cloud sync failed:', err);
        setSyncError('ক্লাউড সিঙ্ক করতে সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
      } finally {
        setSyncing(false);
      }
    },
    []
  );

  // Complete mobile redirect sign-in if returning from Google
  useEffect(() => {
    void getRedirectResult(auth).catch((err) => {
      const details = mapFirebaseAuthError(err);
      setAuthErrorCode(details.code);
      setSyncError(details.message);
      setIsAccountOpen(true);
    });
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setAuthErrorCode(null);
        setSyncError(null);
        void syncWithCloud(nextUser);
      } else {
        createdAtMapRef.current = {};
        prefCreatedAtRef.current = null;
        setLastSyncedAt(null);
      }
    });
    return unsubscribe;
  }, [syncWithCloud]);

  // Debounced single-entry cloud write (quota-efficient: avoids keystroke storms)
  const scheduleEntryCloudWrite = useCallback(
    (dateKey: string, nextEntry: DailyEntry | null) => {
      if (!authReady || !user) return;
      if (saveTimersRef.current[dateKey]) {
        window.clearTimeout(saveTimersRef.current[dateKey]);
      }
      saveTimersRef.current[dateKey] = window.setTimeout(async () => {
        try {
          if (nextEntry && hasEntryContent(nextEntry)) {
            const ts = await saveEntryToCloud(
              user.uid,
              nextEntry,
              createdAtMapRef.current[dateKey] || null
            );
            if (ts) createdAtMapRef.current[dateKey] = ts;
          } else if (createdAtMapRef.current[dateKey]) {
            await deleteEntryFromCloud(user.uid, dateKey);
            delete createdAtMapRef.current[dateKey];
          }
          setLastSyncedAt(formatSyncTimeBn());
        } catch (err) {
          console.error('Entry sync failed:', err);
          setSyncError('ক্লাউডে সেভ হতে সমস্যা হয়েছে। পরে আবার সিঙ্ক করুন।');
        }
      }, 1000);
    },
    [authReady, user]
  );

  // Debounced preferences cloud write when user edits prayer times
  useEffect(() => {
    if (!authReady || !user) return;
    if (skipNextPrefUploadRef.current) {
      skipNextPrefUploadRef.current = false;
      return;
    }
    if (prefTimerRef.current) {
      window.clearTimeout(prefTimerRef.current);
    }
    prefTimerRef.current = window.setTimeout(async () => {
      try {
        const ts = await savePreferencesToCloud(
          user.uid,
          prayerSchedule,
          loadTrackingStartDate(entriesRef.current),
          prefCreatedAtRef.current
        );
        if (ts) prefCreatedAtRef.current = ts;
        setLastSyncedAt(formatSyncTimeBn());
      } catch (err) {
        console.error('Preferences sync failed:', err);
      }
    }, 1200);
  }, [authReady, prayerSchedule, user]);

  // Clear pending timers on unmount
  useEffect(() => {
    const timers = saveTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
      if (prefTimerRef.current) window.clearTimeout(prefTimerRef.current);
    };
  }, []);

  const handleSignIn = async () => {
    setSyncError(null);
    setAuthErrorCode(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsAccountOpen(false);
    } catch (err) {
      const details = mapFirebaseAuthError(err);
      console.error('Sign in failed:', details.code, err);

      // On standalone mobile/desktop browsers, auto-fallback to redirect when popups are blocked
      if (details.shouldTryRedirect && !isRunningInIframe()) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          const redirectDetails = mapFirebaseAuthError(redirectErr);
          setAuthErrorCode(redirectDetails.code);
          setSyncError(redirectDetails.message);
          return;
        }
      }

      setAuthErrorCode(details.code);
      setSyncError(details.message);
    }
  };

  const handleSignInRedirect = async () => {
    setSyncError(null);
    setAuthErrorCode(null);
    try {
      await signInWithRedirect(auth, googleProvider);
    } catch (err) {
      const details = mapFirebaseAuthError(err);
      console.error('Redirect sign in failed:', details.code, err);
      setAuthErrorCode(details.code);
      setSyncError(details.message);
    }
  };

  const handleSignOut = async () => {
    setSyncError(null);
    setAuthErrorCode(null);
    try {
      await signOut(auth);
      setIsAccountOpen(false);
    } catch (err) {
      console.error('Sign out failed:', err);
      setSyncError('লগআউট করতে সমস্যা হয়েছে।');
    }
  };

  const handleManualSync = async () => {
    if (!user) return;
    await syncWithCloud(user);
  };

  const handleSaveEntry = (updated: DailyEntry) => {
    const filled = hasEntryContent(updated);
    setEntries((prev) => {
      const next = { ...prev };
      if (filled) {
        next[updated.date] = updated;
      } else {
        delete next[updated.date];
      }
      return next;
    });
    scheduleEntryCloudWrite(updated.date, filled ? updated : null);
  };

  const handleSelectDate = (dateKey: string) => {
    const parsed = parseDateKey(dateKey);
    setYear(parsed.year);
    setMonthIndex(parsed.monthIndex);
    setSelectedDateKey(dateKey);
  };

  const handleAddDailyExpense = (dateKey: string, amount: number, note: string) => {
    setEntries((prev) => {
      const existing = prev[dateKey] || createEmptyEntry(dateKey);
      const updated: DailyEntry = {
        ...existing,
        expenses: [...existing.expenses, { id: createId(), amount, note }],
        updatedAt: new Date().toISOString(),
      };
      scheduleEntryCloudWrite(dateKey, updated);
      return { ...prev, [dateKey]: updated };
    });
  };

  const handleDeleteDailyExpense = (dateKey: string, itemId: string) => {
    setEntries((prev) => {
      const existing = prev[dateKey];
      if (!existing) return prev;
      const updated: DailyEntry = {
        ...existing,
        expenses: existing.expenses.filter((i) => i.id !== itemId),
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev };
      if (hasEntryContent(updated)) {
        next[dateKey] = updated;
        scheduleEntryCloudWrite(dateKey, updated);
      } else {
        delete next[dateKey];
        scheduleEntryCloudWrite(dateKey, null);
      }
      return next;
    });
  };

  const handleQuickAddTourDay = (
    dateKey: string,
    destination: string,
    status: TourStatus,
    note: string
  ) => {
    setEntries((prev) => {
      const existing = prev[dateKey] || createEmptyEntry(dateKey);
      const updated: DailyEntry = {
        ...existing,
        tour: {
          ...existing.tour,
          enabled: true,
          destination,
          status,
          note: note || existing.tour.note,
        },
        updatedAt: new Date().toISOString(),
      };
      scheduleEntryCloudWrite(dateKey, updated);
      return { ...prev, [dateKey]: updated };
    });
  };

  const handleDeleteTourExpense = (dateKey: string, itemId: string) => {
    setEntries((prev) => {
      const existing = prev[dateKey];
      if (!existing) return prev;
      const updated: DailyEntry = {
        ...existing,
        tour: {
          ...existing.tour,
          expenses: existing.tour.expenses.filter((i) => i.id !== itemId),
        },
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev };
      if (hasEntryContent(updated)) {
        next[dateKey] = updated;
        scheduleEntryCloudWrite(dateKey, updated);
      } else {
        delete next[dateKey];
        scheduleEntryCloudWrite(dateKey, null);
      }
      return next;
    });
  };

  const handleTogglePrayer = (dateKey: string, prayer: PrayerKey) => {
    setEntries((prev) => {
      const existing = prev[dateKey] || createEmptyEntry(dateKey);
      const currentPrayers = existing.prayers || createEmptyPrayers();
      const updated: DailyEntry = {
        ...existing,
        prayers: { ...currentPrayers, [prayer]: !currentPrayers[prayer] },
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev };
      if (hasEntryContent(updated)) {
        next[dateKey] = updated;
        scheduleEntryCloudWrite(dateKey, updated);
      } else {
        delete next[dateKey];
        scheduleEntryCloudWrite(dateKey, null);
      }
      return next;
    });
  };

  const handleMarkAllPrayersForDay = (dateKey: string, done: boolean) => {
    setEntries((prev) => {
      const existing = prev[dateKey] || createEmptyEntry(dateKey);
      const updated: DailyEntry = {
        ...existing,
        prayers: { fajr: done, dhuhr: done, asr: done, maghrib: done, isha: done },
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev };
      if (hasEntryContent(updated)) {
        next[dateKey] = updated;
        scheduleEntryCloudWrite(dateKey, updated);
      } else {
        delete next[dateKey];
        scheduleEntryCloudWrite(dateKey, null);
      }
      return next;
    });
  };

  const handleLoadSample = () => {
    const sample = buildSampleEntries(year, monthIndex);
    setEntries((prev) => {
      const next = { ...sample, ...prev };
      if (user) {
        Object.keys(sample).forEach((dk) => {
          if (!prev[dk]) scheduleEntryCloudWrite(dk, sample[dk]);
        });
      }
      return next;
    });
  };

  const handleImportEntries = (imported: EntriesMap) => {
    setEntries((prev) => {
      const next = { ...prev, ...imported };
      if (user) {
        Object.values(imported).forEach((item) => {
          scheduleEntryCloudWrite(item.date, item);
        });
      }
      return next;
    });
  };

  const handleClearAll = () => {
    const keys = Object.keys(entriesRef.current);
    setEntries({});
    if (user) {
      keys.forEach((dk) => scheduleEntryCloudWrite(dk, null));
    }
  };

  const handleSelectTab = useCallback(
    (nextTab: ViewTab) => {
      if (nextTab === activeTab) return;
      const curIdx = TAB_ORDER.indexOf(activeTab);
      const nextIdx = TAB_ORDER.indexOf(nextTab);
      setTabDirection(nextIdx > curIdx ? 'next' : 'prev');
      setActiveTab(nextTab);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activeTab]
  );

  const swipeHandlers = useTabSwipe({
    enabled: !selectedDateKey && !isBackupOpen && !isAccountOpen,
    onSwipeLeft: () => {
      const curIdx = TAB_ORDER.indexOf(activeTab);
      if (curIdx < TAB_ORDER.length - 1) {
        handleSelectTab(TAB_ORDER[curIdx + 1]);
      }
    },
    onSwipeRight: () => {
      const curIdx = TAB_ORDER.indexOf(activeTab);
      if (curIdx > 0) {
        handleSelectTab(TAB_ORDER[curIdx - 1]);
      }
    },
  });

  const activeEntry = selectedDateKey
    ? entries[selectedDateKey] || createEmptyEntry(selectedDateKey)
    : null;

  const tabAnimClass =
    tabDirection === 'next'
      ? 'animate-tab-next'
      : tabDirection === 'prev'
      ? 'animate-tab-prev'
      : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 overflow-x-clip">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        userEmail={user?.email || null}
        userName={user?.displayName || null}
        onOpenAccount={() => setIsAccountOpen(true)}
      />

      <main
        {...swipeHandlers}
        className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-24 md:pb-12 touch-pan-y"
      >
        <div key={activeTab} className={tabAnimClass}>
        {activeTab === 'calendar' && (
          <MonthlyCalendarView
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            prayerSchedule={prayerSchedule}
            prayerSettings={prayerSettings}
            trackingStartDate={trackingStartDate}
            now={nowTick}
            viewMode={viewMode}
            onChangeYear={setYear}
            onChangeMonth={setMonthIndex}
            onChangeViewMode={setViewMode}
            onSelectDate={handleSelectDate}
            onOpenBackup={() => setIsBackupOpen(true)}
            onLoadSample={handleLoadSample}
          />
        )}

        {activeTab === 'prayers' && (
          <PrayerView
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            prayerSchedule={prayerSchedule}
            prayerSettings={prayerSettings}
            trackingStartDate={trackingStartDate}
            now={nowTick}
            onChangePrayerSchedule={setPrayerSchedule}
            onChangePrayerSettings={setPrayerSettings}
            onChangeYear={setYear}
            onChangeMonth={setMonthIndex}
            onTogglePrayer={handleTogglePrayer}
            onMarkAllPrayersForDay={handleMarkAllPrayersForDay}
            onSelectDate={handleSelectDate}
          />
        )}

        {activeTab === 'expenses' && (
          <LedgerView
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            onQuickAdd={handleAddDailyExpense}
            onDeleteItem={handleDeleteDailyExpense}
            onSelectDate={handleSelectDate}
            onChangeMonth={setMonthIndex}
          />
        )}

        {activeTab === 'tours' && (
          <TourView
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            onQuickAddTourDay={handleQuickAddTourDay}
            onDeleteTourExpense={handleDeleteTourExpense}
            onSelectDate={handleSelectDate}
          />
        )}
        </div>
      </main>

      <footer className="hidden md:block border-t border-slate-200/80 bg-white no-print">
        <div className="max-w-[1160px] mx-auto px-6 lg:px-8 py-4 flex items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {user
              ? syncing
                ? 'দিনলিপি — ক্লাউডে সিঙ্ক হচ্ছে...'
                : `দিনলিপি · ${user.email}`
              : 'দিনলিপি — সব ফোনে ডেটা রাখতে Google দিয়ে লগইন করুন।'}
          </span>
          <div className="flex items-center gap-4">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setIsAccountOpen(true)}
              className="text-slate-600 hover:text-teal-700 font-medium transition-colors whitespace-nowrap"
            >
              {user ? 'অ্যাকাউন্ট' : 'লগইন'}
            </button>
            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="text-slate-600 hover:text-teal-700 font-medium transition-colors whitespace-nowrap"
            >
              ব্যাকআপ ও এক্সেল
            </button>
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      {selectedDateKey && activeEntry && (
        <DayEntryPanel
          dateKey={selectedDateKey}
          entry={activeEntry}
          hasSavedEntry={Boolean(entries[selectedDateKey])}
          prayerSchedule={prayerSchedule}
          prayerSettings={prayerSettings}
          trackingStartDate={trackingStartDate}
          now={nowTick}
          onSaveEntry={handleSaveEntry}
          onChangeDate={handleSelectDate}
          onClose={() => setSelectedDateKey(null)}
        />
      )}

      {isBackupOpen && (
        <BackupModal
          year={year}
          monthIndex={monthIndex}
          entries={entries}
          prayerSchedule={prayerSchedule}
          prayerSettings={prayerSettings}
          onImportEntries={handleImportEntries}
          onLoadSample={handleLoadSample}
          onClearAll={handleClearAll}
          onClose={() => setIsBackupOpen(false)}
        />
      )}

      {isAccountOpen && (
        <AccountModal
          user={user}
          syncing={syncing}
          lastSyncedAt={lastSyncedAt}
          syncError={syncError}
          authErrorCode={authErrorCode}
          onSignIn={handleSignIn}
          onSignInRedirect={handleSignInRedirect}
          onSignOut={handleSignOut}
          onManualSync={handleManualSync}
          onClose={() => setIsAccountOpen(false)}
        />
      )}
    </div>
  );
}
