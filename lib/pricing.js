// ─────────────────────────────────────────────────────────────
//  FosholShetu Dynamic Pricing Engine
//  Fare = (BaseFare + perKm·distance + weightSurcharge)
//         × WeatherFactor × SeasonFactor × DayFactor × DemandFactor
//  Mirrors Uber-style surge: multiplier driven by demand ÷ supply.
// ─────────────────────────────────────────────────────────────

import { getLocation, getVehicle, getCrop } from "./data";

// Haversine distance in km between two {lat, lon} points.
export function distanceKm(a, b) {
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

// Deterministic pseudo-random (stable for same seed) — used to
// simulate weather when no live API key is configured.
function seeded(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

// Deterministic simulated weather (sync) — stable per location+date.
// Used directly for the 7-day forecast, and as the fallback for getWeather.
export function simWeather(locationId, dateStr) {
  const r = seeded(`${locationId}:${dateStr}`);
  if (r < 0.18) return { condition: "ভারী বৃষ্টি", temp: 26, factor: 1.4, live: false };
  if (r < 0.34) return { condition: "হালকা বৃষ্টি", temp: 27, factor: 1.2, live: false };
  if (r < 0.55) return { condition: "মেঘলা", temp: 29, factor: 1.08, live: false };
  return { condition: "পরিষ্কার", temp: 31, factor: 1.0, live: false };
}

// Weather → factor. Tries OpenWeather if a key is present, else
// falls back to the deterministic simulation above.
export async function getWeather(locationId, dateStr) {
  const loc = getLocation(locationId);
  const key = process.env.NEXT_PUBLIC_OPENWEATHER_KEY;

  if (key && loc) {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${loc.lat}&lon=${loc.lon}&appid=${key}&units=metric`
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
      /* fall through to simulation */
    }
  }
  return simWeather(locationId, dateStr);
}

// Season factor — harvest peak means many farmers need transport.
export function seasonFactor(cropId, date = new Date()) {
  const crop = getCrop(cropId);
  if (!crop) return { factor: 1.0, label: "সাধারণ মৌসুম" };
  const m = date.getMonth();
  if (crop.peakMonths.includes(m)) return { factor: 1.25, label: "ভরা মৌসুম (চাহিদা বেশি)" };
  const adj = crop.peakMonths.some((pm) => Math.abs(pm - m) === 1 || Math.abs(pm - m) === 11);
  if (adj) return { factor: 1.1, label: "মৌসুমের শুরু/শেষ" };
  return { factor: 1.0, label: "সাধারণ মৌসুম" };
}

// Day factor — Friday/Saturday (BD weekend) + market-day rush.
export function dayFactor(date = new Date()) {
  const d = date.getDay(); // 0 Sun … 5 Fri, 6 Sat
  if (d === 5) return { factor: 1.15, label: "শুক্রবার (হাট-বার)" };
  if (d === 6) return { factor: 1.1, label: "শনিবার (সপ্তাহান্ত)" };
  if (d === 2) return { factor: 1.05, label: "হাট-বার" };
  return { factor: 1.0, label: "স্বাভাবিক দিন" };
}

// Demand factor — Uber-style surge from demand ÷ supply.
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
  if (multiplier >= 1.6) return { label: "উচ্চ চাহিদা", color: "#dc2626", key: "high" };
  if (multiplier >= 1.2) return { label: "মাঝারি চাহিদা", color: "#d97706", key: "mid" };
  return { label: "স্বাভাবিক দাম", color: "#16a34a", key: "low" };
}

// ── Main fare computation ──
// ctx: { weatherFactor, weatherLabel, cropId, date, activeRequests, availableDrivers }
export function computeFare(originId, destId, vehicleId, qtyKg, ctx = {}) {
  const origin = getLocation(originId);
  const dest = getLocation(destId);
  const vehicle = getVehicle(vehicleId);
  if (!origin || !dest || !vehicle) return null;

  const date = ctx.date ? new Date(ctx.date) : new Date();
  const dist = Math.round(distanceKm(origin, dest));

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
    breakdown: {
      baseFare: vehicle.baseFare,
      distanceCost,
      weightSurcharge,
    },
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
