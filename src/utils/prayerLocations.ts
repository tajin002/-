import type { PrayerLocation, PrayerMadhabId, PrayerMethodId } from '../types';

export const PRAYER_METHODS: { id: PrayerMethodId; labelBn: string; descBn: string }[] = [
  { id: 'karachi', labelBn: 'করাচি (বাংলাদেশ / উপমহাদেশ)', descBn: 'ফজর ১৮°, এশা ১৮° — বাংলাদেশে প্রচলিত' },
  { id: 'mwl', labelBn: 'মুসলিম ওয়ার্ল্ড লিগ', descBn: 'ফজর ১৮°, এশা ১৭°' },
  { id: 'umm_al_qura', labelBn: 'উম্মুল কুরা (মক্কা)', descBn: 'সৌদি আরবে প্রচলিত' },
  { id: 'egyptian', labelBn: 'মিশরীয় কর্তৃপক্ষ', descBn: 'ফজর ১৯.৫°, এশা ১৭.৫°' },
  { id: 'isna', labelBn: 'ISNA (উত্তর আমেরিকা)', descBn: 'ফজর ১৫°, এশা ১৫°' },
];

export const PRAYER_MADHABS: { id: PrayerMadhabId; labelBn: string; descBn: string }[] = [
  { id: 'hanafi', labelBn: 'হানাফি (বাংলাদেশে প্রচলিত)', descBn: 'আসর ছায়া দ্বিগুণ' },
  { id: 'shafi', labelBn: 'শাফি / অন্যান্য', descBn: 'আসর ছায়া একগুণ' },
];

