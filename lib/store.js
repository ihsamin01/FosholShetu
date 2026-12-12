"use client";
// ─────────────────────────────────────────────────────────────
//  Lightweight localStorage data store with pub/sub so React
//  components re-render on change. (MVP backend — swappable for
//  Supabase later without touching the UI.)
// ─────────────────────────────────────────────────────────────

import { localDate } from "./date";
import { computeFare } from "./pricing";
import { getCity } from "./data";

const PREFIX = "fs_";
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

function read(coll) {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(PREFIX + coll) || "[]");
  } catch {
    return [];
  }
}
function write(coll, arr) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PREFIX + coll, JSON.stringify(arr));
  notify();
}

export const db = {
  all: read,
  set: write,
  add(coll, obj) {
    const arr = read(coll);
    const row = { id: uid(), createdAt: Date.now(), ...obj };
    arr.push(row);
    write(coll, arr);
    return row;
  },
  update(coll, id, patch) {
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

// ── Auth ──
const SESSION = PREFIX + "session";

export function signup({ name, phone, password, role, location, nid, birthDate, vehicleType, plate }) {
  const users = read("users");
  phone = String(phone || "").trim();
  nid = String(nid || "").trim();
  if (users.find((u) => String(u.phone || "").trim() === phone))
    throw new Error("এই মোবাইল নম্বরে ইতিমধ্যে একটি অ্যাকাউন্ট আছে");
  if (nid && users.find((u) => String(u.nid || "").trim() === nid))
    throw new Error("এই NID দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট নিবন্ধিত আছে");
  const user = db.add("users", {
    name,
    phone,
    password,
    role,
    location: location || null,
    nid: nid || "",
    birthDate: birthDate || "",
    rating: 0,
    ratingCount: 0,
  });
  if (role === "driver" && vehicleType) {
    db.add("vehicles", {
      driverId: user.id,
      type: vehicleType,
      location: location || null,
      plate: plate || "",
      available: true,
    });
  }
  localStorage.setItem(SESSION, user.id);
  notify();
  return user;
}

// ── Password recovery (NID last-4 + birth date; OTP would need SMS/premium) ──
export function findByPhone(phone) {
  return read("users").find((u) => u.phone === phone) || null;
}

export function verifyRecovery(phone, nidLast4, birthDate) {
  const u = findByPhone(phone);
  if (!u) return { ok: false, error: "এই নম্বরে কোনো অ্যাকাউন্ট নেই" };
  if (!u.nid || !u.birthDate)
    return { ok: false, error: "এই অ্যাকাউন্টে পুনরুদ্ধারের তথ্য নেই" };
  if (String(u.nid).slice(-4) !== String(nidLast4).trim() || u.birthDate !== birthDate)
    return { ok: false, error: "NID বা জন্মতারিখ মিলছে না" };
  return { ok: true, userId: u.id };
}

export function setPassword(userId, newPassword) {
  db.update("users", userId, { password: newPassword });
  notify();
}

export function login({ phone, password }) {
  const user = read("users").find((u) => u.phone === phone);
  if (!user) throw new Error("অ্যাকাউন্ট খুঁজে পাওয়া যায়নি");
  if (user.password !== password) throw new Error("পাসওয়ার্ড ভুল হয়েছে");
  localStorage.setItem(SESSION, user.id);
  notify();
  return user;
}

export function logout() {
  localStorage.removeItem(SESSION);
  notify();
}

export function currentUser() {
  if (typeof window === "undefined") return null;
  const id = localStorage.getItem(SESSION);
  return id ? db.get("users", id) : null;
}

// ── Seed demo drivers so matching works out of the box ──
export function seedDemo() {
  if (typeof window === "undefined") return;
  if (localStorage.getItem(PREFIX + "seeded") === "8") return;

  const demoDrivers = [
    { name: "করিম উদ্দিন", phone: "01710000001", loc: { lat: 23.1, lon: 89.15, label: "ঝিকরগাছা, যশোর" }, vehicle: "truck", plate: "যশোর-ট-১১-১২৩৪", nid: "1990123456789", birthDate: "1990-05-12" },
    { name: "রফিকুল ইসলাম", phone: "01710000002", loc: { lat: 23.26, lon: 89.02, label: "চৌগাছা, যশোর" }, vehicle: "pickup", plate: "যশোর-প-১২-৫৬৭৮", nid: "1988234567890", birthDate: "1988-08-20" },
    { name: "সবুজ মিয়া", phone: "01710000003", loc: { lat: 22.94, lon: 89.3, label: "মণিরামপুর, যশোর" }, vehicle: "covered_van", plate: "যশোর-ভ-১৩-৯০১২", nid: "1992345678901", birthDate: "1992-02-03" },
    { name: "জাহাঙ্গীর আলম", phone: "01710000004", loc: { lat: 23.1664, lon: 89.2082, label: "যশোর সদর, যশোর" }, vehicle: "truck", plate: "খুলনা-ট-১৪-৩৪৫৬", nid: "1985456789012", birthDate: "1985-11-30" },
    { name: "বেলাল হোসেন", phone: "01710000005", loc: { lat: 23.02, lon: 88.98, label: "শার্শা, যশোর" }, vehicle: "pickup", plate: "যশোর-প-১৫-৭৮৯০", nid: "1995567890123", birthDate: "1995-07-15" },
    { name: "নূর মোহাম্মদ", phone: "01710000006", loc: { lat: 22.9, lon: 89.22, label: "কেশবপুর, যশোর" }, vehicle: "covered_van", plate: "খুলনা-ভ-১৬-২৩৪৫", nid: "1991678901234", birthDate: "1991-09-25" },
    { name: "মোস্তফা কামাল", phone: "01710000007", loc: { lat: 23.05, lon: 89.12, label: "বাঘারপাড়া, যশোর" }, vehicle: "mini_truck", plate: "যশোর-ম-১৭-৪৫৬৭", nid: "1989789012345", birthDate: "1989-04-08" },
    { name: "আনোয়ার হোসেন", phone: "01710000008", loc: { lat: 23.12, lon: 89.18, label: "ঝিকরগাছা, যশোর" }, vehicle: "tractor_trolley", plate: "যশোর-ট্র-১৮-৮৯০১", nid: "1993890123456", birthDate: "1993-12-01" },
  ];

  demoDrivers.forEach((d) => {
    if (read("users").find((u) => u.phone === d.phone)) return;
    const user = db.add("users", {
      name: d.name,
      phone: d.phone,
      password: "1234",
      role: "driver",
      location: d.loc,
      nid: d.nid,
      birthDate: d.birthDate,
      rating: 4 + Math.round(Math.random() * 10) / 10,
      ratingCount: 5 + Math.floor(Math.random() * 40),
    });
    db.add("vehicles", {
      driverId: user.id,
      type: d.vehicle,
      location: d.loc,
      plate: d.plate,
      available: true,
    });
  });

  // Demo farmer with one ready batch, so the farmer flow can be tried without signing up
  if (!read("users").find((u) => u.phone === "01710000010")) {
    const loc = { lat: 23.1, lon: 89.15, label: "ঝিকরগাছা, যশোর" };
    const farmer = db.add("users", {
      name: "আব্দুল হালিম",
      phone: "01710000010",
      password: "1234",
      role: "farmer",
      location: loc,
      nid: "1982789012345",
      birthDate: "1982-03-17",
      rating: 0,
      ratingCount: 0,
    });
    db.add("batches", {
      farmerId: farmer.id,
      cropId: "tomato",
      qtyKg: 2000,
      originLat: loc.lat,
      originLon: loc.lon,
      originLabel: loc.label,
      harvestDate: localDate(),
      note: "",
    });
  }

  // Demo open requests (one per vehicle type) so a driver sees incoming work
  const reqFarmer = read("users").find((u) => u.phone === "01710000010");
  if (
    reqFarmer &&
    read("trips").filter((t) => t.farmerId === reqFarmer.id && t.status === "requested").length === 0
  ) {
    const origin = { lat: 23.1, lon: 89.15, label: "ঝিকরগাছা, যশোর" };
    const demoReqs = [
      { vehicleType: "truck", cropId: "rice", qtyKg: 4000, destId: "dhaka" },
      { vehicleType: "pickup", cropId: "tomato", qtyKg: 800, destId: "khulna" },
      { vehicleType: "covered_van", cropId: "chili", qtyKg: 500, destId: "chattogram" },
      { vehicleType: "mini_truck", cropId: "potato", qtyKg: 1800, destId: "jashore" },
      { vehicleType: "tractor_trolley", cropId: "cauliflower", qtyKg: 900, destId: "khulna" },
    ];
    demoReqs.forEach((r) => {
      const city = getCity(r.destId);
      if (!city) return;
      const f = computeFare(origin, { lat: city.lat, lon: city.lon }, r.vehicleType, r.qtyKg, {
        weatherFactor: 1,
        cropId: r.cropId,
        date: localDate(),
        activeRequests: 2,
        availableDrivers: 3,
      });
      if (!f) return;
      db.add("trips", {
        batchId: null,
        farmerId: reqFarmer.id,
        cropId: r.cropId,
        originLat: origin.lat,
        originLon: origin.lon,
        originLabel: origin.label,
        destId: city.id,
        destLabel: city.name,
        vehicleId: r.vehicleType,
        qtyKg: r.qtyKg,
        multiplier: f.multiplier,
        distanceKm: f.distanceKm,
        routeCost: f.breakdown.baseFare + f.breakdown.distanceCost,
        weightCost: f.breakdown.weightSurcharge,
        scheduledDate: localDate(),
        status: "requested",
        driverId: null,
        fare: f.fare,
        poolId: null,
      });
    });
  }

  // Seed a few backhaul (return-trip) offers so the market isn't empty
  if (read("returnOffers").length === 0) {
    const demoReturns = [
      { fromLabel: "ঢাকা", toLabel: "চৌগাছা, যশোর", vehicleType: "covered_van", fare: 4200, driverName: "সবুজ মিয়া" },
      { fromLabel: "খুলনা", toLabel: "মণিরামপুর, যশোর", vehicleType: "truck", fare: 2600, driverName: "জাহাঙ্গীর আলম" },
      { fromLabel: "যশোর", toLabel: "শার্শা, যশোর", vehicleType: "pickup", fare: 980, driverName: "বেলাল হোসেন" },
    ];
    demoReturns.forEach((r) => {
      const drv = read("users").find((u) => u.name === r.driverName);
      db.add("returnOffers", {
        driverId: drv?.id || null,
        driverName: r.driverName,
        fromLabel: r.fromLabel,
        toLabel: r.toLabel,
        vehicleType: r.vehicleType,
        fare: r.fare,
      });
    });
  }

  localStorage.setItem(PREFIX + "seeded", "8");
  notify();
}
