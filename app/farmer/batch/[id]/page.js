"use client";
import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import { useApp } from "@/app/providers";
import { db } from "@/lib/store";
import { CITIES, VEHICLES, getCrop, getLocation, getVehicle } from "@/lib/data";
import { computeFare, getWeather, simWeather } from "@/lib/pricing";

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
    getWeather(batch.originId, date).then((w) => ok && setWeather(w));
    return () => { ok = false; };
  }, [batch?.originId, date]);

  const stats = useMemo(() => marketStats(vehicleId), [vehicleId, tick]);

  if (!batch) {
    return <div className="p-10 text-center text-green-700">চালান খুঁজে পাওয়া যায়নি।</div>;
  }
  if (batch.farmerId !== user.id) {
    return <div className="p-10 text-center text-green-700">এই চালান আপনার নয়।</div>;
  }

  const crop = getCrop(batch.cropId);
  const origin = getLocation(batch.originId);
  const dests = CITIES.filter((c) => c.id !== batch.originId);

  function fareFor(cityId, d = date, wFactor = weather?.factor ?? 1, wLabel = weather?.condition) {
    return computeFare(batch.originId, cityId, vehicleId, batch.qtyKg, {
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
    for (let i = 0; i < 7; i++) {
      const dt = new Date();
      dt.setDate(dt.getDate() + i);
      const ds = dt.toISOString().slice(0, 10);
      const w = simWeather(batch.originId, ds);
      const f = fareFor(cityId, ds, w.factor, w.condition);
      days.push({ ds, dt, fare: f.fare, weather: w });
    }
    const cheapest = Math.min(...days.map((d) => d.fare));
    return { days, cheapest };
  }

  function requestTransport(city) {
    const f = fareFor(city.id);
    db.add("trips", {
      batchId: batch.id,
      farmerId: user.id,
      cropId: batch.cropId,
      originId: batch.originId,
      destId: city.id,
      vehicleId,
      qtyKg: batch.qtyKg,
      fare: f.fare,
      multiplier: f.multiplier,
      distanceKm: f.distanceKm,
      scheduledDate: date,
      status: "requested",
      driverId: null,
    });
    setToast(`${city.name}-এর জন্য অনুরোধ পাঠানো হয়েছে! কাছের চালকদের জানানো হলো।`);
    setTimeout(() => router.push("/farmer"), 1400);
  }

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
            <p className="text-sm text-green-700/70">📍 {origin?.name}, {origin?.district} · তোলা হয়েছে {batch.harvestDate}</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="card p-5 mb-5">
        <label className="label">যানবাহন নির্বাচন করুন</label>
        <div className="grid grid-cols-3 gap-2 mb-4">
          {VEHICLES.map((v) => (
            <button key={v.id} onClick={() => setVehicleId(v.id)}
              className={`rounded-xl py-3 border text-center transition ${
                vehicleId === v.id ? "border-green-500 bg-green-50" : "border-green-100 bg-white"
              }`}>
              <div className="text-2xl">{v.emoji}</div>
              <div className="text-xs font-semibold text-green-800 mt-1">{v.name}</div>
            </button>
          ))}
        </div>

        <label className="label">যাত্রার তারিখ (আগাম বুকিং সম্ভব)</label>
        <input type="date" className="input" value={date} min={today}
          onChange={(e) => setDate(e.target.value)} />

        {/* Weather + market banner */}
        <div className="mt-4 grid sm:grid-cols-2 gap-2">
          <div className="rounded-xl bg-green-50 px-4 py-3 text-sm">
            <div className="text-green-700/70 text-xs">আবহাওয়া ({origin?.name})</div>
            <div className="font-semibold text-green-900">
              {weather ? `${weather.condition} · ${weather.temp}°` : "…"}
              {weather && !weather.live && <span className="text-[10px] text-green-600/60"> (সিমুলেটেড)</span>}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm">
            <div className="text-amber-700/70 text-xs">বাজার চাহিদা</div>
            <div className="font-semibold text-amber-800">
              {stats.activeRequests} অনুরোধ · {stats.availableDrivers} চালক প্রস্তুত
            </div>
          </div>
        </div>
      </div>

      {/* Fare cards */}
      <h2 className="font-bold text-green-900 mb-3">কোথায় নিলে ভাড়া কত?</h2>
      <div className="space-y-3">
        {dests.map((city) => {
          const f = fareFor(city.id);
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

              <div className="flex gap-2 mt-3 text-sm">
                <button onClick={() => setExpanded(isOpen ? null : city.id)}
                  className="btn-ghost !py-2 !px-3 flex-1">
                  {isOpen ? "বিস্তারিত লুকান" : "📊 ভাড়ার হিসাব"}
                </button>
                <button onClick={() => setForecastCity(fc ? null : city.id)}
                  className="btn-ghost !py-2 !px-3 flex-1">
                  📅 সেরা দিন
                </button>
                <button onClick={() => requestTransport(city)}
                  className="btn-primary !py-2 !px-3 flex-1">অনুরোধ</button>
              </div>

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
