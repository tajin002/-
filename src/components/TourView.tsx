import { useMemo, useState, type FormEvent } from 'react';
import { Compass, Download, Plus, Search, Trash2 } from 'lucide-react';
import type { DailyEntry, EntriesMap, LedgerScope, MoneyItem, TourStatus } from '../types';
import {
  MONTHS_BN,
  TOUR_STATUS_LABELS,
  downloadCsv,
  formatCurrency,
  formatDateKey,
  formatFullDateBn,
  formatShortDateBn,
  getTodayKey,
  getWeekdayName,
  pad2,
  shiftDateKey,
  sumMoneyItems,
} from '../utils/calendar';

interface TourViewProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  onQuickAddTourDay: (
    dateKey: string,
    destination: string,
    status: TourStatus,
    note: string
  ) => void;
  onDeleteTourExpense: (dateKey: string, itemId: string) => void;
  onSelectDate: (dateKey: string) => void;
}

interface TripGroup {
  id: string;
  destination: string;
  days: DailyEntry[];
  startDate: string;
  endDate: string;
  totalExpense: number;
}

interface FlatTourExpense extends MoneyItem {
  dateKey: string;
  destination: string;
}

export function TourView({
  year,
  monthIndex,
  entries,
  onQuickAddTourDay,
  onDeleteTourExpense,
  onSelectDate,
}: TourViewProps) {
  const [scope, setScope] = useState<LedgerScope>('year');
  const [search, setSearch] = useState('');
  const [newDate, setNewDate] = useState(() => {
    const today = getTodayKey();
    const prefix = `${year}-${pad2(monthIndex + 1)}-`;
    return today.startsWith(prefix) ? today : formatDateKey(year, monthIndex, 1);
  });
  const [newDest, setNewDest] = useState('');
  const [newStatus, setNewStatus] = useState<TourStatus>('departure');
  const [newNote, setNewNote] = useState('');

  const tourDays = useMemo(() => {
    const monthPrefix = `${year}-${pad2(monthIndex + 1)}-`;
    const yearPrefix = `${year}-`;
    const q = search.trim().toLowerCase();

    return Object.values(entries)
      .filter((e) => {
        if (!e.tour.enabled) return false;
        if (scope === 'month' && !e.date.startsWith(monthPrefix)) return false;
        if (scope === 'year' && !e.date.startsWith(yearPrefix)) return false;
        if (q) {
          const hitDest = e.tour.destination.toLowerCase().includes(q);
          const hitNote = e.tour.note.toLowerCase().includes(q);
          const hitExp = e.tour.expenses.some((ex) => ex.note.toLowerCase().includes(q));
          if (!hitDest && !hitNote && !hitExp) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [entries, monthIndex, scope, search, year]);

  const trips: TripGroup[] = useMemo(() => {
    const groups: TripGroup[] = [];
    for (const day of tourDays) {
      const dest = day.tour.destination.trim() || 'নামহীন ট্যুর';
      const last = groups[groups.length - 1];
      const isConsecutive =
        last &&
        last.destination.toLowerCase() === dest.toLowerCase() &&
        shiftDateKey(last.endDate, 1) === day.date;

      if (isConsecutive) {
        last.days.push(day);
        last.endDate = day.date;
        last.totalExpense += sumMoneyItems(day.tour.expenses);
      } else {
        groups.push({
          id: `${day.date}-${dest}`,
          destination: dest,
          days: [day],
          startDate: day.date,
          endDate: day.date,
          totalExpense: sumMoneyItems(day.tour.expenses),
        });
      }
    }
    return groups.reverse();
  }, [tourDays]);

  const allExpenses: FlatTourExpense[] = useMemo(() => {
    const list: FlatTourExpense[] = [];
    for (const day of tourDays) {
      const dest = day.tour.destination.trim() || 'ট্যুর';
      for (const exp of day.tour.expenses) {
        list.push({ ...exp, dateKey: day.date, destination: dest });
      }
    }
    return list.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  }, [tourDays]);

  const totalTourSpend = allExpenses.reduce((sum, e) => sum + e.amount, 0);
  const avgPerDay = tourDays.length > 0 ? totalTourSpend / tourDays.length : 0;
  const uniqueDestinations = new Set(
    tourDays.map((d) => (d.tour.destination.trim() || 'নামহীন ট্যুর').toLowerCase())
  ).size;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newDate || !newDest.trim()) return;
    onQuickAddTourDay(newDate, newDest.trim(), newStatus, newNote.trim());
    setNewDest('');
    setNewNote('');
  };

  const handleExportCsv = () => {
    const headers = ['তারিখ', 'বার', 'গন্তব্য', 'খরচের বিবরণ', 'ট্যুর খরচ (BDT)'];
    const csvRows = allExpenses.map((r) => [
      r.dateKey,
      getWeekdayName(r.dateKey),
      r.destination,
      r.note || 'ট্যুর খরচ',
      r.amount,
    ]);
    downloadCsv(`dinlipi-tour-expenses-${scope}-${year}.csv`, headers, csvRows);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Calm Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            ট্যুর ও খরচ
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {scope === 'month'
              ? `${MONTHS_BN[monthIndex]} ${year}`
              : scope === 'year'
              ? `${year} সাল`
              : 'সব সময়'}
            <span aria-hidden="true" className="mx-1.5">·</span>
            দৈনন্দিন খরচ থেকে আলাদা হিসাব
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-xl h-10 flex-1 sm:flex-none">
            {(
              [
                { id: 'month', label: 'এই মাস' },
                { id: 'year', label: 'বছর' },
                { id: 'all', label: 'সব' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`flex-1 sm:flex-none px-3 h-full text-xs sm:text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                  scope === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={allExpenses.length === 0}
            aria-label="CSV ডাউনলোড"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>
        </div>
      </section>

      {/* Unified Summary Strip */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden grid grid-cols-2 lg:grid-cols-4">
        <div className="p-4 sm:p-5 border-b lg:border-b-0 border-r border-slate-100">
          <p className="text-xs text-slate-500">মোট ট্যুর খরচ</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-sky-700">
            {formatCurrency(totalTourSpend)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-slate-100">
          <p className="text-xs text-slate-500">মোট ট্রিপ</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
            {trips.length}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-r border-slate-100">
          <p className="text-xs text-slate-500">গন্তব্য / দিন</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
            {uniqueDestinations} / {tourDays.length}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-slate-500">দৈনিক গড় খরচ</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-800">
            {formatCurrency(avgPerDay)}
          </p>
        </div>
      </section>

      {/* Quick Add Tour Form */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">নতুন ট্যুর দিন যোগ করুন</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            aria-label="ট্যুরের তারিখ"
            className="sm:col-span-2 h-11 rounded-xl border border-slate-200 px-2.5 text-sm font-mono text-slate-900 focus:border-sky-600 focus:outline-none"
          />
          <input
            type="text"
            value={newDest}
            onChange={(e) => setNewDest(e.target.value)}
            placeholder="গন্তব্যের নাম (যেমন: সাজেক)"
            className="sm:col-span-3 h-11 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as TourStatus)}
            aria-label="ট্যুরের অবস্থা"
            className="sm:col-span-2 h-11 rounded-xl border border-slate-200 px-2.5 text-sm text-slate-900 bg-white focus:border-sky-600 focus:outline-none"
          >
            <option value="departure">রওনা দিয়েছি</option>
            <option value="staying">অবস্থান করছি</option>
            <option value="return">ফিরেছি</option>
            <option value="daytrip">একদিনের ট্যুর</option>
          </select>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="ছোট নোট (ঐচ্ছিক)"
            className="sm:col-span-3 h-11 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newDest.trim()}
            className="sm:col-span-2 h-11 inline-flex items-center justify-center gap-1.5 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>যোগ</span>
          </button>
        </form>
      </section>

      {/* Trips Section */}
      <section className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">ভ্রমণের তালিকা ({trips.length})</h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="গন্তব্য খুঁজুন..."
              className="w-full h-9 pl-9 pr-3 text-sm rounded-xl border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
          </div>
        </div>

        {trips.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-2xl px-6 py-10 text-center">
            <Compass className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-600">
              এই সময়ে কোনো ট্যুর নথিভুক্ত করা হয়নি।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {trips.map((trip) => (
              <article
                key={trip.id}
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden"
              >
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 bg-slate-50/50">
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 truncate">
                      <Compass className="w-4 h-4 text-sky-700 shrink-0" />
                      <span className="truncate">{trip.destination}</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {trip.startDate === trip.endDate
                        ? formatFullDateBn(trip.startDate)
                        : `${formatShortDateBn(trip.startDate)} – ${formatFullDateBn(trip.endDate)}`}
                      <span aria-hidden="true" className="mx-1.5">·</span>
                      <span className="font-mono tabular-nums">{trip.days.length} দিন</span>
                    </p>
                  </div>
                  <p className="text-base sm:text-lg font-mono tabular-nums font-bold text-sky-700 shrink-0">
                    {formatCurrency(trip.totalExpense)}
                  </p>
                </div>

                <div className="divide-y divide-slate-100">
                  {trip.days.map((day) => {
                    const dayCost = sumMoneyItems(day.tour.expenses);
                    return (
                      <button
                        key={day.date}
                        type="button"
                        onClick={() => onSelectDate(day.date)}
                        className="w-full px-4 sm:px-5 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-800">
                            {formatShortDateBn(day.date)}
                            <span aria-hidden="true" className="mx-1.5 text-slate-300">·</span>
                            <span className="text-sky-700 font-semibold">
                              {TOUR_STATUS_LABELS[day.tour.status]}
                            </span>
                          </p>
                          {day.tour.note.trim() && (
                            <p className="text-xs text-slate-500 truncate mt-0.5">
                              {day.tour.note}
                            </p>
                          )}
                        </div>
                        <span className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-sky-700 shrink-0">
                          {dayCost > 0 ? formatCurrency(dayCost) : '—'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Itemized Expense Table */}
      {allExpenses.length > 0 && (
        <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              ট্যুর খরচের তালিকা ({allExpenses.length})
            </h2>
            <span className="text-sm font-mono tabular-nums font-bold text-sky-700">
              {formatCurrency(totalTourSpend)}
            </span>
          </div>

          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-4 text-left whitespace-nowrap">গন্তব্য</th>
                  <th className="py-3 px-4 text-left">বিবরণ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">পরিমাণ</th>
                  <th className="py-3 px-3 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allExpenses.map((exp) => (
                  <tr
                    key={`${exp.dateKey}-${exp.id}`}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectDate(exp.dateKey)}
                        className="text-slate-900 font-medium hover:text-sky-700 transition-colors"
                      >
                        {formatShortDateBn(exp.dateKey)}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-sky-700 font-medium whitespace-nowrap">
                      {exp.destination}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{exp.note || 'ট্যুর খরচ'}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-sky-700 whitespace-nowrap">
                      {formatCurrency(exp.amount)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTourExpense(exp.dateKey, exp.id)}
                        aria-label="মুছুন"
                        className="p-2 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
