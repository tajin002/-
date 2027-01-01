import { useMemo, useState, type FormEvent } from 'react';
import { Download, Plus, Search, Trash2 } from 'lucide-react';
import type { EntriesMap, LedgerScope, MoneyItem } from '../types';
import {
  MONTHS_BN,
  MONTHS_SHORT_BN,
  downloadCsv,
  formatCurrency,
  formatDateKey,
  formatFullDateBn,
  formatNumberCompact,
  getTodayKey,
  getWeekdayName,
  pad2,
  parseDateKey,
} from '../utils/calendar';

interface LedgerViewProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  onQuickAdd: (dateKey: string, amount: number, note: string) => void;
  onDeleteItem: (dateKey: string, itemId: string) => void;
  onSelectDate: (dateKey: string) => void;
  onChangeMonth: (monthIndex: number) => void;
}

interface FlatRow extends MoneyItem {
  dateKey: string;
}

export function LedgerView({
  year,
  monthIndex,
  entries,
  onQuickAdd,
  onDeleteItem,
  onSelectDate,
  onChangeMonth,
}: LedgerViewProps) {
  const [scope, setScope] = useState<LedgerScope>('month');
  const [search, setSearch] = useState('');
  const [newDate, setNewDate] = useState(() => {
    const today = getTodayKey();
    const prefix = `${year}-${pad2(monthIndex + 1)}-`;
    return today.startsWith(prefix) ? today : formatDateKey(year, monthIndex, 1);
  });
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');

  const rows: FlatRow[] = useMemo(() => {
    const monthPrefix = `${year}-${pad2(monthIndex + 1)}-`;
    const yearPrefix = `${year}-`;
    const q = search.trim().toLowerCase();
    const collected: FlatRow[] = [];

    for (const [dateKey, entry] of Object.entries(entries)) {
      if (scope === 'month' && !dateKey.startsWith(monthPrefix)) continue;
      if (scope === 'year' && !dateKey.startsWith(yearPrefix)) continue;

      for (const item of entry.expenses) {
        if (q) {
          const dateBn = formatFullDateBn(dateKey).toLowerCase();
          const matchNote = item.note.toLowerCase().includes(q);
          const matchDate = dateKey.includes(q) || dateBn.includes(q);
          if (!matchNote && !matchDate) continue;
        }
        collected.push({ ...item, dateKey });
      }
    }

    collected.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    return collected;
  }, [entries, monthIndex, scope, search, year]);

  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const uniqueDays = new Set(rows.map((r) => r.dateKey)).size;
  const averagePerDay = uniqueDays > 0 ? totalAmount / uniqueDays : 0;

  // Strictly separate tour expense reference (never summed with daily expense)
  const monthTourTotal = useMemo(() => {
    const monthPrefix = `${year}-${pad2(monthIndex + 1)}-`;
    let sum = 0;
    for (const [dateKey, entry] of Object.entries(entries)) {
      if (!dateKey.startsWith(monthPrefix) || !entry.tour.enabled) continue;
      sum += entry.tour.expenses.reduce((s, i) => s + i.amount, 0);
    }
    return sum;
  }, [entries, monthIndex, year]);

  const monthlyTotals = useMemo(() => {
    const arr = Array.from({ length: 12 }, () => 0);
    const yearPrefix = `${year}-`;
    for (const [dateKey, entry] of Object.entries(entries)) {
      if (!dateKey.startsWith(yearPrefix)) continue;
      const { monthIndex: mIdx } = parseDateKey(dateKey);
      arr[mIdx] += entry.expenses.reduce((sum, item) => sum + item.amount, 0);
    }
    return arr;
  }, [entries, year]);

  const maxMonthly = Math.max(...monthlyTotals, 1);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(newAmount);
    if (!newDate || !Number.isFinite(amount) || amount <= 0) return;
    onQuickAdd(newDate, amount, newNote.trim());
    setNewAmount('');
    setNewNote('');
  };

  const handleExportCsv = () => {
    const headers = ['তারিখ', 'বার', 'বিবরণ / নোট', 'দৈনন্দিন খরচ (BDT)'];
    const csvRows = rows.map((r) => [
      r.dateKey,
      getWeekdayName(r.dateKey),
      r.note || 'দৈনন্দিন খরচ',
      r.amount,
    ]);
    downloadCsv(`dinlipi-daily-expenses-${scope}-${year}.csv`, headers, csvRows);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Calm Header */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            দৈনন্দিন খরচ
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {scope === 'month'
              ? `${MONTHS_BN[monthIndex]} ${year}`
              : scope === 'year'
              ? `${year} সাল`
              : 'সব সময়'}
            <span aria-hidden="true" className="mx-1.5">·</span>
            ট্যুরের খরচ থেকে আলাদা হিসাব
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
            disabled={rows.length === 0}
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
          <p className="text-xs text-slate-500">মোট দৈনন্দিন খরচ</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-amber-700">
            {formatCurrency(totalAmount)}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-slate-100">
          <p className="text-xs text-slate-500">খরচের সংখ্যা</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-900">
            {rows.length}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-r border-slate-100">
          <p className="text-xs text-slate-500">দৈনিক গড়</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-slate-800">
            {formatCurrency(averagePerDay)}
          </p>
        </div>
        <div className="p-4 sm:p-5 bg-sky-50/40">
          <p className="text-xs text-sky-800">{MONTHS_BN[monthIndex]} ট্যুর খরচ (আলাদা)</p>
          <p className="mt-1 text-xl sm:text-2xl font-mono tabular-nums font-bold text-sky-700">
            {formatCurrency(monthTourTotal)}
          </p>
        </div>
      </section>

      {/* Quick Add Inline Bar */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">নতুন খরচ যোগ করুন</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            aria-label="তারিখ"
            className="sm:col-span-3 h-11 rounded-xl border border-slate-200 px-3 text-sm font-mono text-slate-900 focus:border-amber-600 focus:outline-none"
          />
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="পরিমাণ (৳)"
            className="sm:col-span-2 h-11 rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
          />
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="কিসে খরচ করেছেন লিখুন..."
            className="sm:col-span-5 h-11 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newAmount || parseFloat(newAmount) <= 0}
            className="sm:col-span-2 h-11 inline-flex items-center justify-center gap-1.5 px-4 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-400 rounded-xl transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>যোগ</span>
          </button>
        </form>
      </section>

      {/* Compact Yearly Chart */}
      <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            {year} সালের মাসওয়ারি খরচ
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {formatCurrency(monthlyTotals.reduce((a, b) => a + b, 0))}
          </span>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-24">
          {monthlyTotals.map((val, idx) => {
            const pct = val > 0 ? Math.max(10, Math.round((val / maxMonthly) * 100)) : 4;
            const active = idx === monthIndex && scope === 'month';
            return (
              <button
                key={MONTHS_SHORT_BN[idx]}
                type="button"
                onClick={() => {
                  onChangeMonth(idx);
                  setScope('month');
                }}
                title={`${MONTHS_BN[idx]}: ${formatCurrency(val)}`}
                className="flex flex-col items-center justify-end h-full gap-1 group"
              >
                <span className="text-[10px] font-mono tabular-nums text-slate-400 h-3 leading-none">
                  {val > 0 ? formatNumberCompact(val) : ''}
                </span>
                <div className="w-full max-w-[26px] flex-1 bg-slate-100 rounded-t-md flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-t-md transition-opacity ${
                      val > 0
                        ? `bg-amber-500 ${active ? 'opacity-100' : 'opacity-55 group-hover:opacity-100'}`
                        : 'bg-slate-200/60'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] whitespace-nowrap ${
                    active ? 'font-bold text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {MONTHS_SHORT_BN[idx]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Clean Expense List Table */}
      <section className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <h2 className="text-sm font-semibold text-slate-900">
            খরচের তালিকা ({rows.length})
          </h2>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="খুঁজুন..."
              className="w-full h-9 pl-9 pr-3 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-600">
              {search.trim()
                ? 'কোনো খরচ পাওয়া যায়নি।'
                : 'এই সময়ে কোনো দৈনন্দিন খরচ যোগ করা হয়নি।'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-100 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-4 text-left">বিবরণ</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">পরিমাণ</th>
                  <th className="py-3 px-3 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={`${row.dateKey}-${row.id}`}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectDate(row.dateKey)}
                        className="text-left hover:text-teal-700 transition-colors"
                      >
                        <span className="font-medium text-slate-900 block">
                          {formatFullDateBn(row.dateKey)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {getWeekdayName(row.dateKey)}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {row.note || 'দৈনন্দিন খরচ'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap text-amber-700">
                      {formatCurrency(row.amount)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(row.dateKey, row.id)}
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
        )}
      </section>
    </div>
  );
}
