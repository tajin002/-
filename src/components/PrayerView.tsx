import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  MapPin,
  Sunrise,
} from 'lucide-react';
import type { EntriesMap, PrayerKey, PrayerSchedule, PrayerSettings } from '../types';
import {
  MONTHS_BN,
  PRAYER_LIST,
  WEEKDAYS_SHORT_BN,
  countPrayers,
  formatDateKey,
  formatFullDateBn,
  getDaysInMonth,
  getTodayKey,
  getWeekdayName,
  isWeekendDay,
  parseDateKey,
  shiftDateKey,
} from '../utils/calendar';
import { exportFullExcelWorkbook } from '../utils/excelExport';
import { PRAYER_MADHABS, PRAYER_METHODS } from '../utils/prayerLocations';
import {
  formatTime12h,
  formatTime12hCompact,
  getPrayerStatus,
  getPrayerStatusLabel,
  resolveDayPrayerInfo,
} from '../utils/prayerTimes';
import { LocationPickerPanel } from './LocationPickerPanel';

interface PrayerViewProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  prayerSchedule: PrayerSchedule;
  prayerSettings: PrayerSettings;
  trackingStartDate: string;
  now: Date;
  onChangePrayerSchedule: (next: PrayerSchedule) => void;
  onChangePrayerSettings: (next: PrayerSettings) => void;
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
  prayerSettings,
  trackingStartDate,
  now,
  onChangePrayerSchedule,
  onChangePrayerSettings,
  onChangeYear,
  onChangeMonth,
  onTogglePrayer,
  onMarkAllPrayersForDay,
  onSelectDate,
}: PrayerViewProps) {
  const todayKey = getTodayKey();
  const [showLocationPanel, setShowLocationPanel] = useState(false);
  const [tableView, setTableView] = useState<'tracker' | 'timetable'>('tracker');
  const [focusedDateKey, setFocusedDateKey] = useState<string>(todayKey);

  const daysInMonth = getDaysInMonth(year, monthIndex);
  const dayNumbers = useMemo(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth]
  );

  const activeTimeZone =
    prayerSettings.mode === 'auto' ? prayerSettings.location.timeZone : undefined;

  const methodLabel =
    PRAYER_METHODS.find((m) => m.id === prayerSettings.method)?.labelBn.split(' (')[0] || 'করাচি';
  const madhabLabel =
    PRAYER_MADHABS.find((m) => m.id === prayerSettings.madhab)?.labelBn.split(' (')[0] || 'হানাফি';

  const dayInfos = useMemo(() => {
    const map: Record<string, ReturnType<typeof resolveDayPrayerInfo>> = {};
    for (const day of dayNumbers) {
      const dateKey = formatDateKey(year, monthIndex, day);
      map[dateKey] = resolveDayPrayerInfo(dateKey, prayerSchedule, prayerSettings);
    }
    return map;
  }, [dayNumbers, monthIndex, prayerSchedule, prayerSettings, year]);

  const focusedInfo = useMemo(
    () => resolveDayPrayerInfo(focusedDateKey, prayerSchedule, prayerSettings),
    [focusedDateKey, prayerSchedule, prayerSettings]
  );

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
    const daySchedule = dayInfos[dateKey].schedule;

    for (const item of PRAYER_LIST) {
      const done = Boolean(p?.[item.key]);
      if (done) {
        waqtCounts[item.key] += 1;
      } else {
        const status = getPrayerStatus(dateKey, item.key, false, daySchedule, {
          now,
          trackingStartDate,
          hasEntryOnDate,
          timeZone: activeTimeZone,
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

  const focusedEntry = entries[focusedDateKey];
  const focusedPrayers = focusedEntry?.prayers || {
    fajr: false,
    dhuhr: false,
    asr: false,
    maghrib: false,
    isha: false,
  };
  const focusedCount = countPrayers(focusedPrayers);
  const focusedQaza = PRAYER_LIST.filter(
    (item) =>
      getPrayerStatus(
        focusedDateKey,
        item.key,
        focusedPrayers[item.key],
        focusedInfo.schedule,
        {
          now,
          trackingStartDate,
          hasEntryOnDate: Boolean(focusedEntry),
          timeZone: activeTimeZone,
        }
      ) === 'qaza'
  ).length;

  const handleFocusDate = (nextDateKey: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDateKey)) return;
    setFocusedDateKey(nextDateKey);
    const parsed = parseDateKey(nextDateKey);
    if (parsed.year !== year) onChangeYear(parsed.year);
    if (parsed.monthIndex !== monthIndex) onChangeMonth(parsed.monthIndex);
  };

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

  const isFocusedToday = focusedDateKey === todayKey;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Calm Page Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            নামাজ{' '}
            <span className="text-slate-400 font-normal">·</span>{' '}
            <span className="font-semibold text-slate-700">
              {MONTHS_BN[monthIndex]}{' '}
              <span className="font-mono tabular-nums">{year}</span>
            </span>
          </h1>
          <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-teal-800">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span>
              {prayerSettings.mode === 'auto'
                ? `${prayerSettings.location.nameBn} · ${methodLabel} · ${madhabLabel}`
                : 'ম্যানুয়াল সময়সূচি'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLocationPanel((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium rounded-xl border transition-colors whitespace-nowrap ${
              showLocationPanel
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>লোকেশন</span>
          </button>

          <button
            type="button"
            onClick={() =>
              exportFullExcelWorkbook(
                entries,
                'month',
                year,
                monthIndex,
                prayerSchedule,
                prayerSettings
              )
            }
            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>এক্সেল</span>
          </button>
        </div>
      </section>

      {/* Collapsible Location & Method / Manual Time Panel */}
      {showLocationPanel && (
        <LocationPickerPanel
          prayerSettings={prayerSettings}
          prayerSchedule={prayerSchedule}
          onChangePrayerSettings={onChangePrayerSettings}
          onChangePrayerSchedule={onChangePrayerSchedule}
        />
      )}

      {/* Selected Date Prayer Timetable Card */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        {/* Card Header: Date switcher on one clean row */}
        <div className="px-4 sm:px-5 py-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {formatFullDateBn(focusedDateKey)}
              {isFocusedToday && (
                <span className="text-xs font-semibold text-teal-700 ml-2">আজ</span>
              )}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{getWeekdayName(focusedDateKey)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Sunrise className="w-3.5 h-3.5 text-amber-600" />
                সূর্যোদয়{' '}
                <span className="font-mono tabular-nums font-medium text-slate-700">
                  {formatTime12h(focusedInfo.sunrise)}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-teal-700 font-semibold">
                {focusedCount}/5 আদায়
              </span>
              {focusedQaza > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-rose-600 font-semibold">{focusedQaza} কাজা</span>
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-100 rounded-xl p-1 h-10">
              <button
                type="button"
                onClick={() => handleFocusDate(shiftDateKey(focusedDateKey, -1))}
                aria-label="আগের দিন"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={focusedDateKey}
                onChange={(e) => handleFocusDate(e.target.value)}
                aria-label="তারিখ বেছে নিন"
                className="h-8 px-2 rounded-lg bg-white border border-slate-200/80 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleFocusDate(shiftDateKey(focusedDateKey, 1))}
                aria-label="পরের দিন"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-white hover:text-slate-900 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {!isFocusedToday && (
              <button
                type="button"
                onClick={() => handleFocusDate(todayKey)}
                className="px-3 h-10 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-xl transition-colors whitespace-nowrap"
              >
                আজ
              </button>
            )}

            <button
              type="button"
              onClick={() => onMarkAllPrayersForDay(focusedDateKey, focusedCount < 5)}
              className="px-3 h-10 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap"
            >
              {focusedCount < 5 ? 'সব টিক দিন' : 'সব আনচেক'}
            </button>
          </div>
        </div>

        {/* Mobile: crisp full-width tap rows | Desktop: 5 clean equal columns */}
        <div className="divide-y divide-slate-100 sm:divide-y-0 sm:grid sm:grid-cols-5 sm:divide-x">
          {PRAYER_LIST.map((prayer) => {
            const done = focusedPrayers[prayer.key];
            const win = focusedInfo.schedule[prayer.key];
            const status = getPrayerStatus(
              focusedDateKey,
              prayer.key,
              done,
              focusedInfo.schedule,
              {
                now,
                trackingStartDate,
                hasEntryOnDate: Boolean(focusedEntry),
                timeZone: activeTimeZone,
              }
            );

            return (
              <button
                key={prayer.key}
                type="button"
                onClick={() => onTogglePrayer(focusedDateKey, prayer.key)}
                aria-pressed={done}
                className={`w-full px-4 py-3.5 sm:p-4 text-left transition-colors flex sm:flex-col items-center sm:items-stretch justify-between gap-3 ${
                  status === 'done'
                    ? 'bg-teal-700 text-white'
                    : status === 'qaza'
                    ? 'bg-rose-50/80 text-rose-950 hover:bg-rose-50'
                    : status === 'active'
                    ? 'bg-teal-50/70 text-teal-950 hover:bg-teal-50'
                    : 'bg-white text-slate-900 hover:bg-slate-50'
                }`}
              >
                {/* Left/Top: Name + time */}
                <div className="flex sm:flex-col sm:gap-2 items-center sm:items-start gap-3 min-w-0">
                  <span className="text-sm font-bold min-w-[54px]">{prayer.label}</span>
                  <span
                    className={`text-xs font-mono tabular-nums whitespace-nowrap ${
                      status === 'done' ? 'text-teal-100' : 'text-slate-600'
                    }`}
                  >
                    {formatTime12h(win.start)}
                    <span
                      className={`hidden sm:block text-[11px] mt-0.5 ${
                        status === 'done' ? 'text-teal-200' : 'text-slate-400'
                      }`}
                    >
                      শেষ {formatTime12h(win.end)}
                    </span>
                    <span
                      className={`sm:hidden ${
                        status === 'done' ? 'text-teal-200' : 'text-slate-400'
                      }`}
                    >
                      {' '}– {formatTime12h(win.end)}
                    </span>
                  </span>
                </div>

                {/* Right/Bottom: Status & Checkmark */}
                <div className="flex items-center justify-between gap-2 shrink-0">
                  <span
                    className={`text-xs font-semibold ${
                      status === 'done'
                        ? 'text-teal-100'
                        : status === 'qaza'
                        ? 'text-rose-600'
                        : status === 'active'
                        ? 'text-teal-700'
                        : 'text-slate-400'
                    }`}
                  >
                    {getPrayerStatusLabel(status)}
                  </span>
                  <span
                    className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                      status === 'done'
                        ? 'bg-white/20 border-white/40 text-white'
                        : status === 'qaza'
                        ? 'bg-white border-rose-300 text-rose-600'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {status === 'done' ? (
                      <Check className="w-4 h-4" strokeWidth={2.75} />
                    ) : status === 'qaza' ? (
                      <span className="text-xs font-bold leading-none">!</span>
                    ) : null}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Single Unified Monthly Summary + Per-Waqt Progress */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-slate-100">
          <div className="p-4 sm:p-5 border-b sm:border-b-0 border-r border-slate-100">
            <p className="text-xs text-slate-500">মোট আদায়</p>
            <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-teal-700">
              {totalCompleted}
            </p>
          </div>
          <div className="p-4 sm:p-5 border-b sm:border-b-0 sm:border-r border-slate-100">
            <p className="text-xs text-slate-500">মোট কাজা</p>
            <p
              className={`mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold ${
                totalQaza > 0 ? 'text-rose-600' : 'text-slate-900'
              }`}
            >
              {totalQaza}
            </p>
          </div>
          <div className="p-4 sm:p-5 border-r border-slate-100">
            <p className="text-xs text-slate-500">পূর্ণ দিন (৫/৫)</p>
            <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
              {fullDays}
            </p>
          </div>
          <div className="p-4 sm:p-5">
            <p className="text-xs text-slate-500">আদায়ের হার</p>
            <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-700">
              {completionPct}%
            </p>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3.5 grid grid-cols-5 gap-3 bg-slate-50/40">
          {PRAYER_LIST.map((prayer) => {
            const count = waqtCounts[prayer.key];
            const qaza = waqtQazaCounts[prayer.key];
            const pct = daysInMonth > 0 ? Math.round((count / daysInMonth) * 100) : 0;
            return (
              <div key={prayer.key} className="space-y-1.5 min-w-0">
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="font-semibold text-slate-700 truncate">{prayer.label}</span>
                  <span className="hidden sm:inline font-mono tabular-nums text-slate-400">
                    {count}/{daysInMonth}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-slate-200/70 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-teal-600 rounded-full transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="text-[10px] font-mono tabular-nums text-slate-400 truncate">
                  {qaza > 0 ? (
                    <span className="font-sans font-semibold text-rose-600">কাজা {qaza}</span>
                  ) : (
                    <span>{count} দিন</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Compact Month Switcher Bar (easy jump Jan -> Feb 10) */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handlePrevMonth}
          aria-label="আগের মাস"
          className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shrink-0 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1 overflow-x-auto thin-scroll pb-0.5">
          <div className="flex lg:grid lg:grid-cols-12 gap-1 bg-white border border-slate-200/90 rounded-xl p-1 min-w-max lg:min-w-0">
            {MONTHS_BN.map((mName, idx) => (
              <button
                key={mName}
                type="button"
                onClick={() => onChangeMonth(idx)}
                className={`px-3 lg:px-1 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                  idx === monthIndex
                    ? 'bg-teal-700 text-white font-semibold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {mName}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="পরের মাস"
          className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shrink-0 transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Full Month Day-by-Day Table */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            {MONTHS_BN[monthIndex]} {year} —{' '}
            {tableView === 'tracker' ? 'নামাজ তালিকা' : 'তারিখভিত্তিক সময়সূচি'}
          </h2>

          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl h-9 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTableView('tracker')}
              className={`inline-flex items-center gap-1.5 px-3 h-full text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                tableView === 'tracker'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>টিক চিহ্ন</span>
            </button>
            <button
              type="button"
              onClick={() => setTableView('timetable')}
              className={`inline-flex items-center gap-1.5 px-3 h-full text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                tableView === 'timetable'
                  ? 'bg-white text-teal-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>সময়সূচি</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto thin-scroll">
          {tableView === 'tracker' ? (
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  {PRAYER_LIST.map((p) => (
                    <th key={p.key} className="py-3 px-2 text-center whitespace-nowrap">
                      {p.label}
                    </th>
                  ))}
                  <th className="py-3 px-4 text-right whitespace-nowrap">মোট</th>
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
                  const isFocused = dateKey === focusedDateKey;
                  const isWeekend = isWeekendDay(year, monthIndex, day);
                  const dInfo = dayInfos[dateKey];

                  return (
                    <tr
                      key={dateKey}
                      className={
                        isFocused
                          ? 'bg-teal-50/80'
                          : isToday
                          ? 'bg-teal-50/35'
                          : isWeekend
                          ? 'bg-slate-50/40'
                          : 'hover:bg-slate-50/70'
                      }
                    >
                      <td className="py-2 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setFocusedDateKey(dateKey)}
                          className="text-left group"
                        >
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-mono tabular-nums font-semibold ${
                                isFocused || isToday
                                  ? 'text-teal-700'
                                  : 'text-slate-900 group-hover:text-teal-700'
                              }`}
                            >
                              {String(day).padStart(2, '0')}
                            </span>
                            <span className="text-xs text-slate-400">
                              {WEEKDAYS_SHORT_BN[new Date(year, monthIndex, day).getDay()]}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono tabular-nums text-slate-400">
                            {formatTime12hCompact(dInfo.schedule.fajr.start)} ·{' '}
                            {formatTime12hCompact(dInfo.schedule.maghrib.start)}
                          </p>
                        </button>
                      </td>

                      {PRAYER_LIST.map((item) => {
                        const done = p[item.key];
                        const status = getPrayerStatus(
                          dateKey,
                          item.key,
                          done,
                          dInfo.schedule,
                          {
                            now,
                            trackingStartDate,
                            hasEntryOnDate,
                            timeZone: activeTimeZone,
                          }
                        );
                        if (status === 'qaza') dayQaza += 1;

                        return (
                          <td key={item.key} className="py-1.5 px-1 text-center">
                            <button
                              type="button"
                              onClick={() => onTogglePrayer(dateKey, item.key)}
                              aria-label={`${formatFullDateBn(dateKey)} - ${item.label} (${getPrayerStatusLabel(status)})`}
                              aria-pressed={done}
                              className={`min-w-[46px] h-10 px-1.5 mx-auto rounded-xl border inline-flex items-center justify-center text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                status === 'done'
                                  ? 'bg-teal-700 border-teal-700 text-white hover:bg-teal-800'
                                  : status === 'qaza'
                                  ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100'
                                  : status === 'active'
                                  ? 'bg-teal-50 border-teal-400 text-teal-800'
                                  : 'bg-white border-slate-200 text-slate-300 hover:border-teal-400'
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
                        <button
                          type="button"
                          onClick={() => onSelectDate(dateKey)}
                          className="hover:underline"
                          title="এই দিনের বিস্তারিত নোট খুলুন"
                        >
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
                            <span className="ml-1.5 font-sans font-semibold text-rose-600">
                              ({dayQaza})
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">ফজর</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">সূর্যোদয়</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">যোহর</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">আসর</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">মাগরিব</th>
                  <th className="py-3 px-3 text-center whitespace-nowrap">এশা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {dayNumbers.map((day) => {
                  const dateKey = formatDateKey(year, monthIndex, day);
                  const dInfo = dayInfos[dateKey];
                  const isToday = dateKey === todayKey;
                  const isFocused = dateKey === focusedDateKey;
                  return (
                    <tr
                      key={dateKey}
                      onClick={() => setFocusedDateKey(dateKey)}
                      className={`cursor-pointer transition-colors ${
                        isFocused
                          ? 'bg-teal-50/85'
                          : isToday
                          ? 'bg-teal-50/40 hover:bg-teal-50/70'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap font-sans">
                        <span
                          className={`font-mono tabular-nums font-semibold mr-2 ${
                            isFocused || isToday ? 'text-teal-700' : 'text-slate-900'
                          }`}
                        >
                          {String(day).padStart(2, '0')}
                        </span>
                        <span className="text-xs text-slate-400">
                          {WEEKDAYS_SHORT_BN[new Date(year, monthIndex, day).getDay()]}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700 whitespace-nowrap">
                        {formatTime12h(dInfo.schedule.fajr.start)}
                      </td>
                      <td className="py-2.5 px-3 text-center text-amber-700 whitespace-nowrap">
                        {formatTime12h(dInfo.sunrise)}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700 whitespace-nowrap">
                        {formatTime12h(dInfo.schedule.dhuhr.start)}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700 whitespace-nowrap">
                        {formatTime12h(dInfo.schedule.asr.start)}
                      </td>
                      <td className="py-2.5 px-3 text-center text-teal-700 font-semibold whitespace-nowrap">
                        {formatTime12h(dInfo.schedule.maghrib.start)}
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700 whitespace-nowrap">
                        {formatTime12h(dInfo.schedule.isha.start)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}
