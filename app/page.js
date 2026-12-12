"use client";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Logo from "@/components/Logo";
import { useApp } from "./providers";

const TAGLINES = [
  "☔ বৃষ্টি নামলেই ভাড়া বাড়ে — বাস্তব সময়ের সার্জ প্রাইসিং",
  "📅 সামনের ৭ দিনের ভাড়া দেখে সবচেয়ে সস্তা দিনে পাঠান",
  "👥 একই পথের কৃষকরা মিলে — খরচ ভাগ, ভাড়া কম",
  "🔄 শহর থেকে খালি ফেরা গাড়ি — ছাড়ে পণ্য আনুন",
  "🏷️ QR স্ক্যানে ফসলের পুরো যাত্রা — ক্রেতার বিশ্বাস",
];

function RotatingTagline() {
  // Doubled so the track can loop seamlessly (translateX -50% = one full set).
  const loop = [...TAGLINES, ...TAGLINES];
  return (
    <div className="mt-6 max-w-2xl mx-auto">
      <div className="marquee rounded-full bg-green-100 py-2.5">
        <div className="marquee-track">
          {loop.map((t, i) => (
            <span key={i} className="flex items-center text-sm sm:text-base font-semibold text-green-800">
              <span className="px-6">{t}</span>
              <span className="text-green-400" aria-hidden="true">•</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { user } = useApp();

  return (
    <>
      <Navbar />

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-14 pb-10 text-center fade-in">
        <span className="chip bg-green-100 text-green-700 mb-5">
          🌾 খেত থেকে ভোক্তা, এক সেতুতে
        </span>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-green-900 leading-tight">
          ফসল পরিবহনের <span className="text-green-600">ন্যায্য</span> ও
          <br className="hidden sm:block" /> গতিশীল দাম — এখন হাতের মুঠোয়
        </h1>
        <p className="mt-5 text-lg text-green-800/80 max-w-xl mx-auto">
          কৃষক পায় ন্যায্য দাম, চালক পায় কাজ — মাঝখানে কোনো দালাল নেই।
        </p>
        <RotatingTagline />

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {user ? (
            <Link href={user.role === "driver" ? "/driver" : "/farmer"} className="btn-primary text-base">
              ড্যাশবোর্ডে যান →
            </Link>
          ) : (
            <>
              <Link href="/signup?role=farmer" className="btn-primary text-base">
                👨‍🌾 কৃষক হিসেবে শুরু করুন
              </Link>
              <Link href="/signup?role=driver" className="btn-primary text-base">
                🚚 চালক হিসেবে যোগ দিন
              </Link>
            </>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <h2 className="text-center text-sm font-semibold uppercase tracking-wider text-green-600 mb-6">
          কীভাবে কাজ করে
        </h2>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: "🧺", t: "ফসল যোগ করুন", d: "কী ফসল, কত পরিমাণ, কোন গ্রাম — তথ্য দিন।" },
            { icon: "📍", t: "ভাড়া দেখুন", d: "কাছের শহরগুলোর লাইভ ভাড়া ও সেরা দিন।" },
            { icon: "🚚", t: "চালক বুক করুন", d: "কাছের চালককে অনুরোধ, সরাসরি কথা বলুন।" },
          ].map((s, i) => (
            <div key={i} className="card p-6 text-center">
              <div className="text-4xl mb-3">{s.icon}</div>
              <h3 className="font-bold text-green-900 mb-1">
                {i + 1}. {s.t}
              </h3>
              <p className="text-sm text-green-800/70">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why / features */}
      <section className="mx-auto max-w-5xl px-4 py-8">
        <div className="grid sm:grid-cols-2 gap-4">
          {[
            { icon: "⚡", t: "গতিশীল দাম", d: "আবহাওয়া, চাহিদা, মৌসুম ও হাট-বার অনুযায়ী ভাড়া নির্ধারণ।" },
            { icon: "📅", t: "সেরা দিন পূর্বাভাস", d: "সামনের ৭ দিনের ভাড়া দেখে সবচেয়ে সাশ্রয়ী দিন বেছে নিন।" },
            { icon: "⭐", t: "বিশ্বাস ও রেটিং", d: "চালক-কৃষক পরস্পরকে রেটিং দেন — স্বচ্ছতা বাড়ে।" },
            { icon: "🏷️", t: "QR বিশ্বাস-রেকর্ড", d: "প্রতিটি চালানের উৎস ও যাত্রা ভোক্তা যাচাই করতে পারেন।" },
          ].map((f, i) => (
            <div key={i} className="card p-5 flex gap-4">
              <div className="text-3xl">{f.icon}</div>
              <div>
                <h3 className="font-bold text-green-900">{f.t}</h3>
                <p className="text-sm text-green-800/70">{f.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-green-100 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Logo size={28} textClass="text-base" />
          <p className="text-xs text-green-700/60 text-center">
            TechArenaX Vibe Coding Challenge · Season 01 · থিম: Power Everyday Business
          </p>
        </div>
      </footer>
    </>
  );
}
