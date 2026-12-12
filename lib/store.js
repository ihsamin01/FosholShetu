"use client";
// ─────────────────────────────────────────────────────────────
//  Data store with two backends behind ONE synchronous read API:
//
//   • Supabase (when NEXT_PUBLIC_SUPABASE_* are set): an in-memory
//     cache is hydrated from Supabase and kept live by Realtime, so
//     a driver registering in one place shows up for a farmer on
//     another device instantly. Writes use client-generated string
//     ids, so db.add() can still return the row synchronously while
//     the insert travels to the server.
//   • localStorage (fallback): original single-device behaviour, so
//     the demo runs even before the backend is configured.
//
//  Auth functions are async (they may hit the network); every page
//  awaits them. Reads (db.find/get/all) stay synchronous.
// ─────────────────────────────────────────────────────────────

import { localDate } from "./date";
import { computeFare } from "./pricing";
import { getCity } from "./data";
import { supabase, hasSupabase } from "./supabaseClient";

const PREFIX = "fs_";
const SESSION = PREFIX + "session";

// Collection name (used throughout the UI) → Supabase table name.
const COLLS = {
  users: "users",
  vehicles: "vehicles",
  batches: "batches",
  trips: "trips",
  returnOffers: "return_offers",
  messages: "messages",
};

// In-memory cache (Supabase mode only).
const cache = {};
Object.keys(COLLS).forEach((c) => (cache[c] = []));

// ── pub/sub so React re-renders on change ──
const listeners = new Set();
function notify() {
  listeners.forEach((l) => l());
}
export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function uid() {
  return (
    Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 7)
  );
}

// ── row ↔ Supabase (generic {id, created_at, data jsonb}) ──
function toDb(row) {
  const { id, createdAt, ...rest } = row;
  return { id, created_at: createdAt ?? Date.now(), data: rest };
}
function fromDb(r) {
  return { id: r.id, createdAt: r.created_at, ...(r.data || {}) };
}

function upsertCache(coll, row) {
  const arr = cache[coll] || [];
  const i = arr.findIndex((r) => r.id === row.id);
  cache[coll] = i >= 0 ? arr.map((r) => (r.id === row.id ? row : r)) : [...arr, row];
}

// ── low-level read/write (branches on backend) ──
function read(coll) {
  if (hasSupabase) return cache[coll] ? [...cache[coll]] : [];
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(PREFIX + coll) || "[]");
  } catch {
    return [];
  }
}
function write(coll, arr) {
  if (hasSupabase) {
    cache[coll] = arr;
    notify();
    return;
  }
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFIX + coll, JSON.stringify(arr));
  notify();
}

export const db = {
  all: read,
  set: write,
  add(coll, obj) {
    const row = { id: uid(), createdAt: Date.now(), ...obj };
    if (hasSupabase) {
      upsertCache(coll, row);
      notify();
      const table = COLLS[coll];
      if (table)
        supabase
          .from(table)
          .insert(toDb(row))
          .then(({ error }) => error && console.error("insert", coll, error.message));
      return row;
    }
    const arr = read(coll);
    arr.push(row);
    write(coll, arr);
    return row;
  },
  update(coll, id, patch) {
    if (hasSupabase) {
      const cur = (cache[coll] || []).find((r) => r.id === id);
      if (!cur) return null;
      const updated = { ...cur, ...patch };
      upsertCache(coll, updated);
      notify();
      const table = COLLS[coll];
      if (table)
        supabase
          .from(table)
          .update(toDb(updated))
          .eq("id", id)
          .then(({ error }) => error && console.error("update", coll, error.message));
      return updated;
    }
    const arr = read(coll);
    const i = arr.findIndex((r) => r.id === id);
    if (i >= 0) {
      arr[i] = { ...arr[i], ...patch };
      write(coll, arr);
      return arr[i];
    }
    return null;
  },
  remove(coll, id) {
    if (hasSupabase) {
      cache[coll] = (cache[coll] || []).filter((r) => r.id !== id);
      notify();
      const table = COLLS[coll];
      if (table)
        supabase
          .from(table)
          .delete()
          .eq("id", id)
          .then(({ error }) => error && console.error("delete", coll, error.message));
      return;
    }
    write(
      coll,
      read(coll).filter((r) => r.id !== id)
    );
  },
  find(coll, pred) {
    return read(coll).filter(pred);
  },
  get(coll, id) {
    return read(coll).find((r) => r.id === id);
  },
};

