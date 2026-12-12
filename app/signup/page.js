"use client";
import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import LocationPicker from "@/components/LocationPicker";
import { VEHICLES } from "@/lib/data";
import { useApp } from "@/app/providers";

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { signup, user } = useApp();

  const [role, setRole] = useState("farmer");
  const [form, setForm] = useState({
    name: "", phone: "", password: "",
    nid: "", birthDate: "", vehicleType: "truck", plate: "",
  });
  const [location, setLocation] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const r = params.get("role");
    if (r === "driver" || r === "farmer") setRole(r);
  }, [params]);

  useEffect(() => {
    if (user) router.replace(user.role === "driver" ? "/driver" : "/farmer");
  }, [user, router]);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!form.name || !form.phone || !form.password || !form.nid || !form.birthDate) {
      setErr("সব তথ্য পূরণ করুন");
      return;
    }
    if (!/^01\d{9}$/.test(form.phone)) {
      setErr("সঠিক মোবাইল নম্বর দিন (১১ ডিজিট, 01 দিয়ে শুরু)");
      return;
    }
    if (!/^\d{10,17}$/.test(form.nid)) {
      setErr("সঠিক NID নম্বর দিন (১০-১৭ ডিজিট)");
      return;
    }
    if (!location || !location.complete) {
      setErr("বিভাগ থেকে গ্রাম পর্যন্ত সম্পূর্ণ অবস্থান নির্বাচন করুন");
      return;
    }
    if (role === "driver" && (!form.vehicleType || !form.plate.trim())) {
      setErr("গাড়ির ধরন ও নম্বর দিন");
      return;
    }
    setBusy(true);
    try {
      await signup({
        ...form,
        role,
        location: {
          lat: location.lat,
          lon: location.lon,
          label: location.label,
          divisionId: location.divisionId,
          districtId: location.districtId,
          upazilaId: location.upazilaId,
          unionId: location.unionId,
          village: location.village,
        },
      });
      router.push(role === "driver" ? "/driver" : "/farmer");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-10 fade-in">
      <div className="card p-7">
        <h1 className="text-2xl font-bold text-green-900 text-center">অ্যাকাউন্ট তৈরি করুন</h1>
        <p className="text-center text-sm text-green-700/70 mt-1 mb-6">
          ফসলসেতুতে স্বাগতম 🌾
        </p>

        {/* Role toggle */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-green-50 rounded-xl mb-5">
          <button
            type="button"
            onClick={() => setRole("farmer")}
            className={`py-2.5 rounded-lg font-semibold text-sm transition ${
              role === "farmer" ? "bg-green-600 text-white shadow-sm" : "text-green-700"
            }`}
          >
            👨‍🌾 কৃষক
          </button>
          <button
            type="button"
            onClick={() => setRole("driver")}
            className={`py-2.5 rounded-lg font-semibold text-sm transition ${
              role === "driver" ? "bg-green-600 text-white shadow-sm" : "text-green-700"
            }`}
          >
            🚚 চালক
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">নাম</label>
            <input className="input" placeholder="আপনার নাম"
              value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">মোবাইল নম্বর</label>
            <input className="input" placeholder="01XXXXXXXXX" inputMode="numeric"
              value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">জাতীয় পরিচয়পত্র (NID) নম্বর</label>
            <input className="input" placeholder="যেমন: 1990123456789" inputMode="numeric"
              value={form.nid} onChange={(e) => setForm({ ...form, nid: e.target.value })} />
            <p className="text-xs text-green-600/60 mt-1">একটি NID দিয়ে একটিই অ্যাকাউন্ট করা যাবে</p>
          </div>
          <div>
            <label className="label">জন্মতারিখ</label>
            <input className="input" type="date"
              value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
          </div>
          <div>
            <label className="label">{role === "farmer" ? "আপনার গ্রামের অবস্থান" : "আপনার অবস্থান"}</label>
            <LocationPicker onChange={setLocation} />
          </div>

          {role === "driver" && (
            <>
              <div>
                <label className="label">গাড়ির ধরন</label>
                <div className="grid grid-cols-3 gap-2">
                  {VEHICLES.map((v) => (
                    <button type="button" key={v.id}
                      onClick={() => setForm({ ...form, vehicleType: v.id })}
                      className={`rounded-xl py-2.5 border text-center transition ${
                        form.vehicleType === v.id ? "border-green-500 bg-green-50" : "border-green-100 bg-white"
                      }`}>
                      <div className="text-xl">{v.emoji}</div>
                      <div className="text-[10px] font-semibold text-green-800 mt-0.5">{v.name}</div>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">গাড়ির নম্বর</label>
                <input className="input" placeholder="যেমন: যশোর-ট-১১-১২৩৪"
                  value={form.plate} onChange={(e) => setForm({ ...form, plate: e.target.value })} />
              </div>
            </>
          )}

          <div>
            <label className="label">পাসওয়ার্ড</label>
            <input className="input" type="password" placeholder="••••••"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

          <button type="submit" disabled={busy} className="btn-primary w-full">
            {busy ? "তৈরি হচ্ছে…" : "অ্যাকাউন্ট তৈরি করুন"}
          </button>
        </form>

        <p className="text-center text-sm text-green-700/70 mt-5">
          আগে থেকেই অ্যাকাউন্ট আছে?{" "}
          <Link href="/login" className="font-semibold text-green-600 hover:underline">লগইন করুন</Link>
        </p>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={<div className="p-10 text-center text-green-700">লোড হচ্ছে…</div>}>
        <SignupForm />
      </Suspense>
    </>
  );
}
