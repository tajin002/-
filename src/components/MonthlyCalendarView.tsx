import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileSpreadsheet,
  List,
  Plus,
} from 'lucide-react';
import type { CalendarViewMode, EntriesMap, PrayerSchedule, PrayerSettings } from '../types';
import {
  MONTHS_BN,
  TOUR_STATUS_LABELS,
  WEEKDAYS_SHORT_BN,
  countPrayers,
  formatCurrency,
  formatDateKey,
  formatNumberCompact,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getMonthTotals,
  getTodayKey,
  getWeekdayName,
  hasEntryContent,
  isWeekendDay,
  sumMoneyItems,
} from '../utils/calendar';
import { countDayQaza, getScheduleForDate } from '../utils/prayerTimes';

interface MonthlyCalendarViewProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  prayerSchedule: PrayerSchedule;
  prayerSettings: PrayerSettings;
  trackingStartDate: string;
  now: Date;
  viewMode: CalendarViewMode;
  onChangeYear: (year: number) => void;
  onChangeMonth: (monthIndex: number) => void;
  onChangeViewMode: (mode: CalendarViewMode) => void;
  onSelectDate: (dateKey: string) => void;
  onOpenBackup: () => void;
  onLoadSample: () => void;
}

export function MonthlyCalendarView({
  year,
  monthIndex,
  entries,
  prayerSchedule,
  prayerSettings,
  trackingStartDate,
  now,
  viewMode,
  onChangeYear,
  onChangeMonth,
  onChangeViewMode,
  onSelectDate,
  onOpenBackup,
  onLoadSample,
}: MonthlyCalendarViewProps) {
  const todayKey = getTodayKey();
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const firstWeekday = getFirstWeekdayOfMonth(year, monthIndex);
  const totals = getMonthTotals(entries, year, monthIndex);
  const totalSavedDays = Object.keys(entries).length;

  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const leadingBlanks = Array.from({ length: firstWeekday }, (_, i) => i);

  const activeTimeZone =
    prayerSettings.mode === 'auto' ? prayerSettings.location.timeZone : undefined;

  const monthQaza = dayNumbers.reduce((sum, day) => {
    const dk = formatDateKey(year, monthIndex, day);
    const daySched = getScheduleForDate(dk, prayerSchedule, prayerSettings);
    return sum + countDayQaza(dk, entries, daySched, trackingStartDate, now, activeTimeZone);
  }, 0);

  const monthSummaries = MONTHS_BN.map((name, idx) => ({
    name,
    idx,
    ...getMonthTotals(entries, year, idx),
  }));

  const handlePrevMonth = () => {
    if (monthIndex === 0) {
      onChangeYear(year - 1);
      onChangeMonth(11);
    } else {
      onChangeMonth(monthIndex - 1);
    }
  };

  const handleNextMonth = () => {
    if (monthIndex === 11) {
      onChangeYear(year + 1);
      onChangeMonth(0);
    } else {
      onChangeMonth(monthIndex + 1);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Calm, Aligned Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            {MONTHS_BN[monthIndex]}{' '}
            <span className="font-mono tabular-nums font-semibold text-slate-500">{year}</span>
          </h1>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              aria-label="আগের মাস"
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              aria-label="পরের মাস"
              className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl h-10 flex-1 sm:flex-none">
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 h-full text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>ক্যালেন্ডার</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('list')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 h-full text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>তালিকা</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200/80 rounded-xl hover:bg-teal-100 whitespace-nowrap shrink-0 transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>এক্সেল ও ব্যাকআপ</span>
          </button>
        </div>
      </section>

      {/* Single-Row 12-Month Strip (horizontal scroll on mobile, 12 cols on desktop) */}
      <section aria-label="১২ মাসের তালিকা" className="flex items-center gap-2">
        <div className="hidden sm:inline-flex items-center bg-white border border-slate-200/90 rounded-xl h-10 shrink-0">
          <button
            type="button"
            onClick={() => onChangeYear(year - 1)}
            aria-label="আগের বছর"
            className="px-2 h-full text-slate-500 hover:text-slate-900 rounded-l-xl hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 text-xs font-mono tabular-nums font-semibold text-slate-700">
            {year}
          </span>
          <button
            type="button"
            onClick={() => onChangeYear(year + 1)}
            aria-label="পরের বছর"
            className="px-2 h-full text-slate-500 hover:text-slate-900 rounded-r-xl hover:bg-slate-50 transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-x-auto thin-scroll pb-0.5">
          <div className="flex lg:grid lg:grid-cols-12 gap-1 bg-white border border-slate-200/90 rounded-xl p-1 min-w-max lg:min-w-0">
            {monthSummaries.map((m) => {
              const isSelected = m.idx === monthIndex;
              const hasData = m.activeDays > 0;
              return (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => onChangeMonth(m.idx)}
                  className={`px-3 lg:px-1 py-2 rounded-lg text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'bg-teal-700 text-white font-semibold'
                      : hasData
                      ? 'text-teal-800 hover:bg-teal-50'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {m.name}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Unified Clean Month-End Summary Bar (Single Elevation, Strictly Separate Expenses) */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden grid grid-cols-2 lg:grid-cols-4">
        <div className="p-4 sm:p-5 border-b lg:border-b-0 border-r border-slate-100">
          <p className="text-xs text-slate-500">দৈনন্দিন খরচ</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-amber-700">
            {formatCurrency(totals.expense)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">ট্যুর খরচ ছাড়া</p>
        </div>

        <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-slate-100">
          <p className="text-xs text-slate-500">ট্যুর খরচ</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-sky-700">
            {formatCurrency(totals.tourExpense)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {totals.tourDays > 0 ? `${totals.tourDays} দিন ট্যুর` : 'আলাদা হিসাব'}
          </p>
        </div>

        <div className="p-4 sm:p-5 border-r border-slate-100">
          <p className="text-xs text-slate-500">নামাজ আদায়</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-teal-700">
            {totals.prayersDone}
            <span className="text-xs sm:text-sm font-normal text-slate-400">/{daysInMonth * 5}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {monthQaza > 0 ? (
              <span className="text-rose-600 font-semibold">কাজা বাকি: {monthQaza}</span>
            ) : (
              `পূর্ণ দিন: ${totals.fullPrayerDays}`
            )}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">সক্রিয় দিন</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
            {totals.activeDays}
            <span className="text-xs sm:text-sm font-normal text-slate-400">/{daysInMonth}</span>
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {totals.totalTasks > 0
              ? `কাজ: ${totals.doneTasks}/${totals.totalTasks}`
              : 'নোট ও রিমাইন্ডার'}
          </p>
        </div>
      </section>

      {/* First-time empty helper bar */}
      {totalSavedDays === 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-teal-50/60 border border-teal-200/70 rounded-2xl px-4 sm:px-5 py-3.5">
          <p className="text-xs sm:text-sm text-teal-950">
            যেকোনো তারিখে ক্লিক করে প্রতিদিনের নোট, নামাজ, খরচ ও ট্যুর লিখে রাখুন।
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSample}
              className="px-3 py-2 text-xs font-medium text-teal-800 bg-white border border-teal-200 hover:bg-teal-50 rounded-xl transition-colors whitespace-nowrap"
            >
              নমুনা দেখুন
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(formatDateKey(year, monthIndex, 1))}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>শুরু করুন</span>
            </button>
          </div>
        </div>
      )}

      {/* Calendar View: Clean 7-column Grid on BOTH Mobile & Desktop */}
      {viewMode === 'grid' ? (
        <div className="space-y-2.5">
          <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70">
              {WEEKDAYS_SHORT_BN.map((day, idx) => (
                <div
                  key={day}
                  className={`py-2.5 px-1 text-[11px] sm:text-xs font-semibold text-center ${
                    idx === 5 || idx === 6 ? 'text-teal-800' : 'text-slate-500'
                  }`}
                >
                  {day}
                </div>
              ))}
            </div>

            {/* 7-column date grid */}
            <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
              {leadingBlanks.map((blank) => (
                <div
                  key={`blank-${blank}`}
                  aria-hidden="true"
                  className="bg-slate-50/35 min-h-[60px] sm:min-h-[112px]"
                />
              ))}

              {dayNumbers.map((day) => {
                const dateKey = formatDateKey(year, monthIndex, day);
                const entry = entries[dateKey];
                const isToday = dateKey === todayKey;
                const isWeekend = isWeekendDay(year, monthIndex, day);
                const filled = hasEntryContent(entry);
                const dayExpense = entry ? sumMoneyItems(entry.expenses) : 0;
                const dayTourExpense = entry?.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
                const prayerCount = countPrayers(entry?.prayers);
                const qazaCount = countDayQaza(
                  dateKey,
                  entries,
                  getScheduleForDate(dateKey, prayerSchedule, prayerSettings),
                  trackingStartDate,
                  now,
                  activeTimeZone
                );
                const notePreview = entry?.note.trim() || entry?.tasks[0]?.text || '';
                const isTour = Boolean(entry?.tour.enabled);

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onClick={() => onSelectDate(dateKey)}
                    className={`group flex flex-col justify-between p-1.5 sm:p-2.5 min-h-[60px] sm:min-h-[112px] text-left transition-colors ${
                      isToday
                        ? 'bg-teal-50/80 hover:bg-teal-50'
                        : isWeekend
                        ? 'bg-slate-50/40 hover:bg-slate-50'
                        : 'bg-white hover:bg-slate-50/80'
                    }`}
                  >
                    {/* Top: Day number */}
                    <div className="w-full flex items-center justify-center sm:justify-between gap-1">
                      <span
                        className={`text-sm font-mono tabular-nums leading-none ${
                          isToday
                            ? 'inline-flex items-center justify-center w-7 h-7 rounded-lg bg-teal-700 text-white font-bold'
                            : filled
                            ? 'font-bold text-slate-900'
                            : 'font-medium text-slate-500 group-hover:text-slate-900'
                        }`}
                      >
                        {day}
                      </span>

                      {prayerCount > 0 && (
                        <span className="hidden sm:inline text-[11px] font-mono tabular-nums text-teal-700 font-medium">
                          {prayerCount}/5
                        </span>
                      )}
                    </div>

                    {/* Mobile compact indicators */}
                    <div className="flex sm:hidden items-center justify-center gap-1 mt-1.5 min-h-[8px]">
                      {prayerCount > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-teal-600" aria-label="নামাজ" />
                      )}
                      {dayExpense > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-label="দৈনন্দিন খরচ" />
                      )}
                      {isTour && (
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-500" aria-label="ট্যুর" />
                      )}
                      {!prayerCount && !dayExpense && !isTour && filled && (
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" aria-label="নোট" />
                      )}
                    </div>

                    {/* Desktop clean summary lines */}
                    <div className="hidden sm:flex flex-col gap-0.5 w-full mt-1.5">
                      {isTour && (
                        <p className="text-[11px] font-semibold text-sky-700 truncate flex items-center gap-1">
                          <Compass className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {entry?.tour.destination.trim() || TOUR_STATUS_LABELS[entry.tour.status]}
                          </span>
                        </p>
                      )}
                      {notePreview && (
                        <p className="text-[11px] text-slate-600 truncate leading-snug">
                          {notePreview}
                        </p>
                      )}
                      {(dayExpense > 0 || dayTourExpense > 0 || qazaCount > 0) && (
                        <div className="mt-1 pt-1 border-t border-slate-100 flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                          <span className="truncate">
                            {dayExpense > 0 && (
                              <span className="text-amber-700 font-semibold">
                                {formatNumberCompact(dayExpense)}৳
                              </span>
                            )}
                            {dayExpense > 0 && dayTourExpense > 0 && (
                              <span className="text-slate-300 mx-1">·</span>
                            )}
                            {dayTourExpense > 0 && (
                              <span className="text-sky-700 font-semibold">
                                {formatNumberCompact(dayTourExpense)}৳
                              </span>
                            )}
                          </span>
                          {qazaCount > 0 && (
                            <span className="font-sans text-[10px] font-semibold text-rose-600 shrink-0">
                              {qazaCount} কাজা
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Quiet mobile indicator legend */}
          <div className="flex sm:hidden items-center justify-center gap-4 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-teal-600" /> নামাজ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" /> খরচ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-sky-500" /> ট্যুর
            </span>
          </div>
        </div>
      ) : (
        /* Clean Day-by-Day List View */
        <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-4 text-left">নোট ও কাজ</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">নামাজ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">দৈনন্দিন খরচ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ট্যুর খরচ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dayNumbers.map((day) => {
                  const dateKey = formatDateKey(year, monthIndex, day);
                  const entry = entries[dateKey];
                  const isToday = dateKey === todayKey;
                  const expense = entry ? sumMoneyItems(entry.expenses) : 0;
                  const tourExpense = entry?.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
                  const totalTasks = entry?.tasks.length || 0;
                  const doneTasks = entry?.tasks.filter((t) => t.done).length || 0;
                  const prayerCount = countPrayers(entry?.prayers);
                  const qazaCount = countDayQaza(
                    dateKey,
                    entries,
                    getScheduleForDate(dateKey, prayerSchedule, prayerSettings),
                    trackingStartDate,
                    now,
                    activeTimeZone
                  );

                  return (
                    <tr
                      key={dateKey}
                      onClick={() => onSelectDate(dateKey)}
                      className={`cursor-pointer transition-colors ${
                        isToday ? 'bg-teal-50/50 hover:bg-teal-50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-mono tabular-nums font-semibold mr-2 ${
                            isToday ? 'text-teal-700' : 'text-slate-900'
                          }`}
                        >
                          {String(day).padStart(2, '0')}
                        </span>
                        <span className="text-xs text-slate-500">{getWeekdayName(dateKey)}</span>
                      </td>

                      <td className="py-3 px-4 max-w-md">
                        {entry?.note.trim() ? (
                          <p className="text-slate-800 line-clamp-1">{entry.note}</p>
                        ) : entry?.tour.enabled ? (
                          <p className="text-sky-700 font-medium text-xs">
                            {entry.tour.destination || TOUR_STATUS_LABELS[entry.tour.status]}
                          </p>
                        ) : totalTasks > 0 ? (
                          <p className="text-xs text-slate-500">
                            কাজ: {doneTasks}/{totalTasks}
                          </p>
                        ) : (
                          <span className="text-slate-300 text-xs">—</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap font-mono tabular-nums text-xs">
                        {prayerCount > 0 || qazaCount > 0 ? (
                          <span
                            className={
                              qazaCount > 0 ? 'text-rose-600 font-semibold' : 'text-teal-700 font-semibold'
                            }
                          >
                            {prayerCount}/5
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {expense > 0 ? (
                          <span className="text-amber-700 font-semibold">
                            {formatCurrency(expense)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {tourExpense > 0 ? (
                          <span className="text-sky-700 font-semibold">
                            {formatCurrency(tourExpense)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