// ── Session (per device) ──
function setSession(id) {
  try {
    localStorage.setItem(SESSION, id);
  } catch {
    /* ignore */
  }
}
export function currentUser() {
  if (typeof window === "undefined") return null;
  const id = localStorage.getItem(SESSION);
  return id ? db.get("users", id) : null;
}
export function logout() {
  try {
    localStorage.removeItem(SESSION);
  } catch {
    /* ignore */
  }
  notify();
}

// ── Auth (async: may hit the network) ──
export async function signup({ name, phone, password, role, location, nid, birthDate, vehicleType, plate }) {
  phone = String(phone || "").trim();
  nid = String(nid || "").trim();

  if (hasSupabase) {
    const { data: dupP } = await supabase
      .from("users").select("id").filter("data->>phone", "eq", phone).limit(1);
    if (dupP && dupP.length) throw new Error("এই মোবাইল নম্বরে ইতিমধ্যে একটি অ্যাকাউন্ট আছে");
    if (nid) {
      const { data: dupN } = await supabase
        .from("users").select("id").filter("data->>nid", "eq", nid).limit(1);
      if (dupN && dupN.length) throw new Error("এই NID দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট নিবন্ধিত আছে");
    }
    const user = {
      id: uid(), createdAt: Date.now(),
      name, phone, password, role,
      location: location || null, nid: nid || "", birthDate: birthDate || "",
      rating: 0, ratingCount: 0,
    };
    const { error } = await supabase.from("users").insert(toDb(user));
    if (error) {
      if (error.code === "23505") throw new Error("এই মোবাইল নম্বর বা NID দিয়ে ইতিমধ্যে অ্যাকাউন্ট আছে");
      throw new Error("সাইনআপ ব্যর্থ হয়েছে, আবার চেষ্টা করুন");
    }
    upsertCache("users", user);
    if (role === "driver" && vehicleType) {
      const veh = {
        id: uid(), createdAt: Date.now(),
        driverId: user.id, type: vehicleType,
        location: location || null, plate: plate || "", available: true,
      };
      const { error: ve } = await supabase.from("vehicles").insert(toDb(veh));
      if (!ve) upsertCache("vehicles", veh);
    }
    setSession(user.id);
    notify();
    return user;
  }

  // localStorage fallback
  const users = read("users");
  if (users.find((u) => String(u.phone || "").trim() === phone))
    throw new Error("এই মোবাইল নম্বরে ইতিমধ্যে একটি অ্যাকাউন্ট আছে");
  if (nid && users.find((u) => String(u.nid || "").trim() === nid))
    throw new Error("এই NID দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট নিবন্ধিত আছে");
  const user = db.add("users", {
    name, phone, password, role,
    location: location || null, nid: nid || "", birthDate: birthDate || "",
    rating: 0, ratingCount: 0,
  });
  if (role === "driver" && vehicleType) {
    db.add("vehicles", {
      driverId: user.id, type: vehicleType,
      location: location || null, plate: plate || "", available: true,
    });
  }
  setSession(user.id);
  notify();
  return user;
}

export async function login({ phone, password }) {
  phone = String(phone || "").trim();
  if (hasSupabase) {
    const { data } = await supabase
      .from("users").select("*").filter("data->>phone", "eq", phone).limit(1);
    const u = data && data[0] ? fromDb(data[0]) : null;
    if (!u) throw new Error("অ্যাকাউন্ট খুঁজে পাওয়া যায়নি");
    if (u.password !== password) throw new Error("পাসওয়ার্ড ভুল হয়েছে");
    upsertCache("users", u);
    setSession(u.id);
    notify();
    return u;
  }
  const user = read("users").find((u) => u.phone === phone);
  if (!user) throw new Error("অ্যাকাউন্ট খুঁজে পাওয়া যায়নি");
  if (user.password !== password) throw new Error("পাসওয়ার্ড ভুল হয়েছে");
  setSession(user.id);
  notify();
  return user;
}

// ── Password recovery (NID last-4 + birth date; no SMS/OTP needed) ──
export async function findByPhone(phone) {
  phone = String(phone || "").trim();
  if (hasSupabase) {
    const { data } = await supabase
      .from("users").select("*").filter("data->>phone", "eq", phone).limit(1);
    return data && data[0] ? fromDb(data[0]) : null;
  }
  return read("users").find((u) => u.phone === phone) || null;
}

