import { CalendarDays, Compass, Moon, Wallet } from 'lucide-react';
import type { ViewTab } from '../types';

interface HeaderProps {
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  userEmail: string | null;
  userName: string | null;
  onOpenAccount: () => void;
}

const NAV_ITEMS: { id: ViewTab; label: string; mobileLabel: string; icon: typeof CalendarDays }[] = [
  { id: 'calendar', label: 'মাসিক পঞ্জিকা', mobileLabel: 'পঞ্জিকা', icon: CalendarDays },
  { id: 'prayers', label: 'নামাজ', mobileLabel: 'নামাজ', icon: Moon },
  { id: 'expenses', label: 'দৈনন্দিন খরচ', mobileLabel: 'খরচ', icon: Wallet },
  { id: 'tours', label: 'ট্যুর ও খরচ', mobileLabel: 'ট্যুর', icon: Compass },
];

export function Header({
  activeTab,
  onSelectTab,
  userEmail,
  userName,
  onOpenAccount,
}: HeaderProps) {
  const isSignedIn = Boolean(userEmail);
  const displayLabel = userName ? userName.split(' ')[0] : 'অ্যাকাউন্ট';

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 no-print">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single text element brand wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('calendar')}
            className="text-lg md:text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-teal-700 transition-colors"
          >
            দিনলিপি
          </button>

          {/* Zone 2: Clean single-line text navigation tabs (desktop) */}
          <nav
            aria-label="প্রধান মেনু"
            className="hidden md:flex items-center gap-8 text-sm font-medium h-full"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative h-full flex items-center whitespace-nowrap shrink-0 transition-colors ${
                    isActive
                      ? 'text-teal-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-teal-700 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Login / Account) */}
          <button
            type="button"
            onClick={onOpenAccount}
            className={`h-9 md:h-10 px-4 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
              isSignedIn
                ? 'text-teal-800 bg-teal-50 hover:bg-teal-100'
                : 'text-white bg-teal-700 hover:bg-teal-800 active:bg-teal-900'
            }`}
          >
            {isSignedIn ? displayLabel : 'লগইন'}
          </button>
        </div>
      </header>

      {/* Mobile thumb-zone bottom navigation bar (4 even destinations, zero scrolling) */}
      <nav
        aria-label="মোবাইল মেনু"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pb-safe no-print"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive ? 'text-teal-700' : 'text-slate-500 active:text-slate-800'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
                <span
                  className={`text-[11px] leading-none whitespace-nowrap ${
                    isActive ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
