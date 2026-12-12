"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { useApp } from "@/app/providers";

export default function LoginPage() {
  const router = useRouter();
  const { login, user } = useApp();
  const [form, setForm] = useState({ phone: "", password: "" });
  const [err, setErr] = useState("");

  useEffect(() => {
    if (user) router.replace(user.role === "driver" ? "/driver" : "/farmer");
  }, [user, router]);

  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const u = await login(form);
      router.push(u.role === "driver" ? "/driver" : "/farmer");
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Navbar />
      <div className="mx-auto max-w-md px-4 py-10 fade-in">
        <div className="card p-7">
          <h1 className="text-2xl font-bold text-green-900 text-center">লগইন করুন</h1>
          <p className="text-center text-sm text-green-700/70 mt-1 mb-6">
            আবার স্বাগতম 🌿
          </p>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">মোবাইল নম্বর</label>
              <input className="input" placeholder="01XXXXXXXXX" inputMode="numeric"
                value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="label">পাসওয়ার্ড</label>
              <input className="input" type="password" placeholder="••••••"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <div className="text-right mt-1.5">
                <Link href="/forgot" className="text-sm text-green-600 hover:underline">পাসওয়ার্ড ভুলে গেছেন?</Link>
              </div>
            </div>

            {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}

            <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? "লগইন হচ্ছে…" : "লগইন"}</button>
          </form>

          <div className="mt-5 rounded-xl bg-green-50 p-3 text-xs text-green-700/80">
            <p className="font-semibold mb-1">ডেমো অ্যাকাউন্ট (পাসওয়ার্ড: 1234)</p>
            <p>👨‍🌾 কৃষক: 01710000010</p>
            <p>🚚 চালক: 01710000001</p>
          </div>

          <p className="text-center text-sm text-green-700/70 mt-5">
            অ্যাকাউন্ট নেই?{" "}
            <Link href="/signup" className="font-semibold text-green-600 hover:underline">তৈরি করুন</Link>
          </p>
        </div>
      </div>
    </>
  );
}
