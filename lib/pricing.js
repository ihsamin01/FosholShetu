// ─────────────────────────────────────────────────────────────
//  FosholShetu Dynamic Pricing Engine
//  Fare = (BaseFare + perKm·distance + weightSurcharge)
//         × WeatherFactor × SeasonFactor × DayFactor × DemandFactor
//  Mirrors Uber-style surge: multiplier driven by demand ÷ supply.
//  Locations are coordinates {lat, lon} from the BD hierarchy.
// ─────────────────────────────────────────────────────────────

import { getVehicle, getCrop } from "./data";

// Haversine distance in km between two {lat, lon} points.
export function distanceKm(a, b) {
  if (!a || !b) return 0;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Deterministic pseudo-random (stable for same seed).
function seeded(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

// Deterministic simulated weather (sync) — stable per place+date.
export function simWeather(key, dateStr) {
  const r = seeded(`${key}:${dateStr}`);
  if (r < 0.18) return { condition: "ভারী বৃষ্টি", temp: 26, factor: 1.4, live: false };
  if (r < 0.34) return { condition: "হালকা বৃষ্টি", temp: 27, factor: 1.2, live: false };
  if (r < 0.55) return { condition: "মেঘলা", temp: 29, factor: 1.08, live: false };
  return { condition: "পরিষ্কার", temp: 31, factor: 1.0, live: false };
}

// Weather → factor from coordinates. Tries OpenWeather if a key is
// present, else falls back to the deterministic simulation.
export async function getWeather(coord, dateStr) {
  const key = process.env.NEXT_PUBLIC_OPENWEATHER_KEY;
  const seed = coord ? `${coord.lat},${coord.lon}` : "bd";

  if (key && coord) {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${coord.lat}&lon=${coord.lon}&appid=${key}&units=metric`
      );
      if (res.ok) {
        const d = await res.json();
        const main = (d.weather?.[0]?.main || "Clear").toLowerCase();
        const rain = main.includes("rain") || main.includes("thunder") || main.includes("drizzle");
        return {
          condition: d.weather?.[0]?.description || main,
          temp: Math.round(d.main?.temp ?? 28),
          factor: rain ? 1.35 : main.includes("cloud") ? 1.08 : 1.0,
          live: true,
        };
      }
    } catch {
      /* fall through */
    }
  }
  return simWeather(seed, dateStr);
}

export function seasonFactor(cropId, date = new Date()) {
  const crop = getCrop(cropId);
  if (!crop) return { factor: 1.0, label: "সাধারণ মৌসুম" };
  const m = date.getMonth();
  if (crop.peakMonths.includes(m)) return { factor: 1.25, label: "ভরা মৌসুম (চাহিদা বেশি)" };
  const adj = crop.peakMonths.some((pm) => Math.abs(pm - m) === 1 || Math.abs(pm - m) === 11);
  if (adj) return { factor: 1.1, label: "মৌসুমের শুরু/শেষ" };
  return { factor: 1.0, label: "সাধারণ মৌসুম" };
}

export function dayFactor(date = new Date()) {
  const d = date.getDay();
  if (d === 5) return { factor: 1.15, label: "শুক্রবার (হাট-বার)" };
  if (d === 6) return { factor: 1.1, label: "শনিবার (সপ্তাহান্ত)" };
  if (d === 2) return { factor: 1.05, label: "হাট-বার" };
  return { factor: 1.0, label: "স্বাভাবিক দিন" };
}

export function demandFactor(activeRequests = 0, availableDrivers = 0) {
  const supply = Math.max(availableDrivers, 1);
  const ratio = activeRequests / supply;
  let f;
  if (ratio <= 0.5) f = 1.0;
  else if (ratio <= 1) f = 1.0 + (ratio - 0.5) * 0.4;
  else if (ratio <= 2) f = 1.2 + (ratio - 1) * 0.4;
  else f = 1.6 + Math.min(ratio - 2, 1) * 0.4;
  f = Math.min(f, 2.0);
  return { factor: Math.round(f * 100) / 100, ratio: Math.round(ratio * 100) / 100 };
}

export function surgeLevel(multiplier) {
  // Single green hue — darker = higher demand (keeps the whole app on-palette).
  if (multiplier >= 1.6) return { label: "উচ্চ চাহিদা", color: "#166534", key: "high" };
  if (multiplier >= 1.2) return { label: "মাঝারি চাহিদা", color: "#16a34a", key: "mid" };
  return { label: "স্বাভাবিক দাম", color: "#22c55e", key: "low" };
}

// ── Main fare computation ──
// origin, dest: { lat, lon }
// ctx: { weatherFactor, weatherLabel, cropId, date, activeRequests, availableDrivers }
export function computeFare(origin, dest, vehicleId, qtyKg, ctx = {}) {
  const vehicle = getVehicle(vehicleId);
  if (!origin || !dest || !vehicle) return null;

  const date = ctx.date ? new Date(ctx.date) : new Date();
  const dist = Math.max(1, Math.round(distanceKm(origin, dest)));

  const distanceCost = Math.round(vehicle.perKm * dist);
  const loadRatio = Math.min((qtyKg || 0) / vehicle.capacityKg, 1);
  const weightSurcharge = Math.round(vehicle.baseFare * loadRatio * 0.12);
  const subtotal = vehicle.baseFare + distanceCost + weightSurcharge;

  const wFactor = ctx.weatherFactor ?? 1.0;
  const season = seasonFactor(ctx.cropId, date);
  const day = dayFactor(date);
  const demand = demandFactor(ctx.activeRequests, ctx.availableDrivers);

  const multiplier =
    Math.round(wFactor * season.factor * day.factor * demand.factor * 100) / 100;

  const fare = Math.round((subtotal * multiplier) / 10) * 10;
  const surge = surgeLevel(multiplier);

  return {
    fare,
    distanceKm: dist,
    subtotal,
    breakdown: { baseFare: vehicle.baseFare, distanceCost, weightSurcharge },
    factors: {
      weather: { factor: wFactor, label: ctx.weatherLabel || "—" },
      season,
      day,
      demand,
    },
    multiplier,
    surge,
  };
}
