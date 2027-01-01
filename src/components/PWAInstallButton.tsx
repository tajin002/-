import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowGuide(true);
          }
        }}
        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5" />
        ) : (
          <Smartphone className="w-3.5 h-3.5" />
        )}
        <span>অ্যান্ড্রয়েড / মোবাইলে ইনস্টল করুন</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={() => setShowGuide(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl animate-modal-in overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">মোবাইলে অ্যাপ ইনস্টল করার নিয়ম</h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="বন্ধ করুন"
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-slate-700 leading-relaxed">
              {isIOS ? (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">iPhone / iPad (Safari):</p>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                    <li>
                      প্রথমে এই অ্যাপটি <strong>Publish</strong> করে লাইভ লিংকে ওপেন করুন।
                    </li>
                    <li>
                      Safari ব্রাউজারের নিচে <strong>Share</strong> আইকনে ট্যাপ করুন।
                    </li>
                    <li>
                      <strong>Add to Home Screen</strong> নির্বাচন করে <strong>Add</strong> দিন।
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="font-semibold text-slate-900">Android (Google Chrome):</p>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600">
                    <li>
                      প্রথমে নিচের/চ্যাটের <strong>Publish</strong> বাটন থেকে অ্যাপটি লাইভ করুন।
                    </li>
                    <li>লাইভ লিংকটি Android ফোনের Chrome ব্রাউজারে ওপেন করুন।</li>
                    <li>
                      উপরের ডানে <strong>⋮ (তিন ডট)</strong> মেনুতে ট্যাপ করুন।
                    </li>
                    <li>
                      <strong>Install app</strong> বা <strong>Add to Home screen</strong> সিলেক্ট করুন।
                    </li>
                  </ol>
                </div>
              )}

              <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3">
                ইনস্টল করার পর এটি আপনার ফোনের হোম স্ক্রিনে আসল অ্যাপের মতোই আইকনসহ দেখা যাবে এবং ইন্টারনেট ছাড়াও (অফলাইনে) কাজ করবে।
              </p>

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                বুঝেছি
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
