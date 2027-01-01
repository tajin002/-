import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, LogOut, RefreshCw, ShieldCheck, X } from 'lucide-react';

interface AccountModalProps {
  user: User | null;
  syncing: boolean;
  lastSyncedAt: string | null;
  syncError: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onManualSync: () => Promise<void>;
  onClose: () => void;
}

export function AccountModal({
  user,
  syncing,
  lastSyncedAt,
  syncError,
  onSignIn,
  onSignOut,
  onManualSync,
  onClose,
}: AccountModalProps) {
  const [busy, setBusy] = useState(false);

  const handleLogin = async () => {
    setBusy(true);
    try {
      await onSignIn();
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    setBusy(true);
    try {
      await onSignOut();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl animate-modal-in overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">অ্যাকাউন্ট ও ক্লাউড সিঙ্ক</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              যেকোনো ফোনে লগইন করলেই সব তথ্য ফিরে পাবেন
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

        <div className="p-5 space-y-4">
          {syncError && (
            <div className="px-3.5 py-2.5 rounded-lg text-xs font-medium bg-rose-50 text-rose-800 border border-rose-200">
              {syncError}
            </div>
          )}

          {!user ? (
            <div className="space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm text-slate-700">
                <div className="flex items-center gap-2 font-semibold text-slate-900">
                  <Cloud className="w-4 h-4 text-teal-700" />
                  <span>অন্য মোবাইলেও ডেটা নিরাপদ রাখুন</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Google অ্যাকাউন্ট দিয়ে লগইন করলে আপনার বর্তমান ফোনের সব নোট, নামাজ, জমা, খরচ ও ট্যুরের হিসাব অটোমেটিক ক্লাউডে সেভ হয়ে যাবে। নতুন ফোনে একই Google অ্যাকাউন্টে লগইন করলেই সব ডেটা চলে আসবে।
                </p>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLogin()}
                className="w-full h-11 inline-flex items-center justify-center gap-2.5 px-4 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{busy ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন / রেজিস্টার করুন'}</span>
              </button>

              <p className="text-[11px] text-center text-slate-400">
                আপনার ব্যক্তিগত তথ্য শুধু আপনিই দেখতে পারবেন।
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3.5 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'প্রোফাইল ছবি'}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-teal-700 text-white font-bold flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {user.displayName || 'ব্যবহারকারী'}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{user.email}</p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-slate-500">ক্লাউড সিঙ্ক অবস্থা</span>
                <span className="font-medium text-teal-700">
                  {syncing
                    ? 'সিঙ্ক হচ্ছে...'
                    : lastSyncedAt
                    ? `সর্বশেষ সিঙ্ক: ${lastSyncedAt}`
                    : 'সংযুক্ত'}
                </span>
              </div>

              <button
                type="button"
                disabled={syncing || busy}
                onClick={() => void onManualSync()}
                className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'সিঙ্ক হচ্ছে...' : 'এখন সিঙ্ক করুন'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleLogout()}
                className="w-full h-10 inline-flex items-center justify-center gap-2 px-4 text-sm font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>লগআউট করুন</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
