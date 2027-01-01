import * as XLSX from 'xlsx';
import type { DailyEntry, EntriesMap, LedgerScope, PrayerSchedule } from '../types';
import {
  MONTHS_BN,
  TOUR_STATUS_LABELS,
  countPrayers,
  formatDateKey,
  formatFullDateBn,
  getDaysInMonth,
  getWeekdayName,
  pad2,
  sumMoneyItems,
} from './calendar';
import {
  getPrayerStatus,
  getPrayerStatusLabel,
  loadPrayerSchedule,
  loadTrackingStartDate,
} from './prayerTimes';

function formatMoneyItemsSummary(items: { amount: number; note: string }[]): string {
  if (!items.length) return '';
  return items
    .map((item) => `${item.note.trim() || 'বিবরণ নেই'}: ${item.amount}৳`)
    .join(' | ');
}

function formatTasksSummary(tasks: { text: string; done: boolean }[]): string {
  if (!tasks.length) return '';
  return tasks
    .map((t) => `[${t.done ? '✓' : ' '}] ${t.text}`)
    .join(' | ');
}

function getScopedEntries(
  entries: EntriesMap,
  scope: LedgerScope,
  year: number,
  monthIndex: number
): DailyEntry[] {
  const monthPrefix = `${year}-${pad2(monthIndex + 1)}-`;
  const yearPrefix = `${year}-`;

  if (scope === 'month') {
    // Include EVERY day of the selected month so the Excel sheet reads like a complete monthly diary
    const totalDays = getDaysInMonth(year, monthIndex);
    const list: DailyEntry[] = [];
    for (let day = 1; day <= totalDays; day++) {
      const key = formatDateKey(year, monthIndex, day);
      if (entries[key]) {
        list.push(entries[key]);
      } else {
        list.push({
          date: key,
          note: '',
          tasks: [],
          prayers: { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false },
          deposits: [],
          expenses: [],
          tour: { enabled: false, destination: '', status: 'departure', note: '', expenses: [] },
          updatedAt: '',
        });
      }
    }
    return list;
  }

  return Object.values(entries)
    .filter((entry) => (scope === 'year' ? entry.date.startsWith(yearPrefix) : true))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function autoFitColumns(rows: (string | number)[][]): { wch: number }[] {
  const colCount = rows.reduce((max, r) => Math.max(max, r.length), 0);
  const widths: { wch: number }[] = [];
  for (let c = 0; c < colCount; c++) {
    let maxLen = 10;
    for (const row of rows) {
      const val = String(row[c] ?? '');
      // Bengali characters visually take slightly more room
      const len = val.length;
      if (len > maxLen) maxLen = len;
    }
    widths.push({ wch: Math.min(54, Math.max(11, Math.round(maxLen * 1.15) + 2)) });
  }
  return widths;
}

export function exportFullExcelWorkbook(
  entries: EntriesMap,
  scope: LedgerScope,
  year: number,
  monthIndex: number,
  scheduleOverride?: PrayerSchedule
) {
  const list = getScopedEntries(entries, scope, year, monthIndex);
  const schedule = scheduleOverride || loadPrayerSchedule();
  const trackingStartDate = loadTrackingStartDate(entries);
  const now = new Date();
  const wb = XLSX.utils.book_new();

  // Sheet 1: Complete Daily Details (every single column in one master sheet!)
  const masterHeaders = [
    'তারিখ (ISO)',
    'তারিখ',
    'বার',
    'সারাদিনের নোট ও ঘটনা',
    'কাজ ও রিমাইন্ডার',
    'কাজ সম্পন্ন',
    'ফজর',
    'যোহর',
    'আসর',
    'মাগরিব',
    'এশা',
    'মোট আদায়',
    'মোট কাজা',
    'জমার বিবরণ',
    'মোট জমা (৳)',
    'দৈনন্দিন খরচের বিবরণ',
    'মোট দৈনন্দিন খরচ (৳)',
    'ট্যুর?',
    'গন্তব্যের নাম',
    'ট্যুরের অবস্থা',
    'ট্যুরের নোট',
    'ট্যুর খরচের বিবরণ',
    'মোট ট্যুর খরচ (৳)',
    'সর্বমোট খরচ (৳)',
    'নিট ব্যালেন্স (৳)',
  ];

  let sumDeposit = 0;
  let sumDailyExp = 0;
  let sumTourExp = 0;
  let sumPrayers = 0;
  let sumQaza = 0;
  let sumTasksDone = 0;
  let sumTasksTotal = 0;

  const masterBody = list.map((entry) => {
    const dep = sumMoneyItems(entry.deposits);
    const exp = sumMoneyItems(entry.expenses);
    const tourExp = entry.tour.enabled ? sumMoneyItems(entry.tour.expenses) : 0;
    const totalExp = exp + tourExp;
    const net = dep - totalExp;
    const pCount = countPrayers(entry.prayers);
    const tDone = entry.tasks.filter((t) => t.done).length;
    const tTotal = entry.tasks.length;

    sumDeposit += dep;
    sumDailyExp += exp;
    sumTourExp += tourExp;
    sumPrayers += pCount;
    sumTasksDone += tDone;
    sumTasksTotal += tTotal;

    const p = entry.prayers || { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };
    const hasEntryOnDate = Boolean(entries[entry.date]);
    const statuses = {
      fajr: getPrayerStatus(entry.date, 'fajr', p.fajr, schedule, { now, trackingStartDate, hasEntryOnDate }),
      dhuhr: getPrayerStatus(entry.date, 'dhuhr', p.dhuhr, schedule, { now, trackingStartDate, hasEntryOnDate }),
      asr: getPrayerStatus(entry.date, 'asr', p.asr, schedule, { now, trackingStartDate, hasEntryOnDate }),
      maghrib: getPrayerStatus(entry.date, 'maghrib', p.maghrib, schedule, { now, trackingStartDate, hasEntryOnDate }),
      isha: getPrayerStatus(entry.date, 'isha', p.isha, schedule, { now, trackingStartDate, hasEntryOnDate }),
    };
    const dayQaza = Object.values(statuses).filter((st) => st === 'qaza').length;
    sumQaza += dayQaza;

    return [
      entry.date,
      formatFullDateBn(entry.date),
      getWeekdayName(entry.date),
      entry.note || '',
      formatTasksSummary(entry.tasks),
      tTotal > 0 ? `${tDone}/${tTotal}` : '',
      getPrayerStatusLabel(statuses.fajr),
      getPrayerStatusLabel(statuses.dhuhr),
      getPrayerStatusLabel(statuses.asr),
      getPrayerStatusLabel(statuses.maghrib),
      getPrayerStatusLabel(statuses.isha),
      `${pCount}/5`,
      dayQaza,
      formatMoneyItemsSummary(entry.deposits),
      dep,
      formatMoneyItemsSummary(entry.expenses),
      exp,
      entry.tour.enabled ? 'হ্যাঁ' : 'না',
      entry.tour.enabled ? entry.tour.destination : '',
      entry.tour.enabled ? TOUR_STATUS_LABELS[entry.tour.status] : '',
      entry.tour.enabled ? entry.tour.note : '',
      entry.tour.enabled ? formatMoneyItemsSummary(entry.tour.expenses) : '',
      tourExp,
      totalExp,
      net,
    ];
  });

  const masterSummary: (string | number)[] = [
    '',
    'সর্বমোট',
    `${list.length} দিন`,
    '',
    '',
    sumTasksTotal > 0 ? `${sumTasksDone}/${sumTasksTotal}` : '',
    '',
    '',
    '',
    '',
    '',
    `${sumPrayers}/${list.length * 5}`,
    sumQaza,
    '',
    sumDeposit,
    '',
    sumDailyExp,
    '',
    '',
    '',
    '',
    '',
    sumTourExp,
    sumDailyExp + sumTourExp,
    sumDeposit - sumDailyExp - sumTourExp,
  ];

  const masterRows = [masterHeaders, ...masterBody, masterSummary];
  const wsMaster = XLSX.utils.aoa_to_sheet(masterRows);
  wsMaster['!cols'] = autoFitColumns(masterRows);
  XLSX.utils.book_append_sheet(wb, wsMaster, 'সম্পূর্ণ দৈনিক বিবরণ');

  // Sheet 2: Prayer Tracker Sheet
  const prayerHeaders = [
    'তারিখ (ISO)',
    'তারিখ',
    'বার',
    'ফজর',
    'যোহর',
    'আসর',
    'মাগরিব',
    'এশা',
    'মোট আদায়',
    'মোট কাজা',
    'আদায়ের হার (%)',
  ];
  let fajrTotal = 0;
  let dhuhrTotal = 0;
  let asrTotal = 0;
  let maghribTotal = 0;
  let ishaTotal = 0;

  const prayerBody = list.map((entry) => {
    const p = entry.prayers || { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false };
    const hasEntryOnDate = Boolean(entries[entry.date]);
    if (p.fajr) fajrTotal++;
    if (p.dhuhr) dhuhrTotal++;
    if (p.asr) asrTotal++;
    if (p.maghrib) maghribTotal++;
    if (p.isha) ishaTotal++;

    const stFajr = getPrayerStatus(entry.date, 'fajr', p.fajr, schedule, { now, trackingStartDate, hasEntryOnDate });
    const stDhuhr = getPrayerStatus(entry.date, 'dhuhr', p.dhuhr, schedule, { now, trackingStartDate, hasEntryOnDate });
    const stAsr = getPrayerStatus(entry.date, 'asr', p.asr, schedule, { now, trackingStartDate, hasEntryOnDate });
    const stMaghrib = getPrayerStatus(entry.date, 'maghrib', p.maghrib, schedule, { now, trackingStartDate, hasEntryOnDate });
    const stIsha = getPrayerStatus(entry.date, 'isha', p.isha, schedule, { now, trackingStartDate, hasEntryOnDate });
    const dayQaza = [stFajr, stDhuhr, stAsr, stMaghrib, stIsha].filter((s) => s === 'qaza').length;
    const cnt = countPrayers(p);
    return [
      entry.date,
      formatFullDateBn(entry.date),
      getWeekdayName(entry.date),
      getPrayerStatusLabel(stFajr),
      getPrayerStatusLabel(stDhuhr),
      getPrayerStatusLabel(stAsr),
      getPrayerStatusLabel(stMaghrib),
      getPrayerStatusLabel(stIsha),
      cnt,
      dayQaza,
      Math.round((cnt / 5) * 100),
    ];
  });
  const totalPossible = list.length * 5;
  const prayerSummary: (string | number)[] = [
    '',
    'মোট আদায়',
    `${list.length} দিন`,
    fajrTotal,
    dhuhrTotal,
    asrTotal,
    maghribTotal,
    ishaTotal,
    sumPrayers,
    sumQaza,
    totalPossible > 0 ? Math.round((sumPrayers / totalPossible) * 100) : 0,
  ];
  const prayerRows = [prayerHeaders, ...prayerBody, prayerSummary];
  const wsPrayers = XLSX.utils.aoa_to_sheet(prayerRows);
  wsPrayers['!cols'] = autoFitColumns(prayerRows);
  XLSX.utils.book_append_sheet(wb, wsPrayers, 'নামাজের হিসাব');

  // Sheet 3: Deposits Itemized
  const depositHeaders = ['তারিখ (ISO)', 'তারিখ', 'বার', 'জমার বিবরণ / উৎস', 'পরিমাণ (৳)'];
  const depositBody: (string | number)[][] = [];
  for (const entry of list) {
    for (const item of entry.deposits) {
      depositBody.push([
        entry.date,
        formatFullDateBn(entry.date),
        getWeekdayName(entry.date),
        item.note || 'জমা',
        item.amount,
      ]);
    }
  }
  const depositRows = [depositHeaders, ...depositBody, ['', 'মোট জমা', '', '', sumDeposit]];
  const wsDeposits = XLSX.utils.aoa_to_sheet(depositRows);
  wsDeposits['!cols'] = autoFitColumns(depositRows);
  XLSX.utils.book_append_sheet(wb, wsDeposits, 'দৈনন্দিন জমা');

  // Sheet 4: Daily Expenses Itemized
  const expenseHeaders = ['তারিখ (ISO)', 'তারিখ', 'বার', 'খরচের বিবরণ / নোট', 'পরিমাণ (৳)'];
  const expenseBody: (string | number)[][] = [];
  for (const entry of list) {
    for (const item of entry.expenses) {
      expenseBody.push([
        entry.date,
        formatFullDateBn(entry.date),
        getWeekdayName(entry.date),
        item.note || 'দৈনন্দিন খরচ',
        item.amount,
      ]);
    }
  }
  const expenseRows = [expenseHeaders, ...expenseBody, ['', 'মোট দৈনন্দিন খরচ', '', '', sumDailyExp]];
  const wsExpenses = XLSX.utils.aoa_to_sheet(expenseRows);
  wsExpenses['!cols'] = autoFitColumns(expenseRows);
  XLSX.utils.book_append_sheet(wb, wsExpenses, 'দৈনন্দিন খরচ');

  // Sheet 5: Tours & Tour Expenses Itemized
  const tourHeaders = [
    'তারিখ (ISO)',
    'তারিখ',
    'বার',
    'গন্তব্য',
    'অবস্থা',
    'ট্যুরের নোট',
    'খরচের বিবরণ',
    'ট্যুর খরচ (৳)',
  ];
  const tourBody: (string | number)[][] = [];
  for (const entry of list) {
    if (!entry.tour.enabled) continue;
    const dest = entry.tour.destination || 'নামহীন ট্যুর';
    const statusLabel = TOUR_STATUS_LABELS[entry.tour.status];
    if (entry.tour.expenses.length === 0) {
      tourBody.push([
        entry.date,
        formatFullDateBn(entry.date),
        getWeekdayName(entry.date),
        dest,
        statusLabel,
        entry.tour.note || '',
        '',
        0,
      ]);
    } else {
      for (const exp of entry.tour.expenses) {
        tourBody.push([
          entry.date,
          formatFullDateBn(entry.date),
          getWeekdayName(entry.date),
          dest,
          statusLabel,
          entry.tour.note || '',
          exp.note || 'ট্যুর খরচ',
          exp.amount,
        ]);
      }
    }
  }
  const tourRows = [tourHeaders, ...tourBody, ['', 'মোট ট্যুর খরচ', '', '', '', '', '', sumTourExp]];
  const wsTours = XLSX.utils.aoa_to_sheet(tourRows);
  wsTours['!cols'] = autoFitColumns(tourRows);
  XLSX.utils.book_append_sheet(wb, wsTours, 'ট্যুর ও খরচ');

  const label =
    scope === 'month'
      ? `${year}-${pad2(monthIndex + 1)}-${MONTHS_BN[monthIndex]}`
      : scope === 'year'
      ? `${year}`
      : 'all-time';
  XLSX.writeFile(wb, `dinlipi-full-report-${label}.xlsx`);
}
