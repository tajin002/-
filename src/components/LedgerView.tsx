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
  mode: 'deposit' | 'expense';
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
  mode,
  year,
  monthIndex,
  entries,
  onQuickAdd,
  onDeleteItem,
  onSelectDate,
  onChangeMonth,
}: LedgerViewProps) {
  const isDeposit = mode === 'deposit';
  const [scope, setScope] = useState<LedgerScope>('month');
  const [search, setSearch] = useState('');
  const [newDate, setNewDate] = useState(() => {
    const today = getTodayKey();
    const prefix = `${year}-${pad2(monthIndex + 1)}-`;
    return today.startsWith(prefix) ? today : formatDateKey(year, monthIndex, 1);
  });
  const [newAmount, setNewAmount] = useState('');
  const [newNote, setNewNote] = useState('');

  const accentText = isDeposit ? 'text-emerald-700' : 'text-amber-700';
  const accentBg = isDeposit
    ? 'bg-emerald-700 hover:bg-emerald-800'
    : 'bg-amber-600 hover:bg-amber-700';
  const barBg = isDeposit ? 'bg-emerald-600' : 'bg-amber-500';
  const focusBorder = isDeposit ? 'focus:border-emerald-600' : 'focus:border-amber-600';

  const rows: FlatRow[] = useMemo(() => {
    const monthPrefix = `${year}-${pad2(monthIndex + 1)}-`;
    const yearPrefix = `${year}-`;
    const q = search.trim().toLowerCase();
    const collected: FlatRow[] = [];

    for (const [dateKey, entry] of Object.entries(entries)) {
      if (scope === 'month' && !dateKey.startsWith(monthPrefix)) continue;
      if (scope === 'year' && !dateKey.startsWith(yearPrefix)) continue;

      const list = isDeposit ? entry.deposits : entry.expenses;
      for (const item of list) {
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
  }, [entries, isDeposit, monthIndex, scope, search, year]);

  const totalAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const uniqueDays = new Set(rows.map((r) => r.dateKey)).size;
  const averageAmount = rows.length > 0 ? totalAmount / rows.length : 0;

  // Monthly breakdown for the selected year
  const monthlyTotals = useMemo(() => {
    const arr = Array.from({ length: 12 }, () => 0);
    const yearPrefix = `${year}-`;
    for (const [dateKey, entry] of Object.entries(entries)) {
      if (!dateKey.startsWith(yearPrefix)) continue;
      const { monthIndex: mIdx } = parseDateKey(dateKey);
      const list = isDeposit ? entry.deposits : entry.expenses;
      arr[mIdx] += list.reduce((sum, item) => sum + item.amount, 0);
    }
    return arr;
  }, [entries, isDeposit, year]);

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
    const headers = ['তারিখ', 'বার', 'বিবরণ / নোট', isDeposit ? 'জমা (BDT)' : 'খরচ (BDT)'];
    const csvRows = rows.map((r) => [
      r.dateKey,
      getWeekdayName(r.dateKey),
      r.note || (isDeposit ? 'জমা' : 'দৈনন্দিন খরচ'),
      r.amount,
    ]);
    downloadCsv(
      `dinlipi-${isDeposit ? 'deposits' : 'expenses'}-${scope}-${year}.csv`,
      headers,
      csvRows
    );
  };

  return (
    <div className="space-y-6">
      {/* Header row */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 mb-1">
            {scope === 'month'
              ? `${MONTHS_BN[monthIndex]} ${year}`
              : scope === 'year'
              ? `${year} সালের হিসাব`
              : 'সর্বমোট সংরক্ষিত হিসাব'}
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {isDeposit ? 'দৈনন্দিন জমা' : 'দৈনন্দিন খরচ'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scope Segmented Filter */}
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg h-10">
            {(
              [
                { id: 'month', label: 'এই মাস' },
                { id: 'year', label: 'পুরো বছর' },
                { id: 'all', label: 'সব সময়' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`px-3 h-full text-xs sm:text-sm font-medium rounded-md whitespace-nowrap transition-colors ${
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
            className="inline-flex items-center gap-1.5 px-3.5 h-10 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV ডাউনলোড</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5 border-r border-slate-200 lg:border-r-0">
          <p className="text-xs font-medium text-slate-500">
            {isDeposit ? 'মোট জমা' : 'মোট খরচ'}
          </p>
          <p className={`mt-1.5 text-2xl font-mono tabular-nums font-semibold ${accentText}`}>
            {formatCurrency(totalAmount)}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">মোট এন্ট্রি</p>
          <p className="mt-1.5 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {rows.length}
          </p>
        </div>

        <div className="p-4 sm:p-5 border-r border-slate-200 lg:border-r-0">
          <p className="text-xs font-medium text-slate-500">মোট দিন</p>
          <p className="mt-1.5 text-2xl font-mono tabular-nums font-semibold text-slate-900">
            {uniqueDays}
          </p>
        </div>

        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">গড় প্রতি এন্ট্রি</p>
          <p className="mt-1.5 text-2xl font-mono tabular-nums font-semibold text-slate-700">
            {formatCurrency(averageAmount)}
          </p>
        </div>
      </section>

      {/* Quick Add Inline Bar */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">
          {isDeposit ? 'নতুন জমা যোগ করুন' : 'নতুন খরচ যোগ করুন'}
        </h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
            aria-label="তারিখ"
            className={`sm:col-span-3 h-10 rounded-lg border border-slate-200 px-3 text-sm font-mono text-slate-900 focus:outline-none ${focusBorder}`}
          />
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            value={newAmount}
            onChange={(e) => setNewAmount(e.target.value)}
            placeholder="পরিমাণ (৳)"
            className={`sm:col-span-2 h-10 rounded-lg border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none ${focusBorder}`}
          />
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder={
              isDeposit ? 'কোথা থেকে টাকা জমা হয়েছে...' : 'কিসে খরচ করেছেন লিখে রাখুন...'
            }
            className={`sm:col-span-5 h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${focusBorder}`}
          />
          <button
            type="submit"
            disabled={!newAmount || parseFloat(newAmount) <= 0}
            className={`sm:col-span-2 h-10 inline-flex items-center justify-center gap-1.5 px-4 text-sm font-medium text-white rounded-lg disabled:bg-slate-200 disabled:text-slate-400 transition-colors whitespace-nowrap ${accentBg}`}
          >
            <Plus className="w-4 h-4" />
            <span>যোগ করুন</span>
          </button>
        </form>
      </section>

      {/* Yearly 12-Month Breakdown */}
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-slate-900">
            {year} সালের মাসওয়ারি {isDeposit ? 'জমা' : 'খরচ'}
          </h2>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            মোট: {formatCurrency(monthlyTotals.reduce((a, b) => a + b, 0))}
          </span>
        </div>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-2 items-end h-28">
          {monthlyTotals.map((val, idx) => {
            const pct = val > 0 ? Math.max(8, Math.round((val / maxMonthly) * 100)) : 3;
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
                className="flex flex-col items-center justify-end h-full gap-1.5 group"
              >
                <span className="text-[10px] font-mono tabular-nums text-slate-500 h-3.5 leading-none">
                  {val > 0 ? formatNumberCompact(val) : ''}
                </span>
                <div className="w-full max-w-[28px] flex-1 bg-slate-100 rounded-t-md flex items-end overflow-hidden">
                  <div
                    className={`w-full rounded-t-md transition-opacity ${
                      val > 0
                        ? `${barBg} ${active ? 'opacity-100' : 'opacity-65 group-hover:opacity-100'}`
                        : 'bg-slate-200/70'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span
                  className={`text-[11px] whitespace-nowrap ${
                    active ? 'font-semibold text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {MONTHS_SHORT_BN[idx]}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search + Tabular Ledger */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-slate-900">
            বিস্তারিত তালিকা ({rows.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="বিবরণ বা তারিখ দিয়ে খুঁজুন..."
              className="w-full h-9 pl-9 pr-3 text-sm rounded-lg border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
          </div>
        </div>

        {rows.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              {search.trim()
                ? 'খোঁজার সাথে মিলে এমন কোনো হিসাব পাওয়া যায়নি।'
                : `এই সময়ে কোনো ${isDeposit ? 'জমা' : 'খরচ'} এখনো যোগ করা হয়নি।`}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              উপরের ফর্ম ব্যবহার করে অথবা মাসিক পঞ্জিকা থেকে যেকোনো তারিখে ক্লিক করে যোগ করুন।
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 text-left whitespace-nowrap">তারিখ</th>
                  <th className="py-3 px-4 text-left">বিবরণ / নোট</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    {isDeposit ? 'জমার পরিমাণ' : 'খরচের পরিমাণ'}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap w-16">মুছুন</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={`${row.dateKey}-${row.id}`} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectDate(row.dateKey)}
                        className="text-left hover:text-teal-700 transition-colors"
                      >
                        <span className="font-medium text-slate-900 block">
                          {formatFullDateBn(row.dateKey)}
                        </span>
                        <span className="text-xs text-slate-500">
                          {getWeekdayName(row.dateKey)}
                        </span>
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {row.note || (isDeposit ? 'জমা' : 'দৈনন্দিন খরচ')}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${accentText}`}
                    >
                      {formatCurrency(row.amount)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteItem(row.dateKey, row.id)}
                        aria-label="এন্ট্রি মুছুন"
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition-colors"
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
