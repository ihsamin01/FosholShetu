"use client";
import { Suspense, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { LOCATIONS, VILLAGES } from "@/lib/data";
import { useApp } from "@/app/providers";

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { signup, user } = useApp();

  const [role, setRole] = useState("farmer");
  const [form, setForm] = useState({ name: "", phone: "", password: "", locationId: "" });
  const [err, setErr] = useState("");

  useEffect(() => {
    const r = params.get("role");
    if (r === "driver" || r === "farmer") setRole(r);
  }, [params]);

  useEffect(() => {
    if (user) router.replace(user.role === "driver" ? "/driver" : "/farmer");
  }, [user, router]);

  const locs = role === "farmer" ? VILLAGES : LOCATIONS;

  function submit(e) {
    e.preventDefault();
    setErr("");
    if (!form.name || !form.phone || !form.password || !form.locationId) {
      setErr("সব তথ্য পূরণ করুন");
      return;
    }
    if (!/^01\d{9}$/.test(form.phone)) {
      setErr("সঠিক মোবাইল নম্বর দিন (১১ ডিজিট, 01 দিয়ে শুরু)");
      return;
    }
    try {
      signup({ ...form, role });
      router.push(role === "driver" ? "/driver" : "/farmer");
    } catch (e) {
      setErr(e.message);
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
            onClick={() => { setRole("farmer"); setForm((f) => ({ ...f, locationId: "" })); }}
            className={`py-2.5 rounded-lg font-semibold text-sm transition ${
              role === "farmer" ? "bg-green-600 text-white shadow-sm" : "text-green-700"
            }`}
          >
            👨‍🌾 কৃষক
          </button>
          <button
            type="button"
            onClick={() => { setRole("driver"); setForm((f) => ({ ...f, locationId: "" })); }}
            className={`py-2.5 rounded-lg font-semibold text-sm transition ${
              role === "driver" ? "bg-amber-500 text-white shadow-sm" : "text-green-700"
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
            <label className="label">{role === "farmer" ? "আপনার গ্রাম" : "আপনার অবস্থান"}</label>
            <select className="input" value={form.locationId}
              onChange={(e) => setForm({ ...form, locationId: e.target.value })}>
              <option value="">নির্বাচন করুন</option>
              {locs.map((l) => (
                <option key={l.id} value={l.id}>{l.name}, {l.district}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">পাসওয়ার্ড</label>
            <input className="input" type="password" placeholder="••••••"
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

          <button type="submit" className={role === "driver" ? "btn-amber w-full" : "btn-primary w-full"}>
            অ্যাকাউন্ট তৈরি করুন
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
