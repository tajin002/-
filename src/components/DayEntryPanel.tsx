import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type { DailyEntry, MoneyItem, PrayerSchedule, PrayerSettings, TourStatus } from '../types';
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
import {
  formatTime12h,
  formatTime12hCompact,
  getPrayerStatus,
  getPrayerStatusLabel,
  resolveDayPrayerInfo,
} from '../utils/prayerTimes';

interface DayEntryPanelProps {
  dateKey: string;
  entry: DailyEntry;
  hasSavedEntry: boolean;
  prayerSchedule: PrayerSchedule;
  prayerSettings: PrayerSettings;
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
  prayerSettings,
  trackingStartDate,
  now,
  onSaveEntry,
  onChangeDate,
  onClose,
}: DayEntryPanelProps) {
  const [taskText, setTaskText] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseNote, setExpenseNote] = useState('');
  const [tourExpenseAmount, setTourExpenseAmount] = useState('');
  const [tourExpenseNote, setTourExpenseNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);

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

  const addMoneyItem = (
    listKey: 'expenses' | 'tourExpenses',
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
    if (listKey === 'expenses') {
      commit({ ...entry, expenses: [...entry.expenses, item] });
    } else {
      commit({
        ...entry,
        tour: { ...entry.tour, enabled: true, expenses: [...entry.tour.expenses, item] },
      });
    }
    clearFn();
  };

  const removeMoneyItem = (listKey: 'expenses' | 'tourExpenses', id: string) => {
    if (listKey === 'expenses') {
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

  const totalExpense = sumMoneyItems(entry.expenses);
  const totalTourExpense = entry.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
  const dayPrayerInfo = resolveDayPrayerInfo(dateKey, prayerSchedule, prayerSettings);
  const activeTimeZone =
    prayerSettings.mode === 'auto' ? prayerSettings.location.timeZone : undefined;
  const currentPrayers = entry.prayers || createEmptyPrayers();
  const qCount = PRAYER_LIST.filter(
    (item) =>
      getPrayerStatus(dateKey, item.key, currentPrayers[item.key], dayPrayerInfo.schedule, {
        now,
        trackingStartDate,
        hasEntryOnDate: hasSavedEntry,
        timeZone: activeTimeZone,
      }) === 'qaza'
  ).length;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-full max-w-[520px] h-full bg-white shadow-2xl flex flex-col animate-panel-in">
        {/* Clean Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{getWeekdayName(dateKey)}</span>
              {savedNotice && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-teal-700 font-semibold">সংরক্ষিত</span>
                </>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {formatFullDateBn(dateKey)}
            </h2>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(dateKey, -1))}
              aria-label="আগের দিন"
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeDate(shiftDateKey(dateKey, 1))}
              aria-label="পরের দিন"
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Clean Scrollable Body — Hairline Sections, Zero Nested Boxes */}
        <div className="flex-1 overflow-y-auto thin-scroll px-5 py-5 space-y-6">
          {/* 1. Note */}
          <section>
            <label
              htmlFor="daily-note-input"
              className="block text-sm font-semibold text-slate-900 mb-2"
            >
              আজকের নোট
            </label>
            <textarea
              id="daily-note-input"
              rows={3}
              value={entry.note}
              onChange={(e) => commit({ ...entry, note: e.target.value })}
              placeholder="আজ কী করেছেন, কী ঘটেছে সংক্ষেপে লিখে রাখুন..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none transition-colors leading-relaxed resize-y"
            />
          </section>

          {/* 2. Five Waqt Prayers */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-baseline justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">পাঁচ ওয়াক্ত নামাজ</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {dayPrayerInfo.locationLabel} · সূর্যোদয়{' '}
                  <span className="font-mono tabular-nums">
                    {formatTime12h(dayPrayerInfo.sunrise)}
                  </span>
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums shrink-0">
                <span className="text-teal-700 font-semibold">{countPrayers(entry.prayers)}/5</span>
                {qCount > 0 && (
                  <span className="font-sans text-rose-600 font-semibold ml-1.5">
                    · {qCount} কাজা
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {PRAYER_LIST.map((prayer) => {
                const done = currentPrayers[prayer.key];
                const win = dayPrayerInfo.schedule[prayer.key];
                const status = getPrayerStatus(dateKey, prayer.key, done, dayPrayerInfo.schedule, {
                  now,
                  trackingStartDate,
                  hasEntryOnDate: hasSavedEntry,
                  timeZone: activeTimeZone,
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
                    className={`min-h-[68px] py-2 px-1 rounded-xl border flex flex-col items-center justify-center gap-1 transition-colors ${
                      status === 'done'
                        ? 'bg-teal-700 text-white border-teal-700'
                        : status === 'qaza'
                        ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                        : status === 'active'
                        ? 'bg-teal-50 text-teal-900 border-teal-400'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xs font-semibold whitespace-nowrap">{prayer.label}</span>
                    <span
                      className={`text-[10px] font-mono tabular-nums leading-none ${
                        status === 'done' ? 'text-teal-100' : 'text-slate-500'
                      }`}
                    >
                      {formatTime12hCompact(win.start)}
                    </span>
                    <span
                      className={`text-[10px] font-medium leading-none ${
                        status === 'done'
                          ? 'text-teal-100'
                          : status === 'qaza'
                          ? 'text-rose-700'
                          : status === 'active'
                          ? 'text-teal-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {status === 'done' ? '✓' : getPrayerStatusLabel(status)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 3. Tasks */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-sm font-semibold text-slate-900">কাজ ও রিমাইন্ডার</h3>
              {entry.tasks.length > 0 && (
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {entry.tasks.filter((t) => t.done).length}/{entry.tasks.length}
                </span>
              )}
            </div>

            <form onSubmit={handleAddTask} className="flex gap-2">
              <input
                type="text"
                value={taskText}
                onChange={(e) => setTaskText(e.target.value)}
                placeholder="নতুন কাজ লিখুন..."
                className="flex-1 h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!taskText.trim()}
                className="px-4 h-11 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                যোগ
              </button>
            </form>

            {entry.tasks.length > 0 && (
              <ul className="mt-2.5 divide-y divide-slate-100">
                {entry.tasks.map((task) => (
                  <li key={task.id} className="flex items-center gap-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      aria-label={task.done ? 'অসম্পন্ন চিহ্নিত করুন' : 'সম্পন্ন চিহ্নিত করুন'}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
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
                      className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 4. Daily Expense */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Wallet className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-semibold text-slate-900">দৈনন্দিন খরচ</h3>
              </div>
              <span className="text-sm font-mono tabular-nums font-bold text-amber-700">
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
              className="grid grid-cols-12 gap-2"
            >
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                value={expenseAmount}
                onChange={(e) => setExpenseAmount(e.target.value)}
                placeholder="টাকা (৳)"
                className="col-span-4 h-11 rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
              />
              <input
                type="text"
                value={expenseNote}
                onChange={(e) => setExpenseNote(e.target.value)}
                placeholder="কিসে খরচ করেছেন"
                className="col-span-6 h-11 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!expenseAmount || parseFloat(expenseAmount) <= 0}
                className="col-span-2 h-11 inline-flex items-center justify-center text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl transition-colors"
                aria-label="দৈনন্দিন খরচ যোগ করুন"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {entry.expenses.length > 0 && (
              <ul className="mt-2.5 divide-y divide-slate-100">
                {entry.expenses.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-sm text-slate-700 truncate">
                      {item.note || 'দৈনন্দিন খরচ'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono tabular-nums font-semibold text-amber-700">
                        {formatCurrency(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeMoneyItem('expenses', item.id)}
                        aria-label="মুছুন"
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 5. Tour Expense (Strictly Separate!) */}
          <section className="pt-5 border-t border-slate-100">
            <div className="flex items-center justify-between gap-3 mb-2.5">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-sky-700" />
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">ট্যুর ও খরচ</h3>
                  <p className="text-[11px] text-slate-400">দৈনন্দিন খরচ থেকে আলাদা</p>
                </div>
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
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-colors ${
                  entry.tour.enabled
                    ? 'bg-sky-700 text-white border-sky-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {entry.tour.enabled ? 'চালু আছে' : 'যুক্ত করুন'}
              </button>
            </div>

            {entry.tour.enabled && (
              <div className="space-y-3.5 pt-2">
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
                  placeholder="গন্তব্যের নাম (যেমন: কক্সবাজার, সাজেক...)"
                  className="w-full h-11 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                />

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
                        className={`px-2 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap ${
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
                  placeholder="ভ্রমণের ছোট নোট (ঐচ্ছিক)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none resize-y"
                />

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addMoneyItem('tourExpenses', tourExpenseAmount, tourExpenseNote, () => {
                      setTourExpenseAmount('');
                      setTourExpenseNote('');
                    });
                  }}
                  className="grid grid-cols-12 gap-2"
                >
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={tourExpenseAmount}
                    onChange={(e) => setTourExpenseAmount(e.target.value)}
                    placeholder="টাকা (৳)"
                    className="col-span-4 h-11 rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={tourExpenseNote}
                    onChange={(e) => setTourExpenseNote(e.target.value)}
                    placeholder="বাস, হোটেল, খাবার..."
                    className="col-span-6 h-11 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!tourExpenseAmount || parseFloat(tourExpenseAmount) <= 0}
                    className="col-span-2 h-11 inline-flex items-center justify-center text-white bg-sky-700 hover:bg-sky-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl transition-colors"
                    aria-label="ট্যুর খরচ যোগ করুন"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </form>

                {entry.tour.expenses.length > 0 && (
                  <ul className="divide-y divide-slate-100">
                    {entry.tour.expenses.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 py-2">
                        <span className="text-sm text-slate-700 truncate">
                          {item.note || 'ট্যুর খরচ'}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-mono tabular-nums font-semibold text-sky-700">
                            {formatCurrency(item.amount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeMoneyItem('tourExpenses', item.id)}
                            aria-label="মুছুন"
                            className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {(entry.tour.status === 'departure' || entry.tour.status === 'staying') && (
                  <button
                    type="button"
                    onClick={handleContinueTourNextDay}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 rounded-xl transition-colors"
                  >
                    <span>পরের দিনও এই ট্যুর চালু রাখুন</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </section>
        </div>

        {/* Clean Sticky Footer Summary */}
        <div className="px-5 py-3.5 pb-safe border-t border-slate-100 bg-slate-50/80 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-4 text-xs">
            <span className="text-slate-500">
              দৈনিক{' '}
              <strong className="font-mono tabular-nums text-amber-700">
                {formatCurrency(totalExpense)}
              </strong>
            </span>
            <span className="text-slate-500">
              ট্যুর{' '}
              <strong className="font-mono tabular-nums text-sky-700">
                {formatCurrency(totalTourExpense)}
              </strong>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            সম্পন্ন
          </button>
        </div>
      </aside>
    </div>
  );
}