export async function verifyRecovery(phone, nidLast4, birthDate) {
  const u = await findByPhone(phone);
  if (!u) return { ok: false, error: "এই নম্বরে কোনো অ্যাকাউন্ট নেই" };
  if (!u.nid || !u.birthDate)
    return { ok: false, error: "এই অ্যাকাউন্টে পুনরুদ্ধারের তথ্য নেই" };
  if (String(u.nid).slice(-4) !== String(nidLast4).trim() || u.birthDate !== birthDate)
    return { ok: false, error: "NID বা জন্মতারিখ মিলছে না" };
  return { ok: true, userId: u.id };
}

export async function setPassword(userId, newPassword) {
  if (hasSupabase) {
    const { data } = await supabase.from("users").select("*").eq("id", userId).limit(1);
    const u = data && data[0] ? fromDb(data[0]) : null;
    if (!u) return;
    const updated = { ...u, password: newPassword };
    await supabase.from("users").update(toDb(updated)).eq("id", userId);
    upsertCache("users", updated);
    notify();
    return;
  }
  db.update("users", userId, { password: newPassword });
  notify();
}

// ── Startup: hydrate + realtime (Supabase) or seed (localStorage) ──
export async function initData() {
  if (hasSupabase) {
    try {
      await hydrate();
    } catch (e) {
      console.error("hydrate failed:", e);
    }
    try {
      await seedSupabase();
    } catch (e) {
      console.error("seed failed:", e);
    }
    try {
      startRealtime();
    } catch (e) {
      console.error("realtime failed:", e);
    }
  } else {
    seedDemo();
  }
}

async function hydrate() {
  await Promise.all(
    Object.entries(COLLS).map(async ([coll, table]) => {
      const { data, error } = await supabase.from(table).select("*");
      if (!error && data) cache[coll] = data.map(fromDb);
    })
  );
  notify();
}

let realtimeStarted = false;
function startRealtime() {
  if (realtimeStarted || !hasSupabase) return;
  realtimeStarted = true;
  Object.entries(COLLS).forEach(([coll, table]) => {
    supabase
      .channel("rt-" + table)
      .on("postgres_changes", { event: "*", schema: "public", table }, (payload) => {
        const arr = cache[coll] || [];
        if (payload.eventType === "DELETE") {
          cache[coll] = arr.filter((r) => r.id !== payload.old?.id);
        } else {
          const row = fromDb(payload.new);
          const i = arr.findIndex((r) => r.id === row.id);
          cache[coll] = i >= 0 ? arr.map((r) => (r.id === row.id ? row : r)) : [...arr, row];
        }
        notify();
      })
      .subscribe();
  });
}

