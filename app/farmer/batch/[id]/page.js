"use client";
import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import { useApp } from "@/app/providers";
import { db, uid } from "@/lib/store";
import { DEST_CITIES, VEHICLES, getCrop, getCity, getVehicle } from "@/lib/data";
import { computeFare, getWeather, simWeather } from "@/lib/pricing";
import { cityPrice, localPrice, netReturn } from "@/lib/market";

const taka = (n) => `${n < 0 ? "−" : ""}৳${Math.abs(n).toLocaleString("bn-BD")}`;

function marketStats(vehicleType) {
  const availableDrivers = db.find("vehicles", (v) => v.available && v.type === vehicleType).length;
  const activeRequests = db.find("trips", (t) => t.status === "requested" && t.vehicleId === vehicleType).length;
  return { availableDrivers, activeRequests };
}

function BatchDetail({ id }) {
  const router = useRouter();
  const { user, tick } = useApp();
  const today = new Date().toISOString().slice(0, 10);

  const batch = db.get("batches", id);
  const [vehicleId, setVehicleId] = useState("truck");
  const [date, setDate] = useState(today);
  const [weather, setWeather] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [forecastCity, setForecastCity] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!batch) return;
    let ok = true;
    getWeather({ lat: batch.originLat, lon: batch.originLon }, date).then((w) => ok && setWeather(w));
    return () => { ok = false; };
  }, [batch?.originLat, batch?.originLon, date]);

  const stats = useMemo(() => marketStats(vehicleId), [vehicleId, tick]);

  if (!batch) {
    return <div className="p-10 text-center text-green-700">চালান খুঁজে পাওয়া যায়নি।</div>;
  }
  if (batch.farmerId !== user.id) {
    return <div className="p-10 text-center text-green-700">এই চালান আপনার নয়।</div>;
  }

  const crop = getCrop(batch.cropId);
  const origin = { lat: batch.originLat, lon: batch.originLon };
  const originLabel = batch.originLabel;
  const tooHeavy = batch.qtyKg > getVehicle(vehicleId).capacityKg;

  function fareFor(cityId, d = date, wFactor = weather?.factor ?? 1, wLabel = weather?.condition) {
    const city = getCity(cityId);
    return computeFare(origin, { lat: city.lat, lon: city.lon }, vehicleId, batch.qtyKg, {
      weatherFactor: wFactor,
      weatherLabel: wLabel,
      cropId: batch.cropId,
      date: d,
      activeRequests: stats.activeRequests,
      availableDrivers: stats.availableDrivers,
    });
  }

  function forecast(cityId) {
    const days = [];
    const seed = `${batch.originLat},${batch.originLon}`;
    for (let i = 0; i < 7; i++) {
      const dt = new Date();
      dt.setDate(dt.getDate() + i);
      const ds = dt.toISOString().slice(0, 10);
      const w = simWeather(seed, ds);
      const f = fareFor(cityId, ds, w.factor, w.condition);
      days.push({ ds, dt, fare: f.fare, weather: w });
    }
    const cheapest = Math.min(...days.map((d) => d.fare));
    return { days, cheapest };
  }

  function baseTrip(city, f) {
    return {
      batchId: batch.id,
      farmerId: user.id,
      cropId: batch.cropId,
      originLat: batch.originLat,
      originLon: batch.originLon,
      originLabel: batch.originLabel,
      destId: city.id,
      destLabel: city.name,
      vehicleId,
      qtyKg: batch.qtyKg,
      multiplier: f.multiplier,
      distanceKm: f.distanceKm,
      routeCost: f.breakdown.baseFare + f.breakdown.distanceCost,
      weightCost: f.breakdown.weightSurcharge,
      scheduledDate: date,
      status: "requested",
      driverId: null,
    };
  }

  function requestTransport(city) {
    const f = fareFor(city.id);
    db.add("trips", { ...baseTrip(city, f), fare: f.fare, poolId: null });
    setToast(`${city.name}-এর জন্য অনুরোধ পাঠানো হয়েছে! কাছের চালকদের জানানো হলো।`);
    setTimeout(() => router.push("/farmer"), 1400);
  }

  // Other open requests on the same route+date that can be pooled with.
  // Empty when the combined load would not fit in one vehicle.
  function poolable(cityId) {
    const mates = db.find(
      "trips",
      (t) =>
        t.status === "requested" &&
        t.originLabel === batch.originLabel &&
        t.destId === cityId &&
        t.vehicleId === vehicleId &&
        t.scheduledDate === date &&
        t.farmerId !== user.id
    );
    const load = mates.reduce((sum, t) => sum + t.qtyKg, batch.qtyKg);
    return load <= getVehicle(vehicleId).capacityKg ? mates : [];
  }

  function joinPool(city) {
    const f = fareFor(city.id);
    const others = poolable(city.id);
    const poolId = others.find((t) => t.poolId)?.poolId || uid();
    const members = others.length + 1;
    const routeCost = f.breakdown.baseFare + f.breakdown.distanceCost;

    // my trip
    db.add("trips", {
      ...baseTrip(city, f),
      fare: Math.round(((routeCost / members + f.breakdown.weightSurcharge) * f.multiplier) / 10) * 10,
      poolId,
    });
    // rebalance existing members
    others.forEach((t) => {
      const fare = Math.round(((routeCost / members + (t.weightCost || 0)) * (t.multiplier || 1)) / 10) * 10;
      db.update("trips", t.id, { poolId, fare });
    });

    setToast(`${members} জন কৃষক মিলে শেয়ার বুকিং! খরচ ভাগ হয়ে গেছে।`);
    setTimeout(() => router.push("/farmer"), 1600);
  }

  // Where does the farmer keep the most money? Best city first.
  const local = localPrice(batch.cropId);
  const localNet = netReturn(local, batch.qtyKg);
  const options = DEST_CITIES.map((city) => {
    const f = fareFor(city.id);
    const price = cityPrice(batch.cropId, city.id);
    return { city, f, price, net: netReturn(price, batch.qtyKg, f.fare) };
  }).sort((a, b) => b.net - a.net);
  const best = options[0];
  const cityWins = best.net > localNet;

  const dayName = (dt) => ["রবি", "সোম", "মঙ্গল", "বুধ", "বৃহঃ", "শুক্র", "শনি"][dt.getDay()];

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 fade-in">
      <button onClick={() => router.back()} className="text-green-600 text-sm mb-3">← ফিরে যান</button>

      {/* Batch header */}
      <div className="card p-5 mb-5">
        <div className="flex items-center gap-4">
          <div className="text-4xl">{crop?.emoji}</div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-green-900">{crop?.name} · {batch.qtyKg} কেজি</h1>
            <p className="text-sm text-green-700/70">📍 {originLabel} · তোলা হয়েছে {batch.harvestDate}</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card p-5 mb-5">
        <label className="label">যানবাহন নির্বাচন করুন</label>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {VEHICLES.map((v) => (
            <button key={v.id} onClick={() => setVehicleId(v.id)}
              disabled={batch.qtyKg > v.capacityKg}
              className={`rounded-xl py-3 border text-center transition disabled:opacity-40 disabled:cursor-not-allowed ${
                vehicleId === v.id ? "border-green-500 bg-green-50" : "border-green-100 bg-white"
              }`}>
              <div className="text-2xl">{v.emoji}</div>
              <div className="text-xs font-semibold text-green-800 mt-1">{v.name}</div>
              <div className="text-[10px] text-green-700/70">সর্বোচ্চ {v.capacityKg.toLocaleString("bn-BD")} কেজি</div>
            </button>
          ))}
        </div>

        <label className="label">যাত্রার তারিখ (আগাম বুকিং সম্ভব)</label>
        <input type="date" className="input" value={date} min={today}
          onChange={(e) => setDate(e.target.value)} />

        {/* Weather + market banner */}
        <div className="mt-4 grid sm:grid-cols-2 gap-2">
          <div className="rounded-xl bg-green-50 px-4 py-3 text-sm">
            <div className="text-green-700/70 text-xs">আবহাওয়া ({originLabel})</div>
            <div className="font-semibold text-green-900">
              {weather ? `${weather.condition} · ${weather.temp}°` : "…"}
              {weather && !weather.live && <span className="text-[10px] text-green-600/60"> (সিমুলেটেড)</span>}
            </div>
          </div>
          <div className="rounded-xl bg-green-100 px-4 py-3 text-sm">
            <div className="text-green-700/80 text-xs">বাজার চাহিদা</div>
            <div className="font-semibold text-green-900">
              {stats.activeRequests} অনুরোধ · {stats.availableDrivers} চালক প্রস্তুত
            </div>
          </div>
        </div>
      </div>

      {tooHeavy && (
        <p className="mb-5 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          এই চালান কোনো একটি গাড়িতে ধরবে না — ভাগ করে আলাদা চালান যোগ করুন।
        </p>
      )}

      {/* Best place to sell */}
      <div className="card p-5 mb-5 !bg-green-50 !border-green-200">
        <div className="text-sm text-green-700">💰 কোথায় বেচলে হাতে বেশি থাকবে?</div>
        <div className="flex items-end justify-between gap-3 mt-1">
          <div className="text-lg font-bold text-green-900">{cityWins ? best.city.name : "স্থানীয় হাট"}</div>
          <div className="text-2xl font-bold text-green-800">{taka(cityWins ? best.net : localNet)}</div>
        </div>
        <p className="text-sm text-green-800/80 mt-1">
          {cityWins
            ? `স্থানীয় হাটের (${taka(localNet)}) চেয়ে ${taka(best.net - localNet)} বেশি`
            : "নির্বাচিত গাড়ির ভাড়া দিয়ে শহরে নিলে কম থাকবে"}
        </p>
        <p className="text-xs text-green-700/70 mt-2">
          বিক্রির টাকা থেকে গাড়ি ভাড়া বাদ দিয়ে; চাষের খরচ ধরা হয়নি। বাজার দর নমুনা, লাইভ নয়।
        </p>
      </div>

      {/* Fare cards */}
      <h2 className="font-bold text-green-900 mb-3">কোন শহরে ভাড়া ও লাভ কত?</h2>
      <div className="space-y-3">
        {options.map(({ city, f, price, net }) => {
          const isOpen = expanded === city.id;
          const fc = forecastCity === city.id ? forecast(city.id) : null;
          return (
            <div key={city.id} className="card p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-green-900">{city.name}</div>
                  <div className="text-xs text-green-700/60">{f.distanceKm} কিমি · {getVehicle(vehicleId)?.name}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-green-800">৳{f.fare.toLocaleString("bn-BD")}</div>
                  <span className="chip text-[10px]" style={{ background: f.surge.color + "1a", color: f.surge.color }}>
                    {f.surge.label} · {f.multiplier}x
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 mt-2 text-sm">
                <span className="text-green-700/70">নমুনা দর {taka(price)}/কেজি</span>
                <span className="text-green-800">
                  হাতে থাকবে <b className={net < 0 ? "text-red-600" : "text-green-900"}>{taka(net)}</b>
                </span>
              </div>

              <div className="flex gap-2 mt-3 text-sm">
                <button onClick={() => setExpanded(isOpen ? null : city.id)}
                  className="btn-ghost !py-2 !px-3 flex-1">
                  {isOpen ? "বিস্তারিত লুকান" : "📊 ভাড়ার হিসাব"}
                </button>
                <button onClick={() => setForecastCity(fc ? null : city.id)}
                  className="btn-ghost !py-2 !px-3 flex-1">
                  📅 সেরা দিন
                </button>
                <button onClick={() => requestTransport(city)} disabled={tooHeavy}
                  className="btn-primary !py-2 !px-3 flex-1">অনুরোধ</button>
              </div>

              {/* Pooled booking */}
              {(() => {
                const mates = poolable(city.id);
                if (mates.length === 0) return null;
                const members = mates.length + 1;
                const routeCost = f.breakdown.baseFare + f.breakdown.distanceCost;
                const pooled = Math.round(((routeCost / members + f.breakdown.weightSurcharge) * f.multiplier) / 10) * 10;
                const saved = f.fare - pooled;
                return (
                  <div className="mt-3 rounded-xl bg-green-50 border border-green-200 p-3 fade-in">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="text-sm">
                        <span className="font-semibold text-green-900">👥 {mates.length} জন কৃষক একই পথে</span>
                        <div className="text-green-700/70 text-xs">শেয়ার করলে খরচ ভাগ হবে</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-green-800">৳{pooled.toLocaleString("bn-BD")}</div>
                        <div className="text-[11px] text-green-600">৳{saved.toLocaleString("bn-BD")} সাশ্রয়</div>
                      </div>
                    </div>
                    <button onClick={() => joinPool(city)} className="btn-primary w-full mt-2 !py-2 text-sm">
                      👥 শেয়ার করে বুক করুন
                    </button>
                  </div>
                );
              })()}

              {/* Breakdown */}
              {isOpen && (
                <div className="mt-3 pt-3 border-t border-green-100 text-sm space-y-1.5 fade-in">
                  <Row l="বেস ভাড়া" v={`৳${f.breakdown.baseFare.toLocaleString("bn-BD")}`} />
                  <Row l={`দূরত্ব (${f.distanceKm} কিমি)`} v={`৳${f.breakdown.distanceCost.toLocaleString("bn-BD")}`} />
                  <Row l="ওজন সারচার্জ" v={`৳${f.breakdown.weightSurcharge.toLocaleString("bn-BD")}`} />
                  <Row l="সাবটোটাল" v={`৳${f.subtotal.toLocaleString("bn-BD")}`} bold />
                  <div className="pt-2 mt-1 border-t border-dashed border-green-100">
                    <Row l={`আবহাওয়া (${f.factors.weather.label})`} v={`${f.factors.weather.factor}x`} />
                    <Row l={`মৌসুম (${f.factors.season.label})`} v={`${f.factors.season.factor}x`} />
                    <Row l={`দিন (${f.factors.day.label})`} v={`${f.factors.day.factor}x`} />
                    <Row l={`চাহিদা (surge, ratio ${f.factors.demand.ratio})`} v={`${f.factors.demand.factor}x`} />
                  </div>
                  <Row l="সর্বমোট গুণক" v={`${f.multiplier}x`} bold />
                </div>
              )}

              {/* Forecast */}
              {fc && (
                <div className="mt-3 pt-3 border-t border-green-100 fade-in">
                  <div className="text-xs text-green-700/70 mb-2">সামনের ৭ দিনের ভাড়া — সবুজ = সবচেয়ে সস্তা</div>
                  <div className="grid grid-cols-7 gap-1">
                    {fc.days.map((d, i) => {
                      const best = d.fare === fc.cheapest;
                      return (
                        <button key={i} onClick={() => setDate(d.ds)}
                          className={`rounded-lg py-2 text-center transition ${
                            best ? "bg-green-600 text-white" : "bg-green-50 text-green-800 hover:bg-green-100"
                          }`} title={d.weather.condition}>
                          <div className="text-[10px] opacity-80">{dayName(d.dt)}</div>
                          <div className="text-[11px] font-bold">{Math.round(d.fare / 1000)}k</div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="text-[11px] text-green-600/70 mt-2">দিনে ট্যাপ করলে ঐ তারিখ নির্বাচন হবে।</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-700 text-white px-5 py-3 rounded-xl shadow-lg text-sm fade-in z-50">
          ✅ {toast}
        </div>
      )}
    </div>
  );
}

function Row({ l, v, bold }) {
  return (
    <div className={`flex justify-between ${bold ? "font-bold text-green-900" : "text-green-700/80"}`}>
      <span>{l}</span>
      <span>{v}</span>
    </div>
  );
}

export default function BatchPage({ params }) {
  const { id } = use(params);
  return (
    <>
      <Navbar />
      <Guard role="farmer">
        <BatchDetail id={id} />
      </Guard>
    </>
  );
}
