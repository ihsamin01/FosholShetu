"use client";
// ─────────────────────────────────────────────────────────────
//  Lightweight localStorage data store with pub/sub so React
//  components re-render on change. (MVP backend — swappable for
//  Supabase later without touching the UI.)
// ─────────────────────────────────────────────────────────────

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

export function signup({ name, phone, password, role, locationId }) {
  const existing = read("users").find((u) => u.phone === phone);
  if (existing) throw new Error("এই মোবাইল নম্বরে একটি অ্যাকাউন্ট আছে");
  const user = db.add("users", {
    name,
    phone,
    password,
    role,
    locationId,
    rating: 0,
    ratingCount: 0,
  });
  localStorage.setItem(SESSION, user.id);
  notify();
  return user;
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
  if (localStorage.getItem(PREFIX + "seeded") === "3") return;

  const demoDrivers = [
    { name: "করিম উদ্দিন", phone: "01710000001", locationId: "jhikargachha", vehicle: "truck", plate: "যশোর-ট-১১-১২৩৪" },
    { name: "রফিকুল ইসলাম", phone: "01710000002", locationId: "chaugachha", vehicle: "pickup", plate: "যশোর-প-১২-৫৬৭৮" },
    { name: "সবুজ মিয়া", phone: "01710000003", locationId: "manirampur", vehicle: "covered_van", plate: "যশোর-ভ-১৩-৯০১২" },
    { name: "জাহাঙ্গীর আলম", phone: "01710000004", locationId: "jashore", vehicle: "truck", plate: "খুলনা-ট-১৪-৩৪৫৬" },
    { name: "বেলাল হোসেন", phone: "01710000005", locationId: "sharsha", vehicle: "pickup", plate: "যশোর-প-১৫-৭৮৯০" },
    { name: "নূর মোহাম্মদ", phone: "01710000006", locationId: "keshabpur", vehicle: "covered_van", plate: "খুলনা-ভ-১৬-২৩৪৫" },
  ];

  demoDrivers.forEach((d) => {
    if (read("users").find((u) => u.phone === d.phone)) return;
    const user = db.add("users", {
      name: d.name,
      phone: d.phone,
      password: "1234",
      role: "driver",
      locationId: d.locationId,
      rating: 4 + Math.round(Math.random() * 10) / 10,
      ratingCount: 5 + Math.floor(Math.random() * 40),
    });
    db.add("vehicles", {
      driverId: user.id,
      type: d.vehicle,
      locationId: d.locationId,
      plate: d.plate,
      available: true,
    });
  });

  // Seed a few backhaul (return-trip) offers so the market isn't empty
  if (read("returnOffers").length === 0) {
    const demoReturns = [
      { fromId: "dhaka", toId: "chaugachha", vehicleType: "covered_van", fare: 4200, driverName: "সবুজ মিয়া" },
      { fromId: "khulna", toId: "manirampur", vehicleType: "truck", fare: 2600, driverName: "জাহাঙ্গীর আলম" },
      { fromId: "jashore", toId: "sharsha", vehicleType: "pickup", fare: 980, driverName: "বেলাল হোসেন" },
    ];
    demoReturns.forEach((r) => {
      const drv = read("users").find((u) => u.name === r.driverName);
      db.add("returnOffers", {
        driverId: drv?.id || null,
        driverName: r.driverName,
        fromId: r.fromId,
        toId: r.toId,
        vehicleType: r.vehicleType,
        fare: r.fare,
      });
    });
  }

  localStorage.setItem(PREFIX + "seeded", "3");
  notify();
}
