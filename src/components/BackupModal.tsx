import { useRef, useState, type ChangeEvent } from 'react';
import { Download, FileSpreadsheet, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { EntriesMap, PrayerSchedule, PrayerSettings } from '../types';
import { MONTHS_BN } from '../utils/calendar';
import { exportFullExcelWorkbook } from '../utils/excelExport';
import { exportBackupJson, parseBackupJson } from '../utils/storage';

interface BackupModalProps {
  year: number;
  monthIndex: number;
  entries: EntriesMap;
  prayerSchedule: PrayerSchedule;
  prayerSettings: PrayerSettings;
  onImportEntries: (imported: EntriesMap) => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export function BackupModal({
  year,
  monthIndex,
  entries,
  prayerSchedule,
  prayerSettings,
  onImportEntries,
  onLoadSample,
  onClearAll,
  onClose,
}: BackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const count = Object.keys(entries).length;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      if (!parsed) {
        setFeedback({ type: 'err', text: 'সঠিক ব্যাকআপ JSON ফাইল নির্বাচন করুন।' });
        return;
      }
      onImportEntries(parsed);
      setFeedback({
        type: 'ok',
        text: `${Object.keys(parsed).length} দিনের তথ্য সফলভাবে রিস্টোর হয়েছে।`,
      });
    } catch {
      setFeedback({ type: 'err', text: 'ফাইলটি পড়া যায়নি। আবার চেষ্টা করুন।' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl animate-modal-in overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">ব্যাকআপ ও ডেটা</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              বর্তমানে <span className="font-mono tabular-nums font-medium">{count}</span> দিনের তথ্য ব্রাউজারে সেভ আছে
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {feedback && (
            <div
              className={`px-3.5 py-2.5 rounded-lg text-xs font-medium ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-rose-50 text-rose-800 border border-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {/* Full Multi-Sheet Excel Export */}
          <div className="bg-teal-50/60 border border-teal-200 rounded-lg p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-900">
              <FileSpreadsheet className="w-4 h-4 text-teal-700 shrink-0" />
              <span>সম্পূর্ণ এক্সেল শিট (.xlsx) — সব ডিটেইলসসহ</span>
            </div>
            <p className="text-[11px] text-teal-800/80 leading-relaxed">
              প্রতিদিনের নোট, কাজ, ৫ ওয়াক্ত নামাজ, দৈনন্দিন খরচ এবং আলাদা ট্যুর খরচের বিস্তারিত ৪টি শিটে সাজানো থাকবে।
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  exportFullExcelWorkbook(
                    entries,
                    'month',
                    year,
                    monthIndex,
                    prayerSchedule,
                    prayerSettings
                  );
                  setFeedback({ type: 'ok', text: `${MONTHS_BN[monthIndex]} মাসের এক্সেল ফাইল ডাউনলোড হয়েছে।` });
                }}
                className="py-2 px-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap"
              >
                এই মাস
              </button>
              <button
                type="button"
                onClick={() => {
                  exportFullExcelWorkbook(
                    entries,
                    'year',
                    year,
                    monthIndex,
                    prayerSchedule,
                    prayerSettings
                  );
                  setFeedback({ type: 'ok', text: `${year} সালের এক্সেল ফাইল ডাউনলোড হয়েছে।` });
                }}
                className="py-2 px-2 text-xs font-semibold text-teal-900 bg-white border border-teal-300 hover:bg-teal-50 rounded-md transition-colors whitespace-nowrap"
              >
                {year} সাল
              </button>
              <button
                type="button"
                onClick={() => {
                  exportFullExcelWorkbook(
                    entries,
                    'all',
                    year,
                    monthIndex,
                    prayerSchedule,
                    prayerSettings
                  );
                  setFeedback({ type: 'ok', text: 'সব সময়ের সম্পূর্ণ এক্সেল ফাইল ডাউনলোড হয়েছে।' });
                }}
                className="py-2 px-2 text-xs font-semibold text-teal-900 bg-white border border-teal-300 hover:bg-teal-50 rounded-md transition-colors whitespace-nowrap"
              >
                সব সময়
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              exportBackupJson(entries);
              setFeedback({ type: 'ok', text: 'ব্যাকআপ ফাইল ডাউনলোড হয়েছে।' });
            }}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <span>ব্যাকআপ ডাউনলোড (JSON)</span>
            <Download className="w-4 h-4 text-slate-600" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
          >
            <span>ব্যাকআপ রিস্টোর করুন</span>
            <Upload className="w-4 h-4 text-slate-600" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => {
              onLoadSample();
              setFeedback({ type: 'ok', text: 'নমুনা ডেটা যুক্ত হয়েছে।' });
            }}
            className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-teal-800 bg-teal-50/70 hover:bg-teal-100/70 border border-teal-200 rounded-lg transition-colors"
          >
            <span>নমুনা ডেটা লোড করুন</span>
            <RotateCcw className="w-4 h-4 text-teal-700" />
          </button>

          <div className="pt-3 border-t border-slate-100">
            {!confirmClear ? (
              <button
                type="button"
                disabled={count === 0}
                onClick={() => setConfirmClear(true)}
                className="w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <span>সব তথ্য মুছে ফেলুন</span>
                <Trash2 className="w-4 h-4" />
              </button>
            ) : (
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-3.5 space-y-2.5">
                <p className="text-xs text-rose-800 font-medium">
                  আপনি কি নিশ্চিত? সব দিনের নোট, নামাজ, দৈনন্দিন খরচ ও ট্যুরের হিসাব স্থায়ীভাবে মুছে যাবে।
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                      setFeedback({ type: 'ok', text: 'সব তথ্য মুছে ফেলা হয়েছে।' });
                    }}
                    className="flex-1 py-2 text-xs font-semibold text-white bg-rose-700 hover:bg-rose-800 rounded-lg transition-colors"
                  >
                    হ্যাঁ, মুছে ফেলুন
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex-1 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
                  >
                    বাতিল
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
