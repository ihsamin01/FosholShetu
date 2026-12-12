// ─────────────────────────────────────────────────────────────
//  Static reference data for FosholShetu
//  Locations (with coordinates for distance + weather), crops,
//  and vehicle types with their pricing parameters.
// ─────────────────────────────────────────────────────────────

// Major wholesale-market cities across Bangladesh — sell destinations.
// Farmer origins now come from the full BD hierarchy (see lib/geo.js).
export const DEST_CITIES = [
  { id: "dhaka", name: "ঢাকা (কারওয়ান বাজার)", district: "ঢাকা", lat: 23.751, lon: 90.3935 },
  { id: "chattogram", name: "চট্টগ্রাম", district: "চট্টগ্রাম", lat: 22.3569, lon: 91.7832 },
  { id: "khulna", name: "খুলনা", district: "খুলনা", lat: 22.8456, lon: 89.5403 },
  { id: "rajshahi", name: "রাজশাহী", district: "রাজশাহী", lat: 24.3745, lon: 88.6042 },
  { id: "sylhet", name: "সিলেট", district: "সিলেট", lat: 24.8949, lon: 91.8687 },
  { id: "barishal", name: "বরিশাল", district: "বরিশাল", lat: 22.701, lon: 90.3535 },
  { id: "rangpur", name: "রংপুর", district: "রংপুর", lat: 25.7439, lon: 89.2752 },
  { id: "mymensingh", name: "ময়মনসিংহ", district: "ময়মনসিংহ", lat: 24.7471, lon: 90.4203 },
  { id: "bogura", name: "বগুড়া", district: "বগুড়া", lat: 24.8465, lon: 89.3776 },
  { id: "cumilla", name: "কুমিল্লা", district: "কুমিল্লা", lat: 23.4607, lon: 91.1809 },
  { id: "jashore", name: "যশোর", district: "যশোর", lat: 23.1664, lon: 89.2082 },
  { id: "narayanganj", name: "নারায়ণগঞ্জ", district: "নারায়ণগঞ্জ", lat: 23.6238, lon: 90.5 },
];

export function getCity(id) {
  return DEST_CITIES.find((c) => c.id === id);
}

// ── Crops ──  peakMonths = harvest season (0=Jan). shelfDays used by trace layer later.
export const CROPS = [
  { id: "tomato", name: "টমেটো", emoji: "🍅", peakMonths: [11, 0, 1, 2], shelfDays: 7 },
  { id: "potato", name: "আলু", emoji: "🥔", peakMonths: [0, 1, 2], shelfDays: 60 },
  { id: "onion", name: "পেঁয়াজ", emoji: "🧅", peakMonths: [1, 2, 3], shelfDays: 90 },
  { id: "brinjal", name: "বেগুন", emoji: "🍆", peakMonths: [10, 11, 0, 1], shelfDays: 10 },
  { id: "cauliflower", name: "ফুলকপি", emoji: "🥬", peakMonths: [10, 11, 0], shelfDays: 8 },
  { id: "chili", name: "কাঁচামরিচ", emoji: "🌶️", peakMonths: [2, 3, 4], shelfDays: 12 },
  { id: "gourd", name: "লাউ", emoji: "🫛", peakMonths: [9, 10, 11], shelfDays: 14 },
  { id: "rice", name: "ধান", emoji: "🌾", peakMonths: [4, 5, 10, 11], shelfDays: 180 },
  { id: "carrot", name: "গাজর", emoji: "🥕", peakMonths: [11, 0, 1], shelfDays: 30 },
  { id: "cucumber", name: "শসা", emoji: "🥒", peakMonths: [2, 3, 4], shelfDays: 10 },
  { id: "pumpkin", name: "মিষ্টিকুমড়া", emoji: "🎃", peakMonths: [10, 11, 0], shelfDays: 60 },
  { id: "corn", name: "ভুট্টা", emoji: "🌽", peakMonths: [2, 3, 4], shelfDays: 90 },
  { id: "garlic", name: "রসুন", emoji: "🧄", peakMonths: [1, 2, 3], shelfDays: 120 },
  { id: "ginger", name: "আদা", emoji: "🫚", peakMonths: [10, 11], shelfDays: 90 },
  { id: "sweet_potato", name: "মিষ্টি আলু", emoji: "🍠", peakMonths: [11, 0, 1], shelfDays: 60 },
  { id: "cabbage", name: "বাঁধাকপি", emoji: "🥗", peakMonths: [10, 11, 0], shelfDays: 12 },
  { id: "watermelon", name: "তরমুজ", emoji: "🍉", peakMonths: [2, 3, 4], shelfDays: 14 },
  { id: "mango", name: "আম", emoji: "🥭", peakMonths: [4, 5, 6], shelfDays: 7 },
  { id: "banana", name: "কলা", emoji: "🍌", peakMonths: [3, 4, 5], shelfDays: 7 },
  { id: "peanut", name: "চীনাবাদাম", emoji: "🥜", peakMonths: [2, 3], shelfDays: 180 },
  { id: "lemon", name: "লেবু", emoji: "🍋", peakMonths: [5, 6, 7], shelfDays: 20 },
];

export function getCrop(id) {
  return CROPS.find((c) => c.id === id);
}

// ── Vehicle types ──  pricing parameters per vehicle
export const VEHICLES = [
  {
    id: "pickup",
    name: "পিকআপ",
    emoji: "🛻",
    capacityKg: 1000,
    baseFare: 1200,
    perKm: 42,
    desc: "ছোট চালান, কম দূরত্বে সেরা",
  },
  {
    id: "mini_truck",
    name: "মিনি ট্রাক",
    emoji: "🚐",
    capacityKg: 2000,
    baseFare: 1800,
    perKm: 52,
    desc: "মাঝারি চালানের জন্য উপযুক্ত",
  },
  {
    id: "truck",
    name: "ট্রাক",
    emoji: "🚚",
    capacityKg: 5000,
    baseFare: 2500,
    perKm: 65,
    desc: "বড় চালান, বেশি পরিমাণে সাশ্রয়ী",
  },
  {
    id: "covered_van",
    name: "কাভার্ড ভ্যান",
    emoji: "🚛",
    capacityKg: 3000,
    baseFare: 3200,
    perKm: 78,
    desc: "আবহাওয়া-সুরক্ষিত, পচনশীল পণ্যের জন্য",
  },
  {
    id: "tractor_trolley",
    name: "ট্রাক্টর-ট্রলি",
    emoji: "🚜",
    capacityKg: 2500,
    baseFare: 1400,
    perKm: 38,
    desc: "স্বল্প দূরত্বে গ্রামীণ পরিবহন",
  },
];

// Biggest single load any vehicle can carry
export const MAX_LOAD_KG = Math.max(...VEHICLES.map((v) => v.capacityKg));

export function getVehicle(id) {
  return VEHICLES.find((v) => v.id === id);
}
