"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { findByPhone, verifyRecovery, setPassword } from "@/lib/store";

export default function ForgotPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState("");
  const [nidLast4, setNidLast4] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [userId, setUserId] = useState(null);
  const [pw, setPw] = useState({ a: "", b: "" });
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);

  async function step1(e) {
    e.preventDefault();
    setErr("");
    const u = await findByPhone(phone);
    if (!u) return setErr("এই নম্বরে কোনো অ্যাকাউন্ট নেই");
    if (!u.nid || !u.birthDate)
      return setErr("এই অ্যাকাউন্টে পুনরুদ্ধারের তথ্য নেই — সাপোর্টে যোগাযোগ করুন");
    setStep(2);
  }

  async function step2(e) {
    e.preventDefault();
    setErr("");
    const res = await verifyRecovery(phone, nidLast4, birthDate);
    if (!res.ok) return setErr(res.error);
    setUserId(res.userId);
    setStep(3);
  }

  async function step3(e) {
    e.preventDefault();
    setErr("");
    if (pw.a.length < 4) return setErr("পাসওয়ার্ড অন্তত ৪ অক্ষরের হতে হবে");
    if (pw.a !== pw.b) return setErr("দুটি পাসওয়ার্ড মিলছে না");
    await setPassword(userId, pw.a);
    setOk(true);
    setTimeout(() => router.push("/login"), 1600);
  }

  return (
    <>
      <Navbar />
      <div className="mx-auto max-w-md px-4 py-10 fade-in">
        <div className="card p-7">
          <h1 className="text-2xl font-bold text-green-900 text-center">পাসওয়ার্ড পুনরুদ্ধার</h1>

          {/* Step indicator */}
          <div className="flex items-center justify-center gap-2 my-5">
            {[1, 2, 3].map((s) => (
              <div key={s} className={`h-2 w-10 rounded-full ${step >= s ? "bg-green-600" : "bg-green-100"}`} />
            ))}
          </div>

          {ok ? (
            <div className="text-center py-6">
              <div className="text-4xl mb-2">✅</div>
              <p className="font-semibold text-green-900">পাসওয়ার্ড পরিবর্তন হয়েছে!</p>
              <p className="text-sm text-green-700/70 mt-1">লগইন পেজে নিয়ে যাওয়া হচ্ছে…</p>
            </div>
          ) : step === 1 ? (
            <form onSubmit={step1} className="space-y-4">
              <p className="text-sm text-green-700/70 text-center">আপনার নিবন্ধিত মোবাইল নম্বর দিন</p>
              <div>
                <label className="label">মোবাইল নম্বর</label>
                <input className="input" placeholder="01XXXXXXXXX" inputMode="numeric"
                  value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
              <button className="btn-primary w-full">পরবর্তী ধাপ →</button>
            </form>
          ) : step === 2 ? (
            <form onSubmit={step2} className="space-y-4">
              <div className="rounded-xl bg-green-50 text-green-800 text-xs px-3 py-2 border border-green-100">
                🔒 SMS OTP-এর বদলে পরিচয় যাচাই — আপনার NID ও জন্মতারিখ দিয়ে নিশ্চিত করুন।
              </div>
              <div>
                <label className="label">NID নম্বরের শেষ ৪ ডিজিট</label>
                <input className="input" placeholder="যেমন: 6789" inputMode="numeric" maxLength={4}
                  value={nidLast4} onChange={(e) => setNidLast4(e.target.value)} />
              </div>
              <div>
                <label className="label">জন্মতারিখ</label>
                <input className="input" type="date"
                  value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
              </div>
              {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
              <button className="btn-primary w-full">যাচাই করুন</button>
            </form>
          ) : (
            <form onSubmit={step3} className="space-y-4">
              <p className="text-sm text-green-700/70 text-center">✅ পরিচয় নিশ্চিত হয়েছে — নতুন পাসওয়ার্ড দিন</p>
              <div>
                <label className="label">নতুন পাসওয়ার্ড</label>
                <input className="input" type="password" placeholder="••••••"
                  value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} />
              </div>
              <div>
                <label className="label">আবার লিখুন</label>
                <input className="input" type="password" placeholder="••••••"
                  value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} />
              </div>
              {err && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{err}</p>}
              <button className="btn-primary w-full">পাসওয়ার্ড সেট করুন</button>
            </form>
          )}

          <p className="text-center text-sm text-green-700/70 mt-5">
            <Link href="/login" className="font-semibold text-green-600 hover:underline">← লগইনে ফিরুন</Link>
          </p>
        </div>
      </div>
    </>
  );
}
