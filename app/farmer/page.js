"use client";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import TripStatus from "@/components/TripStatus";
import RateBox from "@/components/RateBox";
import { useApp } from "@/app/providers";
import { db } from "@/lib/store";
import { getCrop, getLocation, getVehicle } from "@/lib/data";

function Dashboard() {
  const { user, tick } = useApp();

  const batches = db.find("batches", (b) => b.farmerId === user.id).reverse();
  const trips = db
    .find("trips", (t) => t.farmerId === user.id)
    .sort((a, b) => b.createdAt - a.createdAt);
  void tick;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 fade-in">
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-green-900">আসসালামু আলাইকুম, {user.name} 👋</h1>
          <p className="text-green-700/70 text-sm mt-0.5">আপনার ফসল ও পরিবহন এক জায়গায়</p>
        </div>
        <Link href="/farmer/new" className="btn-primary">+ নতুন ফসল যোগ করুন</Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {[
          { n: batches.length, l: "ফসলের চালান", icon: "🧺" },
          { n: trips.filter((t) => t.status === "requested").length, l: "অপেক্ষমাণ", icon: "⏳" },
          { n: trips.filter((t) => t.status === "confirmed" || t.status === "completed").length, l: "নিশ্চিত যাত্রা", icon: "🚚" },
        ].map((s, i) => (
          <div key={i} className="card p-4 text-center">
            <div className="text-2xl">{s.icon}</div>
            <div className="text-2xl font-bold text-green-800 mt-1">{s.n}</div>
            <div className="text-xs text-green-600">{s.l}</div>
          </div>
        ))}
      </div>

      {/* Batches */}
      <h2 className="font-bold text-green-900 mb-3">আমার ফসল</h2>
      {batches.length === 0 ? (
        <div className="card p-8 text-center">
          <div className="text-4xl mb-2">🌱</div>
          <p className="text-green-700/70">এখনো কোনো ফসল যোগ করা হয়নি।</p>
          <Link href="/farmer/new" className="btn-primary mt-4">প্রথম ফসল যোগ করুন</Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3 mb-8">
          {batches.map((b) => {
            const crop = getCrop(b.cropId);
            const loc = getLocation(b.originId);
            return (
              <Link key={b.id} href={`/farmer/batch/${b.id}`} className="card p-4 flex items-center gap-4 hover:border-green-300 transition">
                <div className="text-3xl">{crop?.emoji}</div>
                <div className="flex-1">
                  <div className="font-bold text-green-900">{crop?.name} · {b.qtyKg} কেজি</div>
                  <div className="text-sm text-green-700/70">📍 {loc?.name}, {loc?.district}</div>
                </div>
                <span className="text-green-500">→</span>
              </Link>
            );
          })}
        </div>
      )}

      {/* Trips */}
      {trips.length > 0 && (
        <>
          <h2 className="font-bold text-green-900 mb-3">আমার পরিবহন</h2>
          <div className="space-y-3">
            {trips.map((t) => {
              const crop = getCrop(t.cropId);
              const from = getLocation(t.originId);
              const to = getLocation(t.destId);
              const veh = getVehicle(t.vehicleId);
              const driver = t.driverId ? db.get("users", t.driverId) : null;
              return (
                <div key={t.id} className="card p-4">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="font-semibold text-green-900">
                      {crop?.emoji} {crop?.name} · {from?.name} → {to?.name}
                    </div>
                    <TripStatus status={t.status} />
                  </div>
                  <div className="flex items-center justify-between flex-wrap gap-2 mt-2 text-sm text-green-700/80">
                    <span>{veh?.emoji} {veh?.name} · 📅 {t.scheduledDate}</span>
                    <span className="font-bold text-green-800">৳{t.fare.toLocaleString("bn-BD")}</span>
                  </div>
                  {driver && (
                    <div className="mt-3 pt-3 border-t border-green-100 flex items-center justify-between flex-wrap gap-2">
                      <span className="text-sm text-green-800">🚚 চালক: <b>{driver.name}</b></span>
                      <div className="flex gap-2">
                        <Link href={`/chat/${t.id}`} className="btn-soft !py-2 !px-3 text-sm">💬 বার্তা</Link>
                        <a href={`tel:${driver.phone}`} className="btn-primary !py-2 !px-3 text-sm">📞 কল</a>
                      </div>
                    </div>
                  )}
                  {t.status === "completed" && driver && !t.ratedByFarmer && (
                    <RateBox label="চালককে রেটিং দিন" targetId={t.driverId}
                      tripId={t.id} field="ratedByFarmer" />
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

export default function FarmerPage() {
  return (
    <>
      <Navbar />
      <Guard role="farmer">
        <Dashboard />
      </Guard>
    </>
  );
}
