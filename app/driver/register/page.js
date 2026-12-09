"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import { useApp } from "@/app/providers";
import { db } from "@/lib/store";
import { VEHICLES, LOCATIONS } from "@/lib/data";

function Register() {
  const router = useRouter();
  const { user } = useApp();
  const [form, setForm] = useState({
    type: "truck",
    locationId: user.locationId || "jashore",
    plate: "",
  });
  const [err, setErr] = useState("");

  function submit(e) {
    e.preventDefault();
    if (!form.plate.trim()) {
      setErr("গাড়ির নম্বর লিখুন");
      return;
    }
    db.add("vehicles", { driverId: user.id, ...form, available: true });
    router.push("/driver");
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8 fade-in">
      <div className="card p-7">
        <h1 className="text-xl font-bold text-green-900 mb-1">আপনার গাড়ি নিবন্ধন করুন 🚚</h1>
        <p className="text-sm text-green-700/70 mb-6">নিবন্ধনের পর কাছের কৃষকদের অনুরোধ পাবেন</p>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">গাড়ির ধরন</label>
            <div className="grid grid-cols-3 gap-2">
              {VEHICLES.map((v) => (
                <button type="button" key={v.id} onClick={() => setForm({ ...form, type: v.id })}
                  className={`rounded-xl py-3 border text-center transition ${
                    form.type === v.id ? "border-amber-500 bg-amber-50" : "border-green-100 bg-white"
                  }`}>
                  <div className="text-2xl">{v.emoji}</div>
                  <div className="text-xs font-semibold text-green-800 mt-1">{v.name}</div>
                </button>
              ))}
            </div>
            <p className="text-xs text-green-600/70 mt-1">{VEHICLES.find((v) => v.id === form.type)?.desc}</p>
          </div>

          <div>
            <label className="label">আপনার অবস্থান</label>
            <select className="input" value={form.locationId}
              onChange={(e) => setForm({ ...form, locationId: e.target.value })}>
              {LOCATIONS.map((l) => (
                <option key={l.id} value={l.id}>{l.name}, {l.district}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">গাড়ির নম্বর</label>
            <input className="input" placeholder="যেমন: যশোর-ট-১১-১২৩৪"
              value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value })} />
          </div>

          {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

          <button type="submit" className="btn-amber w-full">নিবন্ধন সম্পন্ন করুন</button>
        </form>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <>
      <Navbar />
      <Guard role="driver">
        <Register />
      </Guard>
    </>
  );
}
