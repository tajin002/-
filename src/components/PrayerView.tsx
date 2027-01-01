import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  RotateCcw,
} from 'lucide-react';
import type { EntriesMap, PrayerKey, PrayerSchedule } from '../types';
import {
  MONTHS_BN,
  PRAYER_LIST,
  countPrayers,
  formatDateKey,
  formatFullDateBn,
  getDaysInMonth,
  getTodayKey,
  getWeekdayName,
  isWeekendDay,
} from '../utils/calendar';
import { exportFullExcelWorkbook } from '../utils/excelExport';
import {
  DEFAULT_PRAYER_SCHEDULE,
  formatTime12h,
  getPrayerStatus,
  getPrayerStatusLabel,
} from '../utils/prayerTimes';

interface PrayerViewProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  prayerSchedule: PrayerSchedule;
  trackingStartDate: string;
  now: Date;
  onChangePrayerSchedule: (next: PrayerSchedule) => void;
  onChangeYear: (year: number) => void;
  onChangeMonth: (monthIndex: number) => void;
  onTogglePrayer: (dateKey: string, prayer: PrayerKey) => void;
  onMarkAllPrayersForDay: (dateKey: string, done: boolean) => void;
  onSelectDate: (dateKey: string) => void;
}

export function PrayerView({
  year,
  monthIndex,
  entries,
  prayerSchedule,
  trackingStartDate,
  now,
  onChangePrayerSchedule,
  onChangeYear,
  onChangeMonth,
  onTogglePrayer,
  onMarkAllPrayersForDay,
  onSelectDate,
}: PrayerViewProps) {
  const [showTimesEditor, setShowTimesEditor] = useState(false);
  const todayKey = getTodayKey();
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const dayNumbers = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const waqtCounts: Record<PrayerKey, number> = {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  };
  const waqtQazaCounts: Record<PrayerKey, number> = {
    fajr: 0,
    dhuhr: 0,
    asr: 0,
    maghrib: 0,
    isha: 0,
  };

  let totalCompleted = 0;
  let totalQaza = 0;
  let fullDays = 0;

  for (const day of dayNumbers) {
    const dateKey = formatDateKey(year, monthIndex, day);
    const entry = entries[dateKey];
    const p = entry?.prayers;
    const hasEntryOnDate = Boolean(entry);
    const cnt = countPrayers(p);
    if (cnt === 5) fullDays += 1;
    totalCompleted += cnt;

    for (const item of PRAYER_LIST) {
      const done = Boolean(p?.[item.key]);
      if (done) {
        waqtCounts[item.key] += 1;
      } else {
        const status = getPrayerStatus(dateKey, item.key, false, prayerSchedule, {
          now,
          trackingStartDate,
          hasEntryOnDate,
        });
        if (status === 'qaza') {
          waqtQazaCounts[item.key] += 1;
          totalQaza += 1;
        }
      }
    }
  }

  const totalElapsed = totalCompleted + totalQaza;
  const completionPct =
    totalElapsed > 0 ? Math.round((totalCompleted / totalElapsed) * 100) : 0;

  const todayEntry = entries[todayKey];
  const todayPrayers = todayEntry?.prayers || {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };
  const todayCount = countPrayers(todayPrayers);
  const todayQaza = PRAYER_LIST.filter(
    (item) =>
      getPrayerStatus(todayKey, item.key, todayPrayers[item.key], prayerSchedule, {
        now,
        trackingStartDate,
        hasEntryOnDate: Boolean(todayEntry),
      }) === 'qaza'
  ).length;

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

  const handleUpdateTime = (key: PrayerKey, field: 'start' | 'end', value: string) => {
    if (!value) return;
    onChangePrayerSchedule({
      ...prayerSchedule,
      [key]: { ...prayerSchedule[key], [field]: value },
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-1">
            পাঁচ ওয়াক্ত নামাজ · ওয়াক্ত শেষ হলে টিক না থাকলে অটোমেটিক কাজা হবে
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              নামাজ · {MONTHS_BN[monthIndex]}{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-700">{year}</span>
            </h1>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="আগের মাস"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="পরের মাস"
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowTimesEditor((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
              showTimesEditor
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>ওয়াক্তের সময়</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportFullExcelWorkbook(entries, 'month', year, monthIndex, prayerSchedule)
            }
            className="inline-flex items-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>সম্পূর্ণ এক্সেল ডাউনলোড</span>
          </button>
        </div>
      </section>

      {/* Customizable Waqt Schedule Panel */}
      {showTimesEditor && (
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] animate-modal-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">ওয়াক্তের সময়সূচি সেট করুন</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                আপনার এলাকার মসজিদ বা ক্যালেন্ডার অনুযায়ী শেষ সময় বদলে নিন। শেষ সময় পেরিয়ে গেলে টিক না দেওয়া নামাজ অটোমেটিক <strong className="text-rose-700">কাজা</strong> হয়ে যাবে।
              </p>
            </div>
            <button
              type="button"
              onClick={() => onChangePrayerSchedule(DEFAULT_PRAYER_SCHEDULE)}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ডিফল্ট সময়</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PRAYER_LIST.map((prayer) => {
              const win = prayerSchedule[prayer.key];
              return (
                <div
                  key={prayer.key}
                  className="border border-slate-200 rounded-lg p-3 bg-slate-50/50 space-y-2"
                >
                  <p className="text-xs font-bold text-slate-900">{prayer.label}</p>
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span>শুরু</span>
                      <input
                        type="time"
                        value={win.start}
                        onChange={(e) => handleUpdateTime(prayer.key, 'start', e.target.value)}
                        className="h-8 px-2 rounded border border-slate-200 bg-white font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span>শেষ</span>
                      <input
                        type="time"
                        value={win.end}
                        onChange={(e) => handleUpdateTime(prayer.key, 'end', e.target.value)}
                        className="h-8 px-2 rounded border border-slate-200 bg-white font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Today Quick Check Card */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              আজকের নামাজ ({formatFullDateBn(todayKey)})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {getWeekdayName(todayKey)} · আদায়{' '}
              <span className="font-mono tabular-nums font-semibold text-teal-700">
                {todayCount}/5
              </span>
              {todayQaza > 0 && (
                <>
                  <span aria-hidden="true" className="mx-1.5">·</span>
                  <span className="font-semibold text-rose-700">
                    কাজা <span className="font-mono tabular-nums">{todayQaza}</span> ওয়াক্ত
                  </span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onMarkAllPrayersForDay(todayKey, todayCount < 5)}
            className="self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
          >
            {todayCount < 5 ? 'আজকের ৫ ওয়াক্ত টিক দিন' : 'আজকের সব আনচেক করুন'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {PRAYER_LIST.map((prayer) => {
            const done = todayPrayers[prayer.key];
            const status = getPrayerStatus(todayKey, prayer.key, done, prayerSchedule, {
              now,
              trackingStartDate,
              hasEntryOnDate: Boolean(todayEntry),
            });
            const win = prayerSchedule[prayer.key];

            return (
              <button
                key={prayer.key}
                type="button"
                onClick={() => onTogglePrayer(todayKey, prayer.key)}
                aria-pressed={done}
                className={`p-3 rounded-xl border text-left transition-colors flex flex-col justify-between gap-2 ${
                  status === 'done'
                    ? 'bg-teal-700 text-white border-teal-700'
                    : status === 'qaza'
                    ? 'bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100/70'
                    : status === 'active'
                    ? 'bg-teal-50/70 text-teal-950 border-teal-500 hover:bg-teal-50'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-sm font-bold">{prayer.label}</span>
                  <span
                    className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 ${
                      status === 'done'
                        ? 'bg-white/20 border-white/40 text-white'
                        : status === 'qaza'
                        ? 'bg-white border-rose-300 text-rose-700'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {status === 'done' ? (
                      <Check className="w-4 h-4" strokeWidth={2.75} />
                    ) : status === 'qaza' ? (
                      <span className="text-[11px] font-bold leading-none">!</span>
                    ) : null}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] gap-1">
                  <span
                    className={`font-medium ${
                      status === 'done'
                        ? 'text-teal-100'
                        : status === 'qaza'
                        ? 'text-rose-700 font-semibold'
                        : status === 'active'
                        ? 'text-teal-800 font-semibold'
                        : 'text-slate-500'
                    }`}
                  >
                    {getPrayerStatusLabel(status)}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      status === 'done' ? 'text-teal-100/90' : 'text-slate-400'
                    }`}
                  >
                    {formatTime12h(win.end)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">মোট আদায়</p>
          <p className="mt-2 text-2xl font-mono tabular-nums font-semibold text-teal-700">
            {totalCompleted}
          </p>
          <p className="mt-1 text-xs text-slate-500">{MONTHS_BN[monthIndex]} মাসে আদায়কৃত ওয়াক্ত</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">মোট কাজা নামাজ</p>
          <p
            className={`mt-2 text-2xl font-mono tabular-nums font-semibold ${
              totalQaza > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {totalQaza}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {totalQaza > 0 ? 'আদায় করে নিলে টিক চিহ্ন দিন' : 'এই মাসে কোনো কাজা নেই'}
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">পূর্ণ দিন (৫/৫)</p>
          <p className="mt-2 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {fullDays} দিন
          </p>
          <p className="mt-1 text-xs text-slate-500">পাঁচ ওয়াক্তই আদায় হয়েছে</p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <p className="text-xs font-medium text-slate-500">আদায়ের হার</p>
          <p className="mt-2 text-2xl font-mono tabular-nums font-semibold text-slate-700">
            {completionPct}%
          </p>
          <p className="mt-1 text-xs text-slate-500">অতিবাহিত {totalElapsed} ওয়াক্তের মধ্যে</p>
        </div>
      </section>

      {/* Per-Waqt Summary Row */}
      <section className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {PRAYER_LIST.map((prayer) => {
          const count = waqtCounts[prayer.key];
          const qaza = waqtQazaCounts[prayer.key];
          const pct = daysInMonth > 0 ? Math.round((count / daysInMonth) * 100) : 0;
          return (
            <div
              key={prayer.key}
              className="bg-white border border-slate-200/90 rounded-2xl p-3.5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900">{prayer.label}</span>
                <span className="font-mono tabular-nums text-slate-500">
                  {count}/{daysInMonth}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>শেষ: {formatTime12h(prayerSchedule[prayer.key].end)}</span>
                {qaza > 0 && (
                  <span className="font-semibold text-rose-700">কাজা {qaza}</span>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Full Month Day-by-Day Prayer Check Table */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900">
            {MONTHS_BN[monthIndex]} {year} — প্রতিদিনের নামাজের তালিকা
          </h2>
          <div className="flex items-center gap-3 text-[11px] text-slate-500">
            <span>✓ আদায়</span>
            <span aria-hidden="true">·</span>
            <span className="text-rose-700 font-medium">কাজা = সময় পেরিয়েছে</span>
            <span aria-hidden="true">·</span>
            <span className="text-teal-700 font-medium">চলমান = বর্তমান ওয়াক্ত</span>
          </div>
        </div>

        <div className="overflow-x-auto thin-scroll">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                {PRAYER_LIST.map((p) => (
                  <th key={p.key} className="py-3 px-2 sm:px-3 text-center whitespace-nowrap">
                    {p.label}
                  </th>
                ))}
                <th className="py-3 px-4 text-right whitespace-nowrap">হিসাব</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dayNumbers.map((day) => {
                const dateKey = formatDateKey(year, monthIndex, day);
                const entry = entries[dateKey];
                const p = entry?.prayers || {
                  fajr: false,
                  dhuhr: false,
                  asr: false,
                  maghrib: false,
                  isha: false,
                };
                const hasEntryOnDate = Boolean(entry);
                const cnt = countPrayers(p);
                let dayQaza = 0;
                const isToday = dateKey === todayKey;
                const isWeekend = isWeekendDay(year, monthIndex, day);

                return (
                  <tr
                    key={dateKey}
                    className={
                      isToday
                        ? 'bg-teal-50/55'
                        : isWeekend
                        ? 'bg-slate-50/50 hover:bg-slate-50'
                        : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="py-2 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectDate(dateKey)}
                        className="text-left group"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono tabular-nums font-semibold ${
                              isToday
                                ? 'text-teal-700'
                                : 'text-slate-900 group-hover:text-teal-700'
                            }`}
                          >
                            {String(day).padStart(2, '0')}
                          </span>
                          <span className="text-xs text-slate-500">
                            {getWeekdayName(dateKey)}
                          </span>
                          {isToday && (
                            <span className="text-[11px] font-semibold text-teal-700">· আজ</span>
                          )}
                        </div>
                      </button>
                    </td>

                    {PRAYER_LIST.map((item) => {
                      const done = p[item.key];
                      const status = getPrayerStatus(dateKey, item.key, done, prayerSchedule, {
                        now,
                        trackingStartDate,
                        hasEntryOnDate,
                      });
                      if (status === 'qaza') dayQaza += 1;

                      return (
                        <td key={item.key} className="py-1.5 px-1 sm:px-2 text-center">
                          <button
                            type="button"
                            onClick={() => onTogglePrayer(dateKey, item.key)}
                            aria-label={`${formatFullDateBn(dateKey)} - ${item.label} (${getPrayerStatusLabel(status)})`}
                            aria-pressed={done}
                            className={`min-w-[54px] h-10 px-2 mx-auto rounded-lg border inline-flex items-center justify-center text-[11px] font-semibold transition-colors whitespace-nowrap ${
                              status === 'done'
                                ? 'bg-teal-700 border-teal-700 text-white hover:bg-teal-800'
                                : status === 'qaza'
                                ? 'bg-rose-50 border-rose-300 text-rose-800 hover:bg-rose-100'
                                : status === 'active'
                                ? 'bg-teal-50/70 border-teal-500 text-teal-800 hover:bg-teal-100/70'
                                : 'bg-white border-slate-200 text-slate-300 hover:border-teal-500 hover:text-slate-500'
                            }`}
                          >
                            {status === 'done' ? (
                              <Check className="w-4 h-4" strokeWidth={2.75} />
                            ) : status === 'qaza' ? (
                              'কাজা'
                            ) : status === 'active' ? (
                              'চলমান'
                            ) : (
                              '—'
                            )}
                          </button>
                        </td>
                      );
                    })}

                    <td className="py-2 px-4 text-right whitespace-nowrap font-mono tabular-nums text-xs">
                      <span
                        className={
                          cnt === 5
                            ? 'font-semibold text-teal-700'
                            : cnt > 0
                            ? 'text-slate-800 font-semibold'
                            : 'text-slate-300'
                        }
                      >
                        {cnt}/5
                      </span>
                      {dayQaza > 0 && (
                        <span className="ml-2 font-sans font-semibold text-rose-700">
                          ({dayQaza} কাজা)
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
