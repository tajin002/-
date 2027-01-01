import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { DailyEntry, MoneyItem, PrayerSchedule, TourStatus } from '../types';
import {
  PRAYER_LIST,
  TOUR_STATUS_LABELS,
  countPrayers,
  createEmptyEntry,
  createEmptyPrayers,
  createId,
  formatCurrency,
  formatFullDateBn,
  getWeekdayName,
  shiftDateKey,
  sumMoneyItems,
} from '../utils/calendar';
import { getPrayerStatus, getPrayerStatusLabel } from '../utils/prayerTimes';

interface DayEntryPanelProps {
  dateKey: string;
  entry: DailyEntry;
  hasSavedEntry: boolean;
  prayerSchedule: PrayerSchedule;
  trackingStartDate: string;
  now: Date;
  onSaveEntry: (updated: DailyEntry) => void;
  onChangeDate: (nextDateKey: string) => void;
  onClose: () => void;
}

const TOUR_STATUSES: TourStatus[] = ['departure', 'staying', 'return', 'daytrip'];

export function DayEntryPanel({
  dateKey,
  entry,
  hasSavedEntry,
  prayerSchedule,
  trackingStartDate,
  now,
  onSaveEntry,
  onChangeDate,
  onClose,
}: DayEntryPanelProps) {
  const [taskText, setTaskText] = useState('');
  const [depositAmount, setDepositAmount] = useState('');
  const [depositNote, setDepositNote] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseNote, setExpenseNote] = useState('');
  const [tourExpenseAmount, setTourExpenseAmount] = useState('');
  const [tourExpenseNote, setTourExpenseNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

  // Escape key closes drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const commit = (next: DailyEntry) => {
    onSaveEntry({ ...next, updatedAt: new Date().toISOString() });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1200);
  };

  // Tasks
  const handleAddTask = (e: FormEvent) => {
    e.preventDefault();
    const text = taskText.trim();
    if (!text) return;
    commit({
      ...entry,
      tasks: [...entry.tasks, { id: createId(), text, done: false }],
    });
    setTaskText('');
  };

  const handleToggleTask = (id: string) => {
    commit({
      ...entry,
      tasks: entry.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    });
  };

  const handleDeleteTask = (id: string) => {
    commit({
      ...entry,
      tasks: entry.tasks.filter((t) => t.id !== id),
    });
  };

  // Money helpers
  const addMoneyItem = (
    listKey: 'deposits' | 'expenses' | 'tourExpenses',
    rawAmount: string,
    rawNote: string,
    clearFn: () => void
  ) => {
    const num = parseFloat(rawAmount);
    if (!Number.isFinite(num) || num <= 0) return;
    const item: MoneyItem = {
      id: createId(),
      amount: num,
      note: rawNote.trim(),
    };
    if (listKey === 'deposits') {
      commit({ ...entry, deposits: [...entry.deposits, item] });
    } else if (listKey === 'expenses') {
      commit({ ...entry, expenses: [...entry.expenses, item] });
    } else {
      commit({
        ...entry,
        tour: { ...entry.tour, enabled: true, expenses: [...entry.tour.expenses, item] },
      });
    }
    clearFn();
  };

  const removeMoneyItem = (listKey: 'deposits' | 'expenses' | 'tourExpenses', id: string) => {
    if (listKey === 'deposits') {
      commit({ ...entry, deposits: entry.deposits.filter((i) => i.id !== id) });
    } else if (listKey === 'expenses') {
      commit({ ...entry, expenses: entry.expenses.filter((i) => i.id !== id) });
    } else {
      commit({
        ...entry,
        tour: { ...entry.tour, expenses: entry.tour.expenses.filter((i) => i.id !== id) },
      });
    }
  };

  const handleContinueTourNextDay = () => {
    const nextDate = shiftDateKey(dateKey, 1);
    const destination = entry.tour.destination.trim();
    const nextEntry = createEmptyEntry(nextDate);
    nextEntry.tour = {
      enabled: true,
      destination,
      status: 'staying',
      note: destination ? `${destination}-এ অবস্থান করছি।` : 'ট্যুরে অবস্থান করছি।',
      expenses: [],
    };
    onSaveEntry(nextEntry);
    onChangeDate(nextDate);
  };

  const totalDeposit = sumMoneyItems(entry.deposits);
  const totalExpense = sumMoneyItems(entry.expenses);
  const totalTourExpense = entry.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
  const netBalance = totalDeposit - totalExpense - totalTourExpense;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside className="relative z-10 w-full max-w-[560px] h-full bg-white shadow-xl flex flex-col animate-panel-in border-l border-slate-200">
        {/* Sticky Drawer Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{getWeekdayName(dateKey)}</span>
              {savedNotice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-teal-700 font-medium">সংরক্ষিত</span>
                </>
              )}
            </div>
            <h2 className="text-xl font-bold text-slate-900 truncate">
              {formatFullDateBn(dateKey)}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(dateKey, -1))}
              aria-label="আগের দিন"
              title="আগের দিন"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(dateKey, 1))}
              aria-label="পরের দিন"
              title="পরের দিন"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto thin-scroll px-5 sm:px-6 py-5 space-y-7">
          {/* 1. Daily Note */}
          <section>
            <label
              htmlFor="daily-note-input"
              className="block text-sm font-semibold text-slate-900 mb-2"
            >
              সারাদিনের নোট ও ঘটনা
            </label>
            <textarea
              id="daily-note-input"
              rows={4}
              value={entry.note}
              onChange={(e) => commit({ ...entry, note: e.target.value })}
              placeholder="আজ কী কী কাজ করেছেন, কোথায় গিয়েছেন বা কী ঘটেছে নিজের মতো করে লিখে রাখুন..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50/40 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none transition-colors leading-relaxed resize-y"
            />
          </section>

          {/* 1b. Five Waqt Prayer Tracker */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">পাঁচ ওয়াক্ত নামাজ</h3>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono tabular-nums text-teal-700 font-semibold">
                  {countPrayers(entry.prayers)}/5 আদায়
                </span>
                {(() => {
                  const currentPrayers = entry.prayers || createEmptyPrayers();
                  const qCount = PRAYER_LIST.filter(
                    (item) =>
                      getPrayerStatus(dateKey, item.key, currentPrayers[item.key], prayerSchedule, {
                        now,
                        trackingStartDate,
                        hasEntryOnDate: hasSavedEntry,
                      }) === 'qaza'
                  ).length;
                  return qCount > 0 ? (
                    <span className="text-rose-700 font-semibold">· {qCount} কাজা</span>
                  ) : null;
                })()}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {PRAYER_LIST.map((prayer) => {
                const currentPrayers = entry.prayers || createEmptyPrayers();
                const done = currentPrayers[prayer.key];
                const status = getPrayerStatus(dateKey, prayer.key, done, prayerSchedule, {
                  now,
                  trackingStartDate,
                  hasEntryOnDate: hasSavedEntry,
                });
                return (
                  <button
                    key={prayer.key}
                    type="button"
                    aria-pressed={done}
                    onClick={() =>
                      commit({
                        ...entry,
                        prayers: { ...currentPrayers, [prayer.key]: !done },
                      })
                    }
                    className={`py-2 px-1 rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                      status === 'done'
                        ? 'bg-teal-700 text-white border-teal-700'
                        : status === 'qaza'
                        ? 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100'
                        : status === 'active'
                        ? 'bg-teal-50/70 text-teal-900 border-teal-500'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-teal-500'
                    }`}
                  >
                    <span className="text-xs font-semibold whitespace-nowrap">{prayer.label}</span>
                    <span
                      className={`text-[10px] font-semibold leading-none ${
                        status === 'done'
                          ? 'text-teal-100'
                          : status === 'qaza'
                          ? 'text-rose-700'
                          : status === 'active'
                          ? 'text-teal-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {status === 'done' ? '✓ আদায়' : getPrayerStatusLabel(status)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2. Daily Tasks / Reminders */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">কাজ ও রিমাইন্ডার</h3>
              {entry.tasks.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {entry.tasks.filter((t) => t.done).length}/{entry.tasks.length} সম্পন্ন
                </span>
              )}
            </div>

            <form onSubmit={handleAddTask} className="flex gap-2 mb-3">
              <input
                type="text"
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                placeholder="নতুন কাজ বা রিমাইন্ডার লিখুন..."
                className="flex-1 h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!taskText.trim()}
                className="inline-flex items-center gap-1 px-3.5 h-10 text-sm font-medium text-white bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>যোগ</span>
              </button>
            </form>

            {entry.tasks.length > 0 ? (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white">
                {entry.tasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      aria-label={task.done ? 'অসম্পন্ন চিহ্নিত করুন' : 'সম্পন্ন চিহ্নিত করুন'}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        task.done
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-slate-300 hover:border-teal-600'
                      }`}
                    >
                      {task.done && <Check className="w-3.5 h-3.5" />}
                    </button>
                    <span
                      className={`flex-1 text-sm ${
                        task.done ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {task.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      aria-label="মুছুন"
                      className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-400">আজকের জন্য এখনো কোনো কাজ যোগ করা হয়নি।</p>
            )}
          </section>

          {/* 3. Daily Deposits */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">আজকের জমা (Deposit)</h3>
              <span className="text-sm font-mono tabular-nums font-semibold text-emerald-700">
                {formatCurrency(totalDeposit)}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addMoneyItem('deposits', depositAmount, depositNote, () => {
                  setDepositAmount('');
                  setDepositNote('');
                });
              }}
              className="grid grid-cols-12 gap-2 mb-3"
            >
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="টাকা (৳)"
                className="col-span-4 h-10 rounded-lg border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
              <input
                type="text"
                value={depositNote}
                onChange={(e) => setDepositNote(e.target.value)}
                placeholder="কোথা থেকে জমা (নোট)"
                className="col-span-6 h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!depositAmount || parseFloat(depositAmount) <= 0}
                className="col-span-2 h-10 inline-flex items-center justify-center text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
                aria-label="জমা যোগ করুন"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {entry.deposits.length > 0 && (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white">
                {entry.deposits.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <span className="text-sm text-slate-700 truncate">
                      {item.note || 'জমা'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono tabular-nums font-medium text-emerald-700">
                        {formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMoneyItem('deposits', item.id)}
                        aria-label="মুছুন"
                        className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 4. Daily Expenses */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">দৈনন্দিন খরচ (Expense)</h3>
              <span className="text-sm font-mono tabular-nums font-semibold text-amber-700">
                {formatCurrency(totalExpense)}
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                addMoneyItem('expenses', expenseAmount, expenseNote, () => {
                  setExpenseAmount('');
                  setExpenseNote('');
                });
              }}
              className="grid grid-cols-12 gap-2 mb-3"
            >
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                placeholder="টাকা (৳)"
                className="col-span-4 h-10 rounded-lg border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
              />
              <input
                type="text"
                value={expenseNote}
                onChange={(e) => setExpenseNote(e.target.value)}
                placeholder="কিসে খরচ করেছেন লিখুন"
                className="col-span-6 h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!expenseAmount || parseFloat(expenseAmount) <= 0}
                className="col-span-2 h-10 inline-flex items-center justify-center text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
                aria-label="খরচ যোগ করুন"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {entry.expenses.length > 0 && (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white">
                {entry.expenses.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                    <span className="text-sm text-slate-700 truncate">
                      {item.note || 'দৈনন্দিন খরচ'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono tabular-nums font-medium text-amber-700">
                        {formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMoneyItem('expenses', item.id)}
                        aria-label="মুছুন"
                        className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 5. Tour Tracking & Tour Expenses */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-700" />
                <h3 className="text-sm font-semibold text-slate-900">ট্যুর ও ট্যুর খরচ</h3>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={entry.tour.enabled}
                onClick={() =>
                  commit({
                    ...entry,
                    tour: { ...entry.tour, enabled: !entry.tour.enabled },
                  })
                }
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  entry.tour.enabled
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span>{entry.tour.enabled ? 'ট্যুর চালু আছে' : 'ট্যুর যুক্ত করুন'}</span>
              </button>
            </div>

            {entry.tour.enabled && (
              <div className="space-y-4 bg-sky-50/45 border border-sky-100 rounded-xl p-4">
                {/* Destination */}
                <div>
                  <label
                    htmlFor="tour-destination"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    গন্তব্যের নাম (Destination)
                  </label>
                  <input
                    id="tour-destination"
                    type="text"
                    value={entry.tour.destination}
                    onChange={(e) =>
                      commit({
                        ...entry,
                        tour: { ...entry.tour, destination: e.target.value },
                      })
                    }
                    placeholder="যেমন: কক্সবাজার, সাজেক ভ্যালি, সিলেট..."
                    className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>

                {/* Status segmented selector */}
                <div>
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    আজকের অবস্থা
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {TOUR_STATUSES.map((st) => {
                      const active = entry.tour.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            commit({
                              ...entry,
                              tour: { ...entry.tour, status: st },
                            })
                          }
                          className={`px-2 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-sky-700 text-white border-sky-700'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {TOUR_STATUS_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Tour note */}
                <div>
                  <label
                    htmlFor="tour-note"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    ট্যুরের নোট (রওনা, থাকা বা ঘোরাঘুরির বিবরণ)
                  </label>
                  <textarea
                    id="tour-note"
                    rows={2}
                    value={entry.tour.note}
                    onChange={(e) =>
                      commit({
                        ...entry,
                        tour: { ...entry.tour, note: e.target.value },
                      })
                    }
                    placeholder="যেমন: ১ তারিখে রাতের বাসে রওনা দিলাম / হোটেলে ছিলাম..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none resize-y"
                  />
                </div>

                {/* Tour Expenses */}
                <div className="pt-2 border-t border-sky-100">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-slate-800">ট্যুরের খরচ</span>
                    <span className="text-xs font-mono tabular-nums font-semibold text-sky-800">
                      {formatCurrency(totalTourExpense)}
                    </span>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addMoneyItem('tourExpenses', tourExpenseAmount, tourExpenseNote, () => {
                        setTourExpenseAmount('');
                        setTourExpenseNote('');
                      });
                    }}
                    className="grid grid-cols-12 gap-2 mb-2.5"
                  >
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={tourExpenseAmount}
                      onChange={(e) => setTourExpenseAmount(e.target.value)}
                      placeholder="টাকা (৳)"
                      className="col-span-4 h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={tourExpenseNote}
                      onChange={(e) => setTourExpenseNote(e.target.value)}
                      placeholder="বাস, হোটেল, খাবার..."
                      className="col-span-6 h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!tourExpenseAmount || parseFloat(tourExpenseAmount) <= 0}
                      className="col-span-2 h-9 inline-flex items-center justify-center text-white bg-sky-700 hover:bg-sky-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
                      aria-label="ট্যুর খরচ যোগ করুন"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </form>

                  {entry.tour.expenses.length > 0 && (
                    <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-white">
                      {entry.tour.expenses.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-3 py-2"
                        >
                          <span className="text-xs sm:text-sm text-slate-700 truncate">
                            {item.note || 'ট্যুর খরচ'}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs sm:text-sm font-mono tabular-nums font-medium text-sky-800">
                              {formatCurrency(item.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeMoneyItem('tourExpenses', item.id)}
                              aria-label="মুছুন"
                              className="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Continue tour to next day shortcut */}
                {(entry.tour.status === 'departure' || entry.tour.status === 'staying') && (
                  <button
                    type="button"
                    onClick={handleContinueTourNextDay}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-sky-800 bg-white border border-sky-200 hover:bg-sky-50 rounded-lg transition-colors"
                  >
                    <span>পরের দিনও এই ট্যুর চালু রাখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Sticky Footer Summary */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4 shrink-0">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="text-slate-600">
              জমা:{' '}
              <strong className="font-mono tabular-nums text-emerald-700">
                {formatCurrency(totalDeposit)}
              </strong>
            </span>
            <span className="text-slate-600">
              খরচ:{' '}
              <strong className="font-mono tabular-nums text-amber-700">
                {formatCurrency(totalExpense + totalTourExpense)}
              </strong>
            </span>
            <span className="text-slate-600">
              নিট:{' '}
              <strong
                className={`font-mono tabular-nums ${
                  netBalance >= 0 ? 'text-slate-900' : 'text-rose-700'
                }`}
              >
                {formatCurrency(netBalance)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            সম্পন্ন
          </button>
        </div>
      </aside>
    </div>
  );
}
