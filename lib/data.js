// ─────────────────────────────────────────────────────────────
//  Static reference data for FosholShetu
//  Locations (with coordinates for distance + weather), crops,
//  and vehicle types with their pricing parameters.
// ─────────────────────────────────────────────────────────────

// Villages = where farmers produce. Cities = sell destinations.
export const LOCATIONS = [
  // Jashore-region villages (farmer origins)
  { id: "chaugachha", name: "চৌগাছা", district: "যশোর", type: "village", lat: 23.26, lon: 89.02 },
  { id: "jhikargachha", name: "ঝিকরগাছা", district: "যশোর", type: "village", lat: 23.10, lon: 89.15 },
  { id: "manirampur", name: "মণিরামপুর", district: "যশোর", type: "village", lat: 22.94, lon: 89.30 },
  { id: "keshabpur", name: "কেশবপুর", district: "যশোর", type: "village", lat: 22.90, lon: 89.22 },
  { id: "sharsha", name: "শার্শা", district: "যশোর", type: "village", lat: 23.02, lon: 88.98 },

  // Cities (sell destinations)
  { id: "jashore", name: "যশোর শহর", district: "যশোর", type: "city", lat: 23.1664, lon: 89.2082 },
  { id: "khulna", name: "খুলনা", district: "খুলনা", type: "city", lat: 22.8456, lon: 89.5403 },
  { id: "dhaka", name: "ঢাকা", district: "ঢাকা", type: "city", lat: 23.8103, lon: 90.4125 },
  { id: "satkhira", name: "সাতক্ষীরা", district: "সাতক্ষীরা", type: "city", lat: 22.7185, lon: 89.0705 },
  { id: "narail", name: "নড়াইল", district: "নড়াইল", type: "city", lat: 23.1725, lon: 89.5126 },
];

export const CITIES = LOCATIONS.filter((l) => l.type === "city");
export const VILLAGES = LOCATIONS.filter((l) => l.type === "village");

export function getLocation(id) {
  return LOCATIONS.find((l) => l.id === id);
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

export function getVehicle(id) {
  return VEHICLES.find((v) => v.id === id);
}

export const DISTRICTS = [...new Set(LOCATIONS.map((l) => l.district))];