// ── Demo seed (shared by both backends via build helpers below) ──
function demoData() {
  const drivers = [
    { id: "seed_drv_1", name: "করিম উদ্দিন", phone: "01710000001", loc: { lat: 23.1, lon: 89.15, label: "ঝিকরগাছা, যশোর" }, vehicle: "truck", plate: "যশোর-ট-১১-১২৩৪", nid: "1990123456789", birthDate: "1990-05-12" },
    { id: "seed_drv_2", name: "রফিকুল ইসলাম", phone: "01710000002", loc: { lat: 23.26, lon: 89.02, label: "চৌগাছা, যশোর" }, vehicle: "pickup", plate: "যশোর-প-১২-৫৬৭৮", nid: "1988234567890", birthDate: "1988-08-20" },
    { id: "seed_drv_3", name: "সবুজ মিয়া", phone: "01710000003", loc: { lat: 22.94, lon: 89.3, label: "মণিরামপুর, যশোর" }, vehicle: "covered_van", plate: "যশোর-ভ-১৩-৯০১২", nid: "1992345678901", birthDate: "1992-02-03" },
    { id: "seed_drv_4", name: "জাহাঙ্গীর আলম", phone: "01710000004", loc: { lat: 23.1664, lon: 89.2082, label: "যশোর সদর, যশোর" }, vehicle: "truck", plate: "খুলনা-ট-১৪-৩৪৫৬", nid: "1985456789012", birthDate: "1985-11-30" },
    { id: "seed_drv_5", name: "বেলাল হোসেন", phone: "01710000005", loc: { lat: 23.02, lon: 88.98, label: "শার্শা, যশোর" }, vehicle: "pickup", plate: "যশোর-প-১৫-৭৮৯০", nid: "1995567890123", birthDate: "1995-07-15" },
    { id: "seed_drv_6", name: "নূর মোহাম্মদ", phone: "01710000006", loc: { lat: 22.9, lon: 89.22, label: "কেশবপুর, যশোর" }, vehicle: "covered_van", plate: "খুলনা-ভ-১৬-২৩৪৫", nid: "1991678901234", birthDate: "1991-09-25" },
    { id: "seed_drv_7", name: "মোস্তফা কামাল", phone: "01710000007", loc: { lat: 23.05, lon: 89.12, label: "বাঘারপাড়া, যশোর" }, vehicle: "mini_truck", plate: "যশোর-ম-১৭-৪৫৬৭", nid: "1989789012345", birthDate: "1989-04-08" },
    { id: "seed_drv_8", name: "আনোয়ার হোসেন", phone: "01710000008", loc: { lat: 23.12, lon: 89.18, label: "ঝিকরগাছা, যশোর" }, vehicle: "tractor_trolley", plate: "যশোর-ট্র-১৮-৮৯০১", nid: "1993890123456", birthDate: "1993-12-01" },
  ];
  const farmerLoc = { lat: 23.1, lon: 89.15, label: "ঝিকরগাছা, যশোর" };
  const reqs = [
    { id: "seed_trip_1", vehicleType: "truck", cropId: "rice", qtyKg: 4000, destId: "dhaka" },
    { id: "seed_trip_2", vehicleType: "pickup", cropId: "tomato", qtyKg: 800, destId: "khulna" },
    { id: "seed_trip_3", vehicleType: "covered_van", cropId: "chili", qtyKg: 500, destId: "chattogram" },
    { id: "seed_trip_4", vehicleType: "mini_truck", cropId: "potato", qtyKg: 1800, destId: "jashore" },
    { id: "seed_trip_5", vehicleType: "tractor_trolley", cropId: "cauliflower", qtyKg: 900, destId: "khulna" },
  ];
  const returns = [
    { id: "seed_ro_1", fromLabel: "ঢাকা", toLabel: "চৌগাছা, যশোর", vehicleType: "covered_van", fare: 4200, driverId: "seed_drv_3", driverName: "সবুজ মিয়া" },
    { id: "seed_ro_2", fromLabel: "খুলনা", toLabel: "মণিরামপুর, যশোর", vehicleType: "truck", fare: 2600, driverId: "seed_drv_4", driverName: "জাহাঙ্গীর আলম" },
    { id: "seed_ro_3", fromLabel: "যশোর", toLabel: "শার্শা, যশোর", vehicleType: "pickup", fare: 980, driverId: "seed_drv_5", driverName: "বেলাল হোসেন" },
  ];
  return { drivers, farmerLoc, reqs, returns };
}

function buildTrip(r, farmerId, origin) {
  const city = getCity(r.destId);
  if (!city) return null;
  const f = computeFare(origin, { lat: city.lat, lon: city.lon }, r.vehicleType, r.qtyKg, {
    weatherFactor: 1, cropId: r.cropId, date: localDate(), activeRequests: 2, availableDrivers: 3,
  });
  if (!f) return null;
  return {
    batchId: null, farmerId, cropId: r.cropId,
    originLat: origin.lat, originLon: origin.lon, originLabel: origin.label,
    destId: city.id, destLabel: city.name, vehicleId: r.vehicleType, qtyKg: r.qtyKg,
    multiplier: f.multiplier, distanceKm: f.distanceKm,
    routeCost: f.breakdown.baseFare + f.breakdown.distanceCost,
    weightCost: f.breakdown.weightSurcharge,
    scheduledDate: localDate(), status: "requested", driverId: null, fare: f.fare, poolId: null,
  };
}

