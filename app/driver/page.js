"use client";
import Link from "next/link";
import { useState } from "react";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import Stars from "@/components/Stars";
import TripStatus from "@/components/TripStatus";
import RateBox from "@/components/RateBox";
import { useApp } from "@/app/providers";
import { db } from "@/lib/store";
import { getCrop, getLocation, getVehicle } from "@/lib/data";
import { distanceKm, surgeLevel } from "@/lib/pricing";

function Dashboard() {
  const { user, tick } = useApp();
  void tick;
  const [toast, setToast] = useState("");

  const vehicle = db.find("vehicles", (v) => v.driverId === user.id)[0];

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 text-center fade-in">
        <div className="text-5xl mb-3">🚚</div>
        <h1 className="text-xl font-bold text-green-900 mb-2">গাড়ি নিবন্ধন করুন</h1>
        <p className="text-green-700/70 mb-5">অনুরোধ পেতে আগে আপনার গাড়ির তথ্য দিন।</p>
        <Link href="/driver/register" className="btn-amber">গাড়ি নিবন্ধন করুন</Link>
      </div>
    );
  }

  const myLoc = getLocation(vehicle.locationId);
  const veh = getVehicle(vehicle.type);

  // Incoming requests matching this vehicle type, nearest first
  const requests = db
    .find("trips", (t) => t.status === "requested" && t.vehicleId === vehicle.type)
    .map((t) => {
      const o = getLocation(t.originId);
      return { ...t, dist: myLoc && o ? Math.round(distanceKm(myLoc, o)) : 999 };
    })
    .sort((a, b) => a.dist - b.dist);

  const myTrips = db
    .find("trips", (t) => t.driverId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt);

  function toggleAvailable() {
    db.update("vehicles", vehicle.id, { available: !vehicle.available });
  }
  function confirm(t) {
    db.update("trips", t.id, { status: "confirmed", driverId: user.id });
    setToast(`${getLocation(t.originId)?.name} → ${getLocation(t.destId)?.name} নিশ্চিত হয়েছে!`);
    setTimeout(() => setToast(""), 2500);
  }
  function complete(t) {
    db.update("trips", t.id, { status: "completed" });
    // Vehicle is now at the destination — offer a discounted return (backhaul)
    db.add("returnOffers", {
      driverId: user.id,
      driverName: user.name,
      fromId: t.destId,
      toId: t.originId,
      vehicleType: vehicle.type,
      fare: Math.round((t.fare * 0.65) / 10) * 10,
    });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 fade-in">
      {/* Vehicle card */}
      <div className="card p-5 mb-6">
        <div className="flex items-center gap-4">
          <div className="text-4xl">{veh?.emoji}</div>
          <div className="flex-1">
            <div className="font-bold text-green-900">{veh?.name} · {vehicle.plate}</div>
            <div className="text-sm text-green-700/70">📍 {myLoc?.name}, {myLoc?.district}</div>
            <div className="mt-1"><Stars value={user.rating} count={user.ratingCount} /></div>
          </div>
          <button onClick={toggleAvailable}
            className={`chip ${vehicle.available ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"}`}>
            {vehicle.available ? "🟢 প্রস্তুত" : "⚪ বন্ধ"}
          </button>
        </div>
      </div>

      {/* Incoming requests */}
      <h2 className="font-bold text-green-900 mb-3">নতুন অনুরোধ ({requests.length})</h2>
      {!vehicle.available ? (
        <div className="card p-6 text-center text-green-700/70">
          আপনি এখন বন্ধ আছেন। অনুরোধ পেতে “প্রস্তুত” করুন।
        </div>
      ) : requests.length === 0 ? (
        <div className="card p-6 text-center text-green-700/70">
          এই মুহূর্তে কোনো অনুরোধ নেই। নতুন অনুরোধ এলে এখানে দেখাবে।
        </div>
      ) : (
        <div className="space-y-3 mb-8">
          {requests.map((t) => {
            const crop = getCrop(t.cropId);
            const from = getLocation(t.originId);
            const to = getLocation(t.destId);
            const farmer = db.get("users", t.farmerId);
            const surge = surgeLevel(t.multiplier || 1);
            return (
              <div key={t.id} className="card p-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="font-bold text-green-900">
                    {crop?.emoji} {crop?.name} · {t.qtyKg} কেজি
                  </div>
                  <div className="text-lg font-bold text-green-800">৳{t.fare.toLocaleString("bn-BD")}</div>
                </div>
                <div className="text-sm text-green-700/80 mt-1">
                  🛣️ {from?.name} → {to?.name} · {t.distanceKm} কিমি · 📅 {t.scheduledDate}
                  {t.poolId && <span className="chip bg-green-100 text-green-700 text-[10px] ml-2">👥 শেয়ার বুকিং</span>}
                </div>
                <div className="flex items-center justify-between mt-2 flex-wrap gap-2">
                  <span className="text-xs text-green-600/70">
                    আপনার থেকে {t.dist} কিমি · কৃষক: {farmer?.name}
                  </span>
                  <span className="chip text-[10px]" style={{ background: surge.color + "1a", color: surge.color }}>
                    {surge.label} · {t.multiplier}x
                  </span>
                </div>
                <button onClick={() => confirm(t)} className="btn-amber w-full mt-3 !py-2.5">
                  ✅ অনুরোধ গ্রহণ করুন
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* My trips */}
      {myTrips.length > 0 && (
        <>
          <h2 className="font-bold text-green-900 mb-3">আমার যাত্রা</h2>
          <div className="space-y-3">
            {myTrips.map((t) => {
              const crop = getCrop(t.cropId);
              const from = getLocation(t.originId);
              const to = getLocation(t.destId);
              const farmer = db.get("users", t.farmerId);
              return (
                <div key={t.id} className="card p-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="font-semibold text-green-900">
                      {crop?.emoji} {from?.name} → {to?.name}
                    </div>
                    <TripStatus status={t.status} />
                  </div>
                  <div className="flex items-center justify-between mt-2 text-sm text-green-700/80 flex-wrap gap-2">
                    <span>কৃষক: {farmer?.name} · 📅 {t.scheduledDate}</span>
                    <span className="font-bold text-green-800">৳{t.fare.toLocaleString("bn-BD")}</span>
                  </div>

                  <div className="mt-3 pt-3 border-t border-green-100 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex gap-2">
                      <Link href={`/chat/${t.id}`} className="btn-soft !py-2 !px-3 text-sm">💬 বার্তা</Link>
                      {farmer && <a href={`tel:${farmer.phone}`} className="btn-ghost !py-2 !px-3 text-sm">📞 কল</a>}
                    </div>
                    {t.status === "confirmed" && (
                      <button onClick={() => complete(t)} className="btn-primary !py-2 !px-3 text-sm">🏁 সম্পন্ন</button>
                    )}
                  </div>

                  {t.status === "completed" && !t.ratedByDriver && (
                    <RateBox label="কৃষককে রেটিং দিন" targetId={t.farmerId}
                      tripId={t.id} field="ratedByDriver" />
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 bg-green-700 text-white px-5 py-3 rounded-xl shadow-lg text-sm fade-in z-50">
          ✅ {toast}
        </div>
      )}
    </div>
  );
}

export default function DriverPage() {
  return (
    <>
      <Navbar />
      <Guard role="driver">
        <Dashboard />
      </Guard>
    </>
  );
}
