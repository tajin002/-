/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BackupModal } from './components/BackupModal';
import { DayEntryPanel } from './components/DayEntryPanel';
import { Header } from './components/Header';
import { LedgerView } from './components/LedgerView';
import { MonthlyCalendarView } from './components/MonthlyCalendarView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { TourView } from './components/TourView';
import type { CalendarViewMode, DailyEntry, EntriesMap, TourStatus, ViewTab } from './types';
import {
  createEmptyEntry,
  createId,
  getTodayKey,
  hasEntryContent,
  parseDateKey,
} from './utils/calendar';
import { buildSampleEntries, loadEntries, saveEntries } from './utils/storage';

export default function App() {
  const now = new Date();
  const [activeTab, setActiveTab] = useState<ViewTab>('calendar');
  const [year, setYear] = useState<number>(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState<number>(now.getMonth());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('grid');
  const [entries, setEntries] = useState<EntriesMap>(() => loadEntries());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState(false);

  // Persist to localStorage whenever entries change
  useEffect(() => {
    saveEntries(entries);
  }, [entries]);

  const handleSaveEntry = (updated: DailyEntry) => {
    setEntries((prev) => {
      const next = { ...prev };
      if (hasEntryContent(updated)) {
        next[updated.date] = updated;
      } else {
        delete next[updated.date];
      }
      return next;
    });
  };

  const handleSelectDate = (dateKey: string) => {
    const parsed = parseDateKey(dateKey);
    setYear(parsed.year);
    setMonthIndex(parsed.monthIndex);
    setSelectedDateKey(dateKey);
  };

  const handleOpenToday = () => {
    const todayKey = getTodayKey();
    const parsed = parseDateKey(todayKey);
    setYear(parsed.year);
    setMonthIndex(parsed.monthIndex);
    setSelectedDateKey(todayKey);
  };

  const handleQuickAddMoney = (
    kind: 'deposits' | 'expenses',
    dateKey: string,
    amount: number,
    note: string
  ) => {
    setEntries((prev) => {
      const existing = prev[dateKey] || createEmptyEntry(dateKey);
      const updated: DailyEntry = {
        ...existing,
        [kind]: [...existing[kind], { id: createId(), amount, note }],
        updatedAt: new Date().toISOString(),
      };
      return { ...prev, [dateKey]: updated };
    });
  };

  const handleDeleteMoneyItem = (
    kind: 'deposits' | 'expenses',
    dateKey: string,
    itemId: string
  ) => {
    setEntries((prev) => {
      const existing = prev[dateKey];
      if (!existing) return prev;
      const updated: DailyEntry = {
        ...existing,
        [kind]: existing[kind].filter((i) => i.id !== itemId),
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev };
      if (hasEntryContent(updated)) {
        next[dateKey] = updated;
      } else {
        delete next[dateKey];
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
      } else {
        delete next[dateKey];
      }
      return next;
    });
  };

  const handleLoadSample = () => {
    const sample = buildSampleEntries(year, monthIndex);
    setEntries((prev) => ({ ...sample, ...prev }));
  };

  const handleImportEntries = (imported: EntriesMap) => {
    setEntries((prev) => ({ ...prev, ...imported }));
  };

  const handleClearAll = () => {
    setEntries({});
  };

  const activeEntry = selectedDateKey
    ? entries[selectedDateKey] || createEmptyEntry(selectedDateKey)
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenToday={handleOpenToday}
      />

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {activeTab === 'calendar' && (
          <MonthlyCalendarView
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            viewMode={viewMode}
            onChangeYear={setYear}
            onChangeMonth={setMonthIndex}
            onChangeViewMode={setViewMode}
            onSelectDate={handleSelectDate}
            onOpenBackup={() => setIsBackupOpen(true)}
            onLoadSample={handleLoadSample}
          />
        )}

        {activeTab === 'deposits' && (
          <LedgerView
            mode="deposit"
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            onQuickAdd={(dateKey, amount, note) =>
              handleQuickAddMoney('deposits', dateKey, amount, note)
            }
            onDeleteItem={(dateKey, itemId) =>
              handleDeleteMoneyItem('deposits', dateKey, itemId)
            }
            onSelectDate={handleSelectDate}
            onChangeMonth={setMonthIndex}
          />
        )}

        {activeTab === 'expenses' && (
          <LedgerView
            mode="expense"
            year={year}
            monthIndex={monthIndex}
            entries={entries}
            onQuickAdd={(dateKey, amount, note) =>
              handleQuickAddMoney('expenses', dateKey, amount, note)
            }
            onDeleteItem={(dateKey, itemId) =>
              handleDeleteMoneyItem('expenses', dateKey, itemId)
            }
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
      </main>

      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>দিনলিপি — সকল তথ্য আপনার ডিভাইসে নিরাপদে সংরক্ষিত থাকে।</span>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setIsBackupOpen(true)}
              className="text-slate-600 hover:text-teal-700 font-medium transition-colors whitespace-nowrap"
            >
              ব্যাকআপ ও রিস্টোর
            </button>
          </div>
        </div>
      </footer>

      <OfflineIndicator />

      {selectedDateKey && activeEntry && (
        <DayEntryPanel
          dateKey={selectedDateKey}
          entry={activeEntry}
          onSaveEntry={handleSaveEntry}
          onChangeDate={handleSelectDate}
          onClose={() => setSelectedDateKey(null)}
        />
      )}

      {isBackupOpen && (
        <BackupModal
          entries={entries}
          onImportEntries={handleImportEntries}
          onLoadSample={handleLoadSample}
          onClearAll={handleClearAll}
          onClose={() => setIsBackupOpen(false)}
        />
      )}
    </div>
  );
}
