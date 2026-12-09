"use client";
import { useState } from "react";
import QRCode from "qrcode";
import { db } from "@/lib/store";
import { getCrop, getLocation, getVehicle } from "@/lib/data";
import { generateStory } from "@/lib/story";
import { traceUrl } from "@/lib/trace";

export default function TraceQR({ trip }) {
  const [open, setOpen] = useState(false);
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");

  function build() {
    const batch = db.get("batches", trip.batchId);
    const farmer = db.get("users", trip.farmerId);
    const crop = getCrop(trip.cropId);
    const origin = getLocation(trip.originId);
    const dest = getLocation(trip.destId);
    const veh = getVehicle(trip.vehicleId);

    const story = generateStory({
      cropId: trip.cropId,
      originId: trip.originId,
      destId: trip.destId,
      vehicleId: trip.vehicleId,
      farmerName: farmer?.name,
      harvestDate: batch?.harvestDate,
      qtyKg: trip.qtyKg,
      note: batch?.note,
    });

    const payload = {
      crop: crop?.name,
      emoji: crop?.emoji,
      qtyKg: trip.qtyKg,
      farmer: farmer?.name,
      origin: origin?.name,
      district: origin?.district,
      dest: dest?.name,
      vehicle: veh?.name,
      vehicleEmoji: veh?.emoji,
      harvestDate: batch?.harvestDate,
      deliveredDate: trip.scheduledDate,
      fare: trip.fare,
      story,
    };

    const link = traceUrl(payload);
    setUrl(link);
    QRCode.toDataURL(link, { width: 260, margin: 1, color: { dark: "#14301d", light: "#ffffff" } })
      .then(setQr)
      .catch(() => {});
    setOpen(true);
  }

  return (
    <>
      <button onClick={build} className="btn-soft !py-2 !px-3 text-sm">🏷️ QR বিশ্বাস-রেকর্ড</button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 grid place-items-center p-4 fade-in"
          onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-green-900 text-lg mb-1">বিশ্বাস-রেকর্ড QR</h3>
            <p className="text-sm text-green-700/70 mb-4">ক্রেতা স্ক্যান করে ফসলের উৎস ও যাত্রা দেখবেন</p>
            {qr ? (
              <img src={qr} alt="QR" className="mx-auto rounded-xl border border-green-100" width={240} height={240} />
            ) : (
              <div className="h-60 grid place-items-center text-green-600">QR তৈরি হচ্ছে…</div>
            )}
            <a href={url} target="_blank" rel="noreferrer" className="btn-primary w-full mt-4">
              ট্রেস পেজ দেখুন →
            </a>
            <a href={qr} download={`fosholshetu-${trip.id}.png`} className="btn-ghost w-full mt-2 text-sm">
              QR ডাউনলোড করুন
            </a>
            <button onClick={() => setOpen(false)} className="text-sm text-green-600 mt-3">বন্ধ করুন</button>
          </div>
        </div>
      )}
    </>
  );
}