// Seed Supabase once (idempotent: fixed ids + ignoreDuplicates).
async function seedSupabase() {
  if ((cache.users || []).length > 0) return; // already has data
  const { drivers, farmerLoc, reqs, returns } = demoData();
  const now = Date.now();

  const userRows = drivers.map((d, i) => ({
    id: d.id, createdAt: now + i,
    name: d.name, phone: d.phone, password: "1234", role: "driver",
    location: d.loc, nid: d.nid, birthDate: d.birthDate,
    rating: 4.5, ratingCount: 12 + i,
  }));
  const farmer = {
    id: "seed_farmer", createdAt: now, name: "আব্দুল হালিম", phone: "01710000010",
    password: "1234", role: "farmer", location: farmerLoc,
    nid: "1982789012345", birthDate: "1982-03-17", rating: 0, ratingCount: 0,
  };
  userRows.push(farmer);

  const vehicleRows = drivers.map((d, i) => ({
    id: "seed_veh_" + (i + 1), createdAt: now + i,
    driverId: d.id, type: d.vehicle, location: d.loc, plate: d.plate, available: true,
  }));

  const batchRows = [{
    id: "seed_batch_1", createdAt: now, farmerId: farmer.id, cropId: "tomato", qtyKg: 2000,
    originLat: farmerLoc.lat, originLon: farmerLoc.lon, originLabel: farmerLoc.label,
    harvestDate: localDate(), note: "",
  }];

  const tripRows = reqs
    .map((r) => {
      const t = buildTrip(r, farmer.id, farmerLoc);
      return t ? { id: r.id, createdAt: now, ...t } : null;
    })
    .filter(Boolean);

  const returnRows = returns.map((r) => ({
    id: r.id, createdAt: now,
    driverId: r.driverId, driverName: r.driverName,
    fromLabel: r.fromLabel, toLabel: r.toLabel, vehicleType: r.vehicleType, fare: r.fare,
  }));

  const puts = async (coll, rows) => {
    if (!rows.length) return;
    const { error } = await supabase
      .from(COLLS[coll])
      .upsert(rows.map(toDb), { onConflict: "id", ignoreDuplicates: true });
    if (!error) rows.forEach((r) => upsertCache(coll, r));
    else console.error("seed", coll, error.message);
  };

  await puts("users", userRows);
  await puts("vehicles", vehicleRows);
  await puts("batches", batchRows);
  await puts("trips", tripRows);
  await puts("returnOffers", returnRows);
  notify();
}

// ── localStorage demo seed (fallback mode) ──
export function seedDemo() {
  if (hasSupabase) return;
  if (typeof window === "undefined") return;
  if (localStorage.getItem(PREFIX + "seeded") === "8") return;

  const { drivers, farmerLoc, reqs, returns } = demoData();

  drivers.forEach((d) => {
    if (read("users").find((u) => u.phone === d.phone)) return;
    const user = db.add("users", {
      name: d.name, phone: d.phone, password: "1234", role: "driver",
      location: d.loc, nid: d.nid, birthDate: d.birthDate,
      rating: 4 + Math.round(Math.random() * 10) / 10,
      ratingCount: 5 + Math.floor(Math.random() * 40),
    });
    db.add("vehicles", {
      driverId: user.id, type: d.vehicle, location: d.loc, plate: d.plate, available: true,
    });
  });

  let farmer = read("users").find((u) => u.phone === "01710000010");
  if (!farmer) {
    farmer = db.add("users", {
      name: "আব্দুল হালিম", phone: "01710000010", password: "1234", role: "farmer",
      location: farmerLoc, nid: "1982789012345", birthDate: "1982-03-17",
      rating: 0, ratingCount: 0,
    });
    db.add("batches", {
      farmerId: farmer.id, cropId: "tomato", qtyKg: 2000,
      originLat: farmerLoc.lat, originLon: farmerLoc.lon, originLabel: farmerLoc.label,
      harvestDate: localDate(), note: "",
    });
  }

  if (
    farmer &&
    read("trips").filter((t) => t.farmerId === farmer.id && t.status === "requested").length === 0
  ) {
    reqs.forEach((r) => {
      const t = buildTrip(r, farmer.id, farmerLoc);
      if (t) db.add("trips", t);
    });
  }

  if (read("returnOffers").length === 0) {
    returns.forEach((r) => {
      db.add("returnOffers", {
        driverId: read("users").find((u) => u.name === r.driverName)?.id || null,
        driverName: r.driverName, fromLabel: r.fromLabel, toLabel: r.toLabel,
        vehicleType: r.vehicleType, fare: r.fare,
      });
    });
  }

  localStorage.setItem(PREFIX + "seeded", "8");
  notify();
}
