import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  FileSpreadsheet,
  List,
  Plus,
} from 'lucide-react';
import type { CalendarViewMode, EntriesMap, PrayerSchedule } from '../types';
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
import { exportFullExcelWorkbook } from '../utils/excelExport';
import { countDayQaza } from '../utils/prayerTimes';

interface MonthlyCalendarViewProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  prayerSchedule: PrayerSchedule;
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

  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const leadingBlanks = Array.from({ length: firstWeekday }, (_, i) => i);

  return (
    <div className="space-y-6">
      {/* Month & Year Control Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">
            <span>মাসিক দিনপঞ্জি</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{daysInMonth} দিন</span>
            {totals.activeDays > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{totals.activeDays} দিনের তথ্য সংরক্ষিত</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              {MONTHS_BN[monthIndex]}{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-700">{year}</span>
            </h1>

            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="আগের মাস"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="পরের মাস"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Controls: Year Stepper + View Mode + Backup */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Year selector */}
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg h-10">
            <button
              type="button"
              onClick={() => onChangeYear(year - 1)}
              aria-label="আগের বছর"
              className="px-2.5 h-full text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-l-lg transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-sm font-mono tabular-nums font-semibold text-slate-900 border-x border-slate-100 h-full inline-flex items-center">
              {year}
            </span>
            <button
              type="button"
              onClick={() => onChangeYear(year + 1)}
              aria-label="পরের বছর"
              className="px-2.5 h-full text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-r-lg transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Calendar Grid / List Segmented Toggle */}
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg h-10">
            <button
              type="button"
              onClick={() => onChangeViewMode('grid')}
              className={`inline-flex items-center gap-1.5 px-3 h-full text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition-colors ${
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
              className={`inline-flex items-center gap-1.5 px-3 h-full text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>তালিকা</span>
            </button>
          </div>

          {/* Excel Full Report Export */}
          <button
            type="button"
            onClick={() =>
              exportFullExcelWorkbook(entries, 'month', year, monthIndex, prayerSchedule)
            }
            className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 whitespace-nowrap transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>এক্সেল</span>
          </button>

          {/* Backup & Restore */}
          <button
            type="button"
            onClick={onOpenBackup}
            className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:border-slate-300 whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>ব্যাকআপ</span>
          </button>
        </div>
      </section>

      {/* 12-Month Chronological Strip (January -> December) */}
      <section aria-label="১২ মাসের তালিকা" className="bg-white border border-slate-200 rounded-xl p-2">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12 gap-1">
          {monthSummaries.map((m) => {
            const isSelected = m.idx === monthIndex;
            const hasData = m.activeDays > 0;
            return (
              <button
                key={m.name}
                type="button"
                onClick={() => onChangeMonth(m.idx)}
                className={`group flex flex-col items-center justify-center py-2.5 px-2 rounded-lg text-center transition-colors ${
                  isSelected
                    ? 'bg-teal-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="text-sm font-semibold whitespace-nowrap">{m.name}</span>
                <span
                  className={`text-[11px] font-mono tabular-nums mt-0.5 whitespace-nowrap ${
                    isSelected
                      ? 'text-teal-100'
                      : hasData
                      ? 'text-teal-700 font-medium'
                      : 'text-slate-400'
                  }`}
                >
                  {hasData ? `${m.activeDays} দিন` : String(m.idx + 1).padStart(2, '0')}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4-Column Monthly Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5 border-r border-slate-200 lg:border-r-0">
          <p className="text-xs font-medium text-slate-500">মাসিক জমা</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-mono tabular-nums font-semibold text-emerald-700">
            {formatCurrency(totals.deposit)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{MONTHS_BN[monthIndex]} মাসে মোট জমা</p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">দৈনন্দিন খরচ</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-mono tabular-nums font-semibold text-amber-700">
            {formatCurrency(totals.expense)}
          </p>
          <p className="mt-1 text-xs text-slate-500">প্রতিদিনের সাধারণ খরচ</p>
        </div>

        <div className="p-4 sm:p-5 border-r border-slate-200 lg:border-r-0">
          <p className="text-xs font-medium text-slate-500">ট্যুর খরচ</p>
          <p className="mt-1.5 text-xl sm:text-2xl font-mono tabular-nums font-semibold text-sky-700">
            {formatCurrency(totals.tourExpense)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totals.tourDays > 0 ? `${totals.tourDays} দিন ট্যুরে ছিলেন` : 'এই মাসে কোনো ট্যুর নেই'}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">নিট ব্যালেন্স</p>
          <p
            className={`mt-1.5 text-xl sm:text-2xl font-mono tabular-nums font-semibold ${
              totals.net >= 0 ? 'text-slate-900' : 'text-rose-700'
            }`}
          >
            {formatCurrency(totals.net)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totals.net >= 0 ? 'জমা থেকে সব খরচ বাদে অবশিষ্ট' : 'জমার চেয়ে খরচ বেশি'}
          </p>
        </div>
      </section>

      {/* First-time empty helper bar */}
      {totalSavedDays === 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-5 py-4">
          <div className="text-sm text-slate-700">
            <span className="font-semibold text-slate-900">যেকোনো তারিখে ক্লিক করে শুরু করুন</span>{' '}
            — প্রতিদিনের কাজ, নোট, জমা, খরচ ও ট্যুরের হিসাব এখানে সহজেই লিখে রাখতে পারবেন।
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLoadSample}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap"
            >
              নমুনা ডেটা দেখুন
            </button>
            <button
              type="button"
              onClick={() => onSelectDate(formatDateKey(year, monthIndex, 1))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>১ তারিখের নোট লিখুন</span>
            </button>
          </div>
        </div>
      )}

      {/* Calendar Grid View */}
      {viewMode === 'grid' ? (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Weekday Header Row */}
          <div className="hidden sm:grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {WEEKDAYS_SHORT_BN.map((day, idx) => (
              <div
                key={day}
                className={`py-2.5 px-3 text-xs font-semibold text-center ${
                  idx === 5 || idx === 6 ? 'text-teal-800' : 'text-slate-600'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-7 divide-x divide-y divide-slate-200">
            {/* Leading blank cells on sm+ screens */}
            {leadingBlanks.map((blank) => (
              <div
                key={`blank-${blank}`}
                aria-hidden="true"
                className="hidden sm:block bg-slate-50/50 min-h-[126px]"
              />
            ))}

            {dayNumbers.map((day) => {
              const dateKey = formatDateKey(year, monthIndex, day);
              const entry = entries[dateKey];
              const isToday = dateKey === todayKey;
              const isWeekend = isWeekendDay(year, monthIndex, day);
              const filled = hasEntryContent(entry);
              const dayDeposit = entry ? sumMoneyItems(entry.deposits) : 0;
              const dayExpense = entry ? sumMoneyItems(entry.expenses) : 0;
              const dayTourExpense = entry?.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
              const totalTasks = entry?.tasks.length || 0;
              const doneTasks = entry?.tasks.filter((t) => t.done).length || 0;
              const prayerCount = countPrayers(entry?.prayers);
              const qazaCount = countDayQaza(
                dateKey,
                entries,
                prayerSchedule,
                trackingStartDate,
                now
              );
              const notePreview = entry?.note.trim() || entry?.tasks[0]?.text || '';
              const isTour = Boolean(entry?.tour.enabled);

              return (
                <button
                  key={dateKey}
                  type="button"
                  onClick={() => onSelectDate(dateKey)}
                  className={`group relative flex flex-col justify-between text-left p-2.5 sm:p-3 min-h-[112px] sm:min-h-[132px] transition-colors ${
                    isToday
                      ? 'bg-teal-50/60 hover:bg-teal-50'
                      : isWeekend
                      ? 'bg-slate-50/60 hover:bg-slate-100/70'
                      : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="w-full">
                    {/* Date header line */}
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-sm font-mono tabular-nums font-semibold leading-none ${
                            isToday
                              ? 'inline-flex items-center justify-center w-6 h-6 rounded-md bg-teal-700 text-white'
                              : filled
                              ? 'text-slate-900'
                              : 'text-slate-500 group-hover:text-slate-900'
                          }`}
                        >
                          {day}
                        </span>
                        <span className="sm:hidden text-[11px] text-slate-400">
                          {getWeekdayName(dateKey).slice(0, 3)}
                        </span>
                      </div>

                      {totalTasks > 0 && (
                        <span className="text-[11px] font-mono tabular-nums text-slate-500">
                          {doneTasks}/{totalTasks}
                        </span>
                      )}
                    </div>

                    {/* Tour destination unboxed indicator */}
                    {isTour && (
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-sky-800 truncate mb-1">
                        <Compass className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {entry?.tour.destination.trim() || TOUR_STATUS_LABELS[entry.tour.status]}
                        </span>
                      </div>
                    )}

                    {/* Short note / task preview */}
                    {notePreview ? (
                      <p className="text-xs text-slate-600 line-clamp-2 leading-snug">
                        {notePreview}
                      </p>
                    ) : (
                      <p className="text-[11px] text-slate-300 opacity-0 group-hover:opacity-100 transition-opacity mt-2">
                        + নোট লিখুন
                      </p>
                    )}
                  </div>

                  {/* Compact bottom numeric summary */}
                  {(dayDeposit > 0 ||
                    dayExpense > 0 ||
                    dayTourExpense > 0 ||
                    prayerCount > 0 ||
                    qazaCount > 0) && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex flex-col gap-0.5 text-[11px] font-mono tabular-nums w-full">
                      {(prayerCount > 0 || qazaCount > 0) && (
                        <div className="flex items-center justify-between">
                          <span className="font-sans text-teal-700">নামাজ</span>
                          <span className="flex items-center gap-1">
                            <span className="text-teal-700">{prayerCount}/5</span>
                            {qazaCount > 0 && (
                              <span className="font-sans text-rose-700 font-semibold">
                                ({qazaCount} কাজা)
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                      {dayDeposit > 0 && (
                        <div className="flex items-center justify-between text-emerald-700">
                          <span className="font-sans">জমা</span>
                          <span>+{formatNumberCompact(dayDeposit)}</span>
                        </div>
                      )}
                      {dayExpense > 0 && (
                        <div className="flex items-center justify-between text-amber-700">
                          <span className="font-sans">খরচ</span>
                          <span>-{formatNumberCompact(dayExpense)}</span>
                        </div>
                      )}
                      {dayTourExpense > 0 && (
                        <div className="flex items-center justify-between text-sky-700">
                          <span className="font-sans">ট্যুর</span>
                          <span>-{formatNumberCompact(dayTourExpense)}</span>
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* Day-by-Day Chronological List View */
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-4 text-left">কাজ ও সারাদিনের নোট</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">নামাজ</th>
                  <th className="py-3 px-4 text-left whitespace-nowrap">ট্যুর তথ্য</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">জমা</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">খরচ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">ট্যুর খরচ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dayNumbers.map((day) => {
                  const dateKey = formatDateKey(year, monthIndex, day);
                  const entry = entries[dateKey];
                  const isToday = dateKey === todayKey;
                  const weekday = getWeekdayName(dateKey);
                  const deposit = entry ? sumMoneyItems(entry.deposits) : 0;
                  const expense = entry ? sumMoneyItems(entry.expenses) : 0;
                  const tourExpense = entry?.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
                  const totalTasks = entry?.tasks.length || 0;
                  const doneTasks = entry?.tasks.filter((t) => t.done).length || 0;
                  const prayerCount = countPrayers(entry?.prayers);
                  const qazaCount = countDayQaza(
                    dateKey,
                    entries,
                    prayerSchedule,
                    trackingStartDate,
                    now
                  );

                  return (
                    <tr
                      key={dateKey}
                      onClick={() => onSelectDate(dateKey)}
                      className={`cursor-pointer transition-colors ${
                        isToday ? 'bg-teal-50/50 hover:bg-teal-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap align-top">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              isToday ? 'text-teal-700' : 'text-slate-900'
                            }`}
                          >
                            {String(day).padStart(2, '0')}
                          </span>
                          <span className="text-slate-500 text-xs">{weekday}</span>
                          {isToday && (
                            <span className="text-[11px] font-semibold text-teal-700">· আজ</span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-top max-w-md">
                        {entry?.note.trim() || totalTasks > 0 ? (
                          <div className="space-y-0.5">
                            {entry?.note.trim() && (
                              <p className="text-slate-800 line-clamp-1">{entry.note}</p>
                            )}
                            {totalTasks > 0 && (
                              <p className="text-xs text-slate-500">
                                কাজ সম্পন্ন: <span className="font-mono tabular-nums">{doneTasks}/{totalTasks}</span>
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300 text-xs">কোনো নোট নেই</span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center align-top whitespace-nowrap font-mono tabular-nums text-xs">
                        {prayerCount > 0 || qazaCount > 0 ? (
                          <div className="flex flex-col items-center">
                            <span
                              className={
                                prayerCount === 5
                                  ? 'font-semibold text-teal-700'
                                  : 'text-slate-700 font-medium'
                              }
                            >
                              {prayerCount}/5
                            </span>
                            {qazaCount > 0 && (
                              <span className="font-sans text-[11px] font-semibold text-rose-700">
                                {qazaCount} কাজা
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 align-top whitespace-nowrap">
                        {entry?.tour.enabled ? (
                          <div className="text-xs">
                            <span className="font-semibold text-sky-800">
                              {entry.tour.destination || 'ট্যুর'}
                            </span>
                            <span className="text-slate-400 mx-1">·</span>
                            <span className="text-slate-600">
                              {TOUR_STATUS_LABELS[entry.tour.status]}
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums align-top whitespace-nowrap">
                        {deposit > 0 ? (
                          <span className="text-emerald-700 font-medium">
                            {formatCurrency(deposit)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums align-top whitespace-nowrap">
                        {expense > 0 ? (
                          <span className="text-amber-700 font-medium">
                            {formatCurrency(expense)}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums align-top whitespace-nowrap">
                        {tourExpense > 0 ? (
                          <span className="text-sky-700 font-medium">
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
