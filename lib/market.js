// ─────────────────────────────────────────────────────────────
//  Crop market prices (৳/kg) and what a farmer keeps after transport.
//  SAMPLE DATA: hand-written demo figures, not live market rates.
//  Swap LOCAL_PRICE / CITY_PREMIUM for a real price feed later; the UI
//  only uses the functions below.
// ─────────────────────────────────────────────────────────────

// Price at the farmer's own local haat (no truck needed).
const LOCAL_PRICE = {
  tomato: 25,
  potato: 16,
  onion: 45,
  brinjal: 28,
  cauliflower: 18,
  chili: 60,
  gourd: 17,
  rice: 32,
  carrot: 30,
  cucumber: 22,
  pumpkin: 15,
  corn: 20,
  garlic: 90,
  ginger: 110,
  sweet_potato: 20,
  cabbage: 16,
  watermelon: 14,
  mango: 55,
  banana: 25,
  peanut: 95,
  lemon: 40,
};

// How much more each city's wholesale market pays than the local haat.
const CITY_PREMIUM = {
  dhaka: 1.6,
  chattogram: 1.55,
  khulna: 1.3,
  rajshahi: 1.15,
  sylhet: 1.5,
  barishal: 1.35,
  rangpur: 1.1,
  mymensingh: 1.25,
  bogura: 1.1,
  cumilla: 1.35,
  jashore: 1.15,
  narayanganj: 1.5,
};

export function localPrice(cropId) {
  return LOCAL_PRICE[cropId] ?? 0;
}

export function cityPrice(cropId, cityId) {
  return Math.round(localPrice(cropId) * (CITY_PREMIUM[cityId] ?? 1));
}

// Sale value minus truck fare. Growing costs are not included, and the
// result is negative when the fare is more than the crop sells for.
export function netReturn(pricePerKg, qtyKg, fare = 0) {
  return pricePerKg * qtyKg - fare;
}