// All 64 districts of Bangladesh (grouped by division) + popular international cities
export const PRESET_LOCATIONS: PrayerLocation[] = [
  // Dhaka Division
  { id: 'bd-dhaka', nameBn: 'ঢাকা', nameEn: 'Dhaka', regionBn: 'ঢাকা বিভাগ', latitude: 23.8103, longitude: 90.4125, timeZone: 'Asia/Dhaka' },
  { id: 'bd-gazipur', nameBn: 'গাজীপুর', nameEn: 'Gazipur', regionBn: 'ঢাকা বিভাগ', latitude: 23.9999, longitude: 90.4203, timeZone: 'Asia/Dhaka' },
  { id: 'bd-narayanganj', nameBn: 'নারায়ণগঞ্জ', nameEn: 'Narayanganj', regionBn: 'ঢাকা বিভাগ', latitude: 23.6238, longitude: 90.5000, timeZone: 'Asia/Dhaka' },
  { id: 'bd-narsingdi', nameBn: 'নরসিংদী', nameEn: 'Narsingdi', regionBn: 'ঢাকা বিভাগ', latitude: 23.9322, longitude: 90.7154, timeZone: 'Asia/Dhaka' },
  { id: 'bd-tangail', nameBn: 'টাঙ্গাইল', nameEn: 'Tangail', regionBn: 'ঢাকা বিভাগ', latitude: 24.2513, longitude: 89.9167, timeZone: 'Asia/Dhaka' },
  { id: 'bd-manikganj', nameBn: 'মানিকগঞ্জ', nameEn: 'Manikganj', regionBn: 'ঢাকা বিভাগ', latitude: 23.8644, longitude: 90.0047, timeZone: 'Asia/Dhaka' },
  { id: 'bd-munshiganj', nameBn: 'মুন্সীগঞ্জ', nameEn: 'Munshiganj', regionBn: 'ঢাকা বিভাগ', latitude: 23.5422, longitude: 90.5305, timeZone: 'Asia/Dhaka' },
  { id: 'bd-kishoreganj', nameBn: 'কিশোরগঞ্জ', nameEn: 'Kishoreganj', regionBn: 'ঢাকা বিভাগ', latitude: 24.4449, longitude: 90.7766, timeZone: 'Asia/Dhaka' },
  { id: 'bd-faridpur', nameBn: 'ফরিদপুর', nameEn: 'Faridpur', regionBn: 'ঢাকা বিভাগ', latitude: 23.6071, longitude: 89.8429, timeZone: 'Asia/Dhaka' },
  { id: 'bd-gopalganj', nameBn: 'গোপালগঞ্জ', nameEn: 'Gopalganj', regionBn: 'ঢাকা বিভাগ', latitude: 23.0051, longitude: 89.8266, timeZone: 'Asia/Dhaka' },
  { id: 'bd-madaripur', nameBn: 'মাদারীপুর', nameEn: 'Madaripur', regionBn: 'ঢাকা বিভাগ', latitude: 23.1641, longitude: 90.1897, timeZone: 'Asia/Dhaka' },
  { id: 'bd-rajbari', nameBn: 'রাজবাড়ী', nameEn: 'Rajbari', regionBn: 'ঢাকা বিভাগ', latitude: 23.7574, longitude: 89.6445, timeZone: 'Asia/Dhaka' },
  { id: 'bd-shariatpur', nameBn: 'শরীয়তপুর', nameEn: 'Shariatpur', regionBn: 'ঢাকা বিভাগ', latitude: 23.2423, longitude: 90.4348, timeZone: 'Asia/Dhaka' },

  // Chattogram Division
  { id: 'bd-chattogram', nameBn: 'চট্টগ্রাম', nameEn: 'Chattogram', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 22.3569, longitude: 91.7832, timeZone: 'Asia/Dhaka' },
  { id: 'bd-coxsbazar', nameBn: 'কক্সবাজার', nameEn: "Cox's Bazar", regionBn: 'চট্টগ্রাম বিভাগ', latitude: 21.4272, longitude: 92.0058, timeZone: 'Asia/Dhaka' },
  { id: 'bd-cumilla', nameBn: 'কুমিল্লা', nameEn: 'Cumilla', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 23.4607, longitude: 91.1809, timeZone: 'Asia/Dhaka' },
  { id: 'bd-brahmanbaria', nameBn: 'ব্রাহ্মণবাড়িয়া', nameEn: 'Brahmanbaria', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 23.9571, longitude: 91.1119, timeZone: 'Asia/Dhaka' },
  { id: 'bd-chandpur', nameBn: 'চাঁদপুর', nameEn: 'Chandpur', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 23.2333, longitude: 90.6713, timeZone: 'Asia/Dhaka' },
  { id: 'bd-feni', nameBn: 'ফেনী', nameEn: 'Feni', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 23.0159, longitude: 91.3976, timeZone: 'Asia/Dhaka' },
  { id: 'bd-lakshmipur', nameBn: 'লক্ষ্মীপুর', nameEn: 'Lakshmipur', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 22.9447, longitude: 90.8282, timeZone: 'Asia/Dhaka' },
  { id: 'bd-noakhali', nameBn: 'নোয়াখালী', nameEn: 'Noakhali', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 22.8696, longitude: 91.0994, timeZone: 'Asia/Dhaka' },
  { id: 'bd-bandarban', nameBn: 'বান্দরবান', nameEn: 'Bandarban', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 22.1953, longitude: 92.2184, timeZone: 'Asia/Dhaka' },
  { id: 'bd-khagrachhari', nameBn: 'খাগড়াছড়ি', nameEn: 'Khagrachhari', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 23.1193, longitude: 91.9847, timeZone: 'Asia/Dhaka' },
  { id: 'bd-rangamati', nameBn: 'রাঙ্গামাটি', nameEn: 'Rangamati', regionBn: 'চট্টগ্রাম বিভাগ', latitude: 22.7324, longitude: 92.2985, timeZone: 'Asia/Dhaka' },

  // Sylhet Division
  { id: 'bd-sylhet', nameBn: 'সিলেট', nameEn: 'Sylhet', regionBn: 'সিলেট বিভাগ', latitude: 24.8949, longitude: 91.8687, timeZone: 'Asia/Dhaka' },
  { id: 'bd-moulvibazar', nameBn: 'মৌলভীবাজার', nameEn: 'Moulvibazar', regionBn: 'সিলেট বিভাগ', latitude: 24.4829, longitude: 91.7774, timeZone: 'Asia/Dhaka' },
  { id: 'bd-habiganj', nameBn: 'হবিগঞ্জ', nameEn: 'Habiganj', regionBn: 'সিলেট বিভাগ', latitude: 24.3749, longitude: 91.4155, timeZone: 'Asia/Dhaka' },
  { id: 'bd-sunamganj', nameBn: 'সুনামগঞ্জ', nameEn: 'Sunamganj', regionBn: 'সিলেট বিভাগ', latitude: 25.0658, longitude: 91.3950, timeZone: 'Asia/Dhaka' },

  // Rajshahi Division
  { id: 'bd-rajshahi', nameBn: 'রাজশাহী', nameEn: 'Rajshahi', regionBn: 'রাজশাহী বিভাগ', latitude: 24.3745, longitude: 88.6042, timeZone: 'Asia/Dhaka' },
  { id: 'bd-bogura', nameBn: 'বগুড়া', nameEn: 'Bogura', regionBn: 'রাজশাহী বিভাগ', latitude: 24.8465, longitude: 89.3773, timeZone: 'Asia/Dhaka' },
  { id: 'bd-chapainawabganj', nameBn: 'চাঁপাইনবাবগঞ্জ', nameEn: 'Chapainawabganj', regionBn: 'রাজশাহী বিভাগ', latitude: 24.5965, longitude: 88.2775, timeZone: 'Asia/Dhaka' },
  { id: 'bd-joypurhat', nameBn: 'জয়পুরহাট', nameEn: 'Joypurhat', regionBn: 'রাজশাহী বিভাগ', latitude: 25.0968, longitude: 89.0227, timeZone: 'Asia/Dhaka' },
  { id: 'bd-naogaon', nameBn: 'নওগাঁ', nameEn: 'Naogaon', regionBn: 'রাজশাহী বিভাগ', latitude: 24.7936, longitude: 88.9318, timeZone: 'Asia/Dhaka' },
  { id: 'bd-natore', nameBn: 'নাটোর', nameEn: 'Natore', regionBn: 'রাজশাহী বিভাগ', latitude: 24.4206, longitude: 89.0006, timeZone: 'Asia/Dhaka' },
  { id: 'bd-pabna', nameBn: 'পাবনা', nameEn: 'Pabna', regionBn: 'রাজশাহী বিভাগ', latitude: 24.0064, longitude: 89.2372, timeZone: 'Asia/Dhaka' },
  { id: 'bd-sirajganj', nameBn: 'সিরাজগঞ্জ', nameEn: 'Sirajganj', regionBn: 'রাজশাহী বিভাগ', latitude: 24.4534, longitude: 89.7007, timeZone: 'Asia/Dhaka' },

  // Khulna Division
  { id: 'bd-khulna', nameBn: 'খুলনা', nameEn: 'Khulna', regionBn: 'খুলনা বিভাগ', latitude: 22.8456, longitude: 89.5403, timeZone: 'Asia/Dhaka' },
  { id: 'bd-bagerhat', nameBn: 'বাগেরহাট', nameEn: 'Bagerhat', regionBn: 'খুলনা বিভাগ', latitude: 22.6516, longitude: 89.7859, timeZone: 'Asia/Dhaka' },
  { id: 'bd-chuadanga', nameBn: 'চুয়াডাঙ্গা', nameEn: 'Chuadanga', regionBn: 'খুলনা বিভাগ', latitude: 23.6402, longitude: 88.8418, timeZone: 'Asia/Dhaka' },
  { id: 'bd-jashore', nameBn: 'যশোর', nameEn: 'Jashore', regionBn: 'খুলনা বিভাগ', latitude: 23.1664, longitude: 89.2081, timeZone: 'Asia/Dhaka' },
  { id: 'bd-jhenaidah', nameBn: 'ঝিনাইদহ', nameEn: 'Jhenaidah', regionBn: 'খুলনা বিভাগ', latitude: 23.5448, longitude: 89.1539, timeZone: 'Asia/Dhaka' },
  { id: 'bd-kushtia', nameBn: 'কুষ্টিয়া', nameEn: 'Kushtia', regionBn: 'খুলনা বিভাগ', latitude: 23.9013, longitude: 89.1205, timeZone: 'Asia/Dhaka' },
  { id: 'bd-magura', nameBn: 'মাগুরা', nameEn: 'Magura', regionBn: 'খুলনা বিভাগ', latitude: 23.4855, longitude: 89.4198, timeZone: 'Asia/Dhaka' },
  { id: 'bd-meherpur', nameBn: 'মেহেরপুর', nameEn: 'Meherpur', regionBn: 'খুলনা বিভাগ', latitude: 23.7622, longitude: 88.6318, timeZone: 'Asia/Dhaka' },
  { id: 'bd-narail', nameBn: 'নড়াইল', nameEn: 'Narail', regionBn: 'খুলনা বিভাগ', latitude: 23.1725, longitude: 89.5127, timeZone: 'Asia/Dhaka' },
  { id: 'bd-satkhira', nameBn: 'সাতক্ষীরা', nameEn: 'Satkhira', regionBn: 'খুলনা বিভাগ', latitude: 22.7185, longitude: 89.0705, timeZone: 'Asia/Dhaka' },

  // Barishal Division
  { id: 'bd-barishal', nameBn: 'বরিশাল', nameEn: 'Barishal', regionBn: 'বরিশাল বিভাগ', latitude: 22.7010, longitude: 90.3535, timeZone: 'Asia/Dhaka' },
  { id: 'bd-barguna', nameBn: 'বরগুনা', nameEn: 'Barguna', regionBn: 'বরিশাল বিভাগ', latitude: 22.1592, longitude: 90.1256, timeZone: 'Asia/Dhaka' },
  { id: 'bd-bhola', nameBn: 'ভোলা', nameEn: 'Bhola', regionBn: 'বরিশাল বিভাগ', latitude: 22.6859, longitude: 90.6482, timeZone: 'Asia/Dhaka' },
  { id: 'bd-jhalokati', nameBn: 'ঝালকাঠি', nameEn: 'Jhalokati', regionBn: 'বরিশাল বিভাগ', latitude: 22.6406, longitude: 90.1987, timeZone: 'Asia/Dhaka' },
  { id: 'bd-patuakhali', nameBn: 'পটুয়াখালী', nameEn: 'Patuakhali', regionBn: 'বরিশাল বিভাগ', latitude: 22.3596, longitude: 90.3299, timeZone: 'Asia/Dhaka' },
  { id: 'bd-pirojpur', nameBn: 'পিরোজপুর', nameEn: 'Pirojpur', regionBn: 'বরিশাল বিভাগ', latitude: 22.5841, longitude: 89.9720, timeZone: 'Asia/Dhaka' },

  // Rangpur Division
  { id: 'bd-rangpur', nameBn: 'রংপুর', nameEn: 'Rangpur', regionBn: 'রংপুর বিভাগ', latitude: 25.7439, longitude: 89.2752, timeZone: 'Asia/Dhaka' },
  { id: 'bd-dinajpur', nameBn: 'দিনাজপুর', nameEn: 'Dinajpur', regionBn: 'রংপুর বিভাগ', latitude: 25.6217, longitude: 88.6355, timeZone: 'Asia/Dhaka' },
  { id: 'bd-gaibandha', nameBn: 'গাইবান্ধা', nameEn: 'Gaibandha', regionBn: 'রংপুর বিভাগ', latitude: 25.3288, longitude: 89.5281, timeZone: 'Asia/Dhaka' },
  { id: 'bd-kurigram', nameBn: 'কুড়িগ্রাম', nameEn: 'Kurigram', regionBn: 'রংপুর বিভাগ', latitude: 25.8054, longitude: 89.6362, timeZone: 'Asia/Dhaka' },
  { id: 'bd-lalmonirhat', nameBn: 'লালমনিরহাট', nameEn: 'Lalmonirhat', regionBn: 'রংপুর বিভাগ', latitude: 25.9923, longitude: 89.2847, timeZone: 'Asia/Dhaka' },
  { id: 'bd-nilphamari', nameBn: 'নীলফামারী', nameEn: 'Nilphamari', regionBn: 'রংপুর বিভাগ', latitude: 25.9318, longitude: 88.8560, timeZone: 'Asia/Dhaka' },
  { id: 'bd-panchagarh', nameBn: 'পঞ্চগড়', nameEn: 'Panchagarh', regionBn: 'রংপুর বিভাগ', latitude: 26.3411, longitude: 88.5542, timeZone: 'Asia/Dhaka' },
  { id: 'bd-thakurgaon', nameBn: 'ঠাকুরগাঁও', nameEn: 'Thakurgaon', regionBn: 'রংপুর বিভাগ', latitude: 26.0337, longitude: 88.4617, timeZone: 'Asia/Dhaka' },

  // Mymensingh Division
  { id: 'bd-mymensingh', nameBn: 'ময়মনসিংহ', nameEn: 'Mymensingh', regionBn: 'ময়মনসিংহ বিভাগ', latitude: 24.7471, longitude: 90.4203, timeZone: 'Asia/Dhaka' },
  { id: 'bd-jamalpur', nameBn: 'জামালপুর', nameEn: 'Jamalpur', regionBn: 'ময়মনসিংহ বিভাগ', latitude: 24.9375, longitude: 89.9378, timeZone: 'Asia/Dhaka' },
  { id: 'bd-netrokona', nameBn: 'নেত্রকোণা', nameEn: 'Netrokona', regionBn: 'ময়মনসিংহ বিভাগ', latitude: 24.8710, longitude: 90.7277, timeZone: 'Asia/Dhaka' },
  { id: 'bd-sherpur', nameBn: 'শেরপুর', nameEn: 'Sherpur', regionBn: 'ময়মনসিংহ বিভাগ', latitude: 25.0205, longitude: 90.0153, timeZone: 'Asia/Dhaka' },

  // Popular International Cities
  { id: 'in-kolkata', nameBn: 'কলকাতা', nameEn: 'Kolkata', regionBn: 'ভারত', latitude: 22.5726, longitude: 88.3639, timeZone: 'Asia/Kolkata' },
  { id: 'sa-makkah', nameBn: 'মক্কা', nameEn: 'Makkah', regionBn: 'সৌদি আরব', latitude: 21.3891, longitude: 39.8579, timeZone: 'Asia/Riyadh' },
  { id: 'sa-madinah', nameBn: 'মদিনা', nameEn: 'Madinah', regionBn: 'সৌদি আরব', latitude: 24.5247, longitude: 39.5692, timeZone: 'Asia/Riyadh' },
  { id: 'sa-riyadh', nameBn: 'রিয়াদ', nameEn: 'Riyadh', regionBn: 'সৌদি আরব', latitude: 24.7136, longitude: 46.6753, timeZone: 'Asia/Riyadh' },
  { id: 'ae-dubai', nameBn: 'দুবাই', nameEn: 'Dubai', regionBn: 'সংযুক্ত আরব আমিরাত', latitude: 25.2048, longitude: 55.2708, timeZone: 'Asia/Dubai' },
  { id: 'my-kl', nameBn: 'কুয়ালালামপুর', nameEn: 'Kuala Lumpur', regionBn: 'মালয়েশিয়া', latitude: 3.1390, longitude: 101.6869, timeZone: 'Asia/Kuala_Lumpur' },
  { id: 'sg-sg', nameBn: 'সিঙ্গাপুর', nameEn: 'Singapore', regionBn: 'সিঙ্গাপুর', latitude: 1.3521, longitude: 103.8198, timeZone: 'Asia/Singapore' },
  { id: 'gb-london', nameBn: 'লন্ডন', nameEn: 'London', regionBn: 'যুক্তরাজ্য', latitude: 51.5072, longitude: -0.1276, timeZone: 'Europe/London' },
  { id: 'us-ny', nameBn: 'নিউ ইয়র্ক', nameEn: 'New York', regionBn: 'যুক্তরাষ্ট্র', latitude: 40.7128, longitude: -74.0060, timeZone: 'America/New_York' },
  { id: 'ca-toronto', nameBn: 'টরন্টো', nameEn: 'Toronto', regionBn: 'কানাডা', latitude: 43.6532, longitude: -79.3832, timeZone: 'America/Toronto' },
];

export const DEFAULT_LOCATION: PrayerLocation = PRESET_LOCATIONS[0]; // Dhaka, Bangladesh

export function findNearestPresetLocation(lat: number, lon: number): PrayerLocation | null {
  let closest: PrayerLocation | null = null;
  let minDist = Infinity;
  for (const loc of PRESET_LOCATIONS) {
    const dLat = loc.latitude - lat;
    const dLon = loc.longitude - lon;
    const dist = dLat * dLat + dLon * dLon;
    if (dist < minDist) {
      minDist = dist;
      closest = loc;
    }
  }
  // If within ~0.35 degree (~35 km), snap to friendly Bengali district name
  return closest && Math.sqrt(minDist) <= 0.35 ? closest : null;
}
