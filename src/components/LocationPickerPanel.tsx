import { useMemo, useState } from 'react';
import { Check, LocateFixed, MapPin, RotateCcw, Search } from 'lucide-react';
import type {
  PrayerKey,
  PrayerLocation,
  PrayerMadhabId,
  PrayerMethodId,
  PrayerSchedule,
  PrayerSettings,
} from '../types';
import { PRAYER_LIST } from '../utils/calendar';
import {
  PRAYER_MADHABS,
  PRAYER_METHODS,
  PRESET_LOCATIONS,
  findNearestPresetLocation,
} from '../utils/prayerLocations';
import { DEFAULT_PRAYER_SCHEDULE } from '../utils/prayerTimes';

interface LocationPickerPanelProps {
  prayerSettings: PrayerSettings;
  prayerSchedule: PrayerSchedule;
  onChangePrayerSettings: (next: PrayerSettings) => void;
  onChangePrayerSchedule: (next: PrayerSchedule) => void;
}

export function LocationPickerPanel({
  prayerSettings,
  prayerSchedule,
  onChangePrayerSettings,
  onChangePrayerSchedule,
}: LocationPickerPanelProps) {
  const [search, setSearch] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showCustomCoords, setShowCustomCoords] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customLat, setCustomLat] = useState(String(prayerSettings.location.latitude));
  const [customLon, setCustomLon] = useState(String(prayerSettings.location.longitude));

  const filteredLocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return PRESET_LOCATIONS;
    return PRESET_LOCATIONS.filter(
      (loc) =>
        loc.nameBn.toLowerCase().includes(q) ||
        loc.nameEn.toLowerCase().includes(q) ||
        loc.regionBn.toLowerCase().includes(q)
    );
  }, [search]);

  const handleSelectLocation = (loc: PrayerLocation) => {
    setGeoMessage(null);
    onChangePrayerSettings({
      ...prayerSettings,
      mode: 'auto',
      location: loc,
    });
  };

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setGeoMessage({
        type: 'err',
        text: 'আপনার ব্রাউজারে লোকেশন (GPS) সুবিধা পাওয়া যাচ্ছে না। নিচ থেকে জেলা বা শহর বেছে নিন।',
      });
      return;
    }

    setGeoLoading(true);
    setGeoMessage(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestPresetLocation(latitude, longitude);
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';

        const nextLocation: PrayerLocation = nearest
          ? nearest
          : {
              id: `gps-${latitude.toFixed(2)}-${longitude.toFixed(2)}`,
              nameBn: `আমার অবস্থান (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`,
              nameEn: 'My Location',
              regionBn: tz,
              latitude,
              longitude,
              timeZone: tz,
            };

        onChangePrayerSettings({
          ...prayerSettings,
          mode: 'auto',
          location: nextLocation,
        });
        setCustomLat(latitude.toFixed(4));
        setCustomLon(longitude.toFixed(4));
        setGeoLoading(false);
        setGeoMessage({
          type: 'ok',
          text: nearest
            ? `লোকেশন পাওয়া গেছে: ${nearest.nameBn} (${nearest.regionBn})`
            : 'আপনার বর্তমান GPS লোকেশন অনুযায়ী নামাজের সময় সেট হয়েছে।',
        });
      },
      (err) => {
        setGeoLoading(false);
        let msg = 'লোকেশন পাওয়া যায়নি। নিচ থেকে জেলা বা শহর নির্বাচন করুন।';
        if (err.code === err.PERMISSION_DENIED) {
          msg = 'লোকেশন অনুমতি বন্ধ আছে। ব্রাউজারে অনুমতি দিন অথবা তালিকা থেকে আপনার জেলা নির্বাচন করুন।';
        } else if (err.code === err.TIMEOUT) {
          msg = 'লোকেশন খুঁজতে বেশি সময় লেগেছে। আবার চেষ্টা করুন অথবা তালিকা থেকে জেলা বেছে নিন।';
        }
        setGeoMessage({ type: 'err', text: msg });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  const handleApplyCustomCoords = () => {
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lon) || lon < -180 || lon > 180) {
      setGeoMessage({
        type: 'err',
        text: 'সঠিক অক্ষাংশ (-90 থেকে 90) এবং দ্রাঘিমাংশ (-180 থেকে 180) লিখুন।',
      });
      return;
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Dhaka';
    const label = customName.trim() || `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`;
    onChangePrayerSettings({
      ...prayerSettings,
      mode: 'auto',
      location: {
        id: `custom-${lat.toFixed(3)}-${lon.toFixed(3)}`,
        nameBn: label,
        nameEn: label,
        regionBn: tz,
        latitude: lat,
        longitude: lon,
        timeZone: tz,
      },
    });
    setGeoMessage({ type: 'ok', text: `কাস্টম লোকেশন সেট হয়েছে: ${label}` });
  };

  const handleUpdateManualTime = (key: PrayerKey, field: 'start' | 'end', value: string) => {
    if (!value) return;
    onChangePrayerSchedule({
      ...prayerSchedule,
      [key]: { ...prayerSchedule[key], [field]: value },
    });
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] animate-modal-in space-y-4">
      {/* Header & Mode Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">লোকেশন ও নামাজের সময়সূচি সেটিংস</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            লোকেশন নির্বাচন করলে প্রতিটি তারিখের নামাজের সময়সূচি অটোমেটিক আলাদা আলাদাভাবে হিসাব হবে।
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-200/75 rounded-xl h-9 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onChangePrayerSettings({ ...prayerSettings, mode: 'auto' })}
            className={`px-3 h-full text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              prayerSettings.mode === 'auto'
                ? 'bg-white text-teal-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            লোকেশন (অটো)
          </button>
          <button
            type="button"
            onClick={() => onChangePrayerSettings({ ...prayerSettings, mode: 'manual' })}
            className={`px-3 h-full text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              prayerSettings.mode === 'manual'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            ম্যানুয়াল সময়
          </button>
        </div>
      </div>

      {prayerSettings.mode === 'auto' ? (
        <div className="space-y-4">
          {/* Search + GPS row */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="বাংলাদেশের যেকোনো জেলা বা শহরের নাম লিখুন (যেমন: চট্টগ্রাম, সিলেট, মক্কা, Dhaka)..."
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-600 focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={geoLoading}
              onClick={handleDetectGPS}
              className="inline-flex items-center justify-center gap-1.5 px-4 h-10 text-xs sm:text-sm font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 disabled:opacity-60 border border-teal-200 rounded-xl whitespace-nowrap shrink-0 transition-colors"
            >
              <LocateFixed className="w-4 h-4" />
              <span>{geoLoading ? 'লোকেশন খুঁজছে...' : 'আমার লোকেশন (GPS)'}</span>
            </button>
          </div>

          {geoMessage && (
            <div
              className={`px-3 py-2 rounded-xl text-xs font-medium border ${
                geoMessage.type === 'ok'
                  ? 'bg-teal-50 text-teal-900 border-teal-200'
                  : 'bg-rose-50 text-rose-800 border-rose-200'
              }`}
            >
              {geoMessage.text}
            </div>
          )}

          {/* Location Grid (All 64 districts + international cities) */}
          <div className="border border-slate-200 rounded-xl p-2 bg-slate-50/50 max-h-56 overflow-y-auto thin-scroll">
            {filteredLocations.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                কোনো শহর পাওয়া যায়নি। অন্য নামে খুঁজুন অথবা GPS ব্যবহার করুন।
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-1.5">
                {filteredLocations.map((loc) => {
                  const selected = prayerSettings.location.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => handleSelectLocation(loc)}
                      className={`px-2.5 py-2 rounded-lg text-left border transition-colors flex items-start justify-between gap-1.5 ${
                        selected
                          ? 'bg-teal-700 text-white border-teal-700 shadow-xs'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-teal-400 hover:bg-teal-50/40'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{loc.nameBn}</p>
                        <p
                          className={`text-[10px] truncate mt-0.5 ${
                            selected ? 'text-teal-100' : 'text-slate-400'
                          }`}
                        >
                          {loc.regionBn}
                        </p>
                      </div>
                      {selected && <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Calculation Method & Madhab */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700 mb-1 block">
                হিসাব পদ্ধতি (Calculation Method)
              </span>
              <select
                value={prayerSettings.method}
                onChange={(e) =>
                  onChangePrayerSettings({
                    ...prayerSettings,
                    method: e.target.value as PrayerMethodId,
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {PRAYER_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.labelBn}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700 mb-1 block">
                মাযহাব (আসরের সময়)
              </span>
              <select
                value={prayerSettings.madhab}
                onChange={(e) =>
                  onChangePrayerSettings({
                    ...prayerSettings,
                    madhab: e.target.value as PrayerMadhabId,
                  })
                }
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {PRAYER_MADHABS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.labelBn}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Optional Custom Coordinates */}
          <div className="pt-1 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowCustomCoords((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-teal-800 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{showCustomCoords ? 'কাস্টম স্থানাঙ্ক লুকান' : 'নিজের অক্ষাংশ/দ্রাঘিমাংশ দিন (ঐচ্ছিক)'}</span>
            </button>

            {showCustomCoords && (
              <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="স্থানের নাম (যেমন: গ্রামের বাড়ি)"
                  className="sm:col-span-4 h-9 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
                <input
                  type="number"
                  step="any"
                  value={customLat}
                  onChange={(e) => setCustomLat(e.target.value)}
                  placeholder="Latitude (23.81)"
                  className="sm:col-span-3 h-9 rounded-lg border border-slate-200 px-2.5 text-xs font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                />
                <input
                  type="number"
                  step="any"
                  value={customLon}
                  onChange={(e) => setCustomLon(e.target.value)}
                  placeholder="Longitude (90.41)"
                  className="sm:col-span-3 h-9 rounded-lg border border-slate-200 px-2.5 text-xs font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCustomCoords}
                  className="sm:col-span-2 h-9 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition-colors"
                >
                  সেট করুন
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              আপনার এলাকার মসজিদের ক্যালেন্ডার অনুযায়ী স্থায়ী সময় বসাতে পারেন। প্রতিদিনের আলাদা সময় চাইলে উপরে <strong>লোকেশন (অটো)</strong> নির্বাচন করুন।
            </p>
            <button
              type="button"
              onClick={() => onChangePrayerSchedule(DEFAULT_PRAYER_SCHEDULE)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>ডিফল্ট সময়</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {PRAYER_LIST.map((prayer) => {
              const win = prayerSchedule[prayer.key];
              return (
                <div
                  key={prayer.key}
                  className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2"
                >
                  <p className="text-xs font-bold text-slate-900">{prayer.label}</p>
                  <div className="space-y-1.5">
                    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span>শুরু</span>
                      <input
                        type="time"
                        value={win.start}
                        onChange={(e) => handleUpdateManualTime(prayer.key, 'start', e.target.value)}
                        className="h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span>শেষ</span>
                      <input
                        type="time"
                        value={win.end}
                        onChange={(e) => handleUpdateManualTime(prayer.key, 'end', e.target.value)}
                        className="h-8 px-2 rounded-lg border border-slate-200 bg-white font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
