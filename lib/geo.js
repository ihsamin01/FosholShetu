"use client";
// ─────────────────────────────────────────────────────────────
//  Bangladesh administrative hierarchy loader.
//  Division → District → Upazila → Union (all with lat/lon).
//  Data lazy-loaded from /public/bd-geo.json and cached.
// ─────────────────────────────────────────────────────────────

let cache = null;
let loading = null;

export async function loadGeo() {
  if (cache) return cache;
  if (loading) return loading;
  loading = fetch("/bd-geo.json")
    .then((r) => r.json())
    .then((raw) => {
      const top = (a) => ({ id: a[0], bn: a[1], en: a[2], lat: a[3], lon: a[4] });
      const sub = (a) => ({ id: a[0], p: a[1], bn: a[2], en: a[3], lat: a[4], lon: a[5] });
      cache = {
        div: raw.div.map(top),
        dis: raw.dis.map(sub),
        upz: raw.upz.map(sub),
        uni: raw.uni.map(sub),
      };
      return cache;
    });
  return loading;
}

// Filter a level's rows by parent id and a search query (Bangla or English).
export function filterLevel(rows, parentId, q) {
  const qq = (q || "").trim();
  const low = qq.toLowerCase();
  return rows.filter(
    (x) =>
      (parentId == null || x.p === parentId) &&
      (!qq || x.bn.includes(qq) || x.en.toLowerCase().includes(low))
  );
}

export function byId(rows, id) {
  return rows.find((x) => x.id === id) || null;
}

// Build a readable Bangla address label from the selected parts.
export function buildLabel({ village, union, upazila, district }) {
  const parts = [];
  if (village) parts.push(`${village} গ্রাম`);
  if (union) parts.push(`${union} ইউনিয়ন`);
  if (upazila) parts.push(`${upazila} উপজেলা`);
  if (district) parts.push(`${district} জেলা`);
  return parts.join(", ");
}
