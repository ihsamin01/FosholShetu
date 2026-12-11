"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import { useApp } from "@/app/providers";
import { db } from "@/lib/store";
import { CROPS, MAX_LOAD_KG } from "@/lib/data";
import { localDate } from "@/lib/date";

function NewBatch() {
  const router = useRouter();
  const { user } = useApp();
  const today = localDate();

  const [form, setForm] = useState({
    cropId: "tomato",
    qtyKg: "",
    harvestDate: today,
    note: "",
  });
  const [err, setErr] = useState("");

  const origin = user.location || null;

  function submit(e) {
    e.preventDefault();
    setErr("");
    const qty = parseInt(form.qtyKg, 10);
    if (!qty || qty <= 0) {
      setErr("সঠিক পরিমাণ (কেজি) লিখুন");
      return;
    }
    if (qty > MAX_LOAD_KG) {
      setErr(`এক চালানে সর্বোচ্চ ${MAX_LOAD_KG.toLocaleString("bn-BD")} কেজি — বেশি হলে ভাগ করে যোগ করুন`);
      return;
    }
    if (!origin || origin.lat == null) {
      setErr("আপনার অবস্থান পাওয়া যায়নি — প্রোফাইল থেকে অবস্থান যোগ করুন");
      return;
    }
    const batch = db.add("batches", {
      farmerId: user.id,
      cropId: form.cropId,
      qtyKg: qty,
      originLat: origin.lat,
      originLon: origin.lon,
      originLabel: origin.label,
      harvestDate: form.harvestDate,
      note: form.note,
    });
    router.push(`/farmer/batch/${batch.id}`);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8 fade-in">
      <button onClick={() => router.back()} className="text-green-600 text-sm mb-3">← ফিরে যান</button>
      <div className="card p-7">
        <h1 className="text-xl font-bold text-green-900 mb-1">নতুন ফসল যোগ করুন 🧺</h1>
        <p className="text-sm text-green-700/70 mb-6">পরিবহনের ভাড়া দেখতে ফসলের তথ্য দিন</p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">কোন ফসল?</label>
            <div className="grid grid-cols-4 gap-2">
              {CROPS.map((c) => (
                <button type="button" key={c.id}
                  onClick={() => setForm({ ...form, cropId: c.id })}
                  className={`flex flex-col items-center gap-1 rounded-xl py-3 border transition ${
                    form.cropId === c.id ? "border-green-500 bg-green-50" : "border-green-100 bg-white"
                  }`}>
                  <span className="text-2xl">{c.emoji}</span>
                  <span className="text-[11px] text-green-800">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">পরিমাণ (কেজি)</label>
            <input className="input" inputMode="numeric" placeholder="যেমন: 500"
              value={form.qtyKg} onChange={(e) => setForm({ ...form, qtyKg: e.target.value })} />
          </div>

          <div>
            <label className="label">উৎস (আপনার অবস্থান)</label>
            <div className="input bg-green-50/60 flex items-center">
              📍 {origin?.label || "অবস্থান পাওয়া যায়নি"}
            </div>
          </div>

          <div>
            <label className="label">ফসল তোলার তারিখ</label>
            <input className="input" type="date" value={form.harvestDate}
              onChange={(e) => setForm({ ...form, harvestDate: e.target.value })} />
          </div>

          <div>
            <label className="label">মন্তব্য (ঐচ্ছিক)</label>
            <input className="input" placeholder="যেমন: জৈব চাষ, টাটকা"
              value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </div>

          {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

          <button type="submit" className="btn-primary w-full">ফসল যোগ করুন ও ভাড়া দেখুন →</button>
        </form>
      </div>
    </div>
  );
}

export default function NewBatchPage() {
  return (
    <>
      <Navbar />
      <Guard role="farmer">
        <NewBatch />
      </Guard>
    </>
  );
}
