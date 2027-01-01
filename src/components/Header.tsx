import type { ViewTab } from '../types';

interface HeaderProps {
  activeTab: ViewTab;
  onSelectTab: (tab: ViewTab) => void;
  userEmail: string | null;
  userName: string | null;
  onOpenAccount: () => void;
}

const NAV_ITEMS: { id: ViewTab; label: string }[] = [
  { id: 'calendar', label: 'মাসিক পঞ্জিকা' },
  { id: 'prayers', label: 'নামাজ' },
  { id: 'deposits', label: 'দৈনন্দিন জমা' },
  { id: 'expenses', label: 'দৈনন্দিন খরচ' },
  { id: 'tours', label: 'ট্যুর ও খরচ' },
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
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 no-print">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('calendar')}
          className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-teal-700 transition-colors"
        >
          দিনলিপি
        </button>

        {/* Zone 2: Clean single-line text navigation tabs (desktop) */}
        <nav
          aria-label="প্রধান মেনু"
          className="hidden md:flex items-center gap-7 text-sm font-medium h-full"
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
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-teal-700"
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
          className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            isSignedIn
              ? 'text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100'
              : 'text-white bg-teal-700 hover:bg-teal-800 active:bg-teal-900'
          }`}
        >
          {isSignedIn ? displayLabel : 'লগইন'}
        </button>
      </div>

      {/* Mobile compact single-line tab strip */}
      <nav
        aria-label="মোবাইল মেনু"
        className="flex md:hidden items-center border-t border-slate-100 overflow-x-auto thin-scroll px-2 bg-white"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative px-3.5 py-2.5 text-sm whitespace-nowrap shrink-0 transition-colors ${
                isActive ? 'text-teal-700 font-semibold' : 'text-slate-600'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 left-2 right-2 h-[2px] bg-teal-700"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
