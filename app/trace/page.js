"use client";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Logo from "@/components/Logo";
import { decodeTrace } from "@/lib/trace";

function TraceView() {
  const params = useSearchParams();
  const data = decodeTrace(params.get("d") || "");

  if (!data) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="text-5xl mb-3">🔍</div>
        <h1 className="text-xl font-bold text-green-900">ট্রেস তথ্য পাওয়া যায়নি</h1>
        <p className="text-green-700/70 mt-1">QR কোডটি সঠিক নয় বা মেয়াদোত্তীর্ণ।</p>
        <Link href="/" className="btn-primary mt-5">ফসলসেতু হোম</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-8 fade-in">
      {/* Verified header */}
      <div className="text-center mb-5">
        <span className="chip bg-green-600 text-white mb-3">✓ যাচাইকৃত উৎস</span>
        <div className="text-6xl">{data.emoji || "🌾"}</div>
        <h1 className="text-2xl font-bold text-green-900 mt-2">{data.crop}</h1>
        {data.qtyKg && <p className="text-green-700/70">{data.qtyKg} কেজি · ফসলসেতু যাচাইকৃত</p>}
      </div>

      {/* Farmer */}
      <div className="card p-5 mb-4">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-full bg-green-600 text-white grid place-items-center text-xl font-bold">
            {data.farmer?.[0] || "কৃ"}
          </div>
          <div>
            <div className="text-xs text-green-600">উৎপাদনকারী কৃষক</div>
            <div className="font-bold text-green-900">{data.farmer || "কৃষক"}</div>
            <div className="text-sm text-green-700/70">📍 {data.origin}, {data.district}</div>
          </div>
        </div>
      </div>

      {/* Journey timeline */}
      <div className="card p-5 mb-4">
        <h2 className="font-bold text-green-900 mb-3">🛣️ যাত্রাপথ</h2>
        <ol className="relative border-l-2 border-green-200 ml-2 space-y-4">
          <li className="pl-5 relative">
            <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full bg-green-600" />
            <div className="text-sm font-semibold text-green-900">🧺 খেত থেকে তোলা</div>
            <div className="text-xs text-green-700/70">{data.origin} · {data.harvestDate}</div>
          </li>
          <li className="pl-5 relative">
            <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full bg-amber-500" />
            <div className="text-sm font-semibold text-green-900">{data.vehicleEmoji || "🚚"} পরিবহন</div>
            <div className="text-xs text-green-700/70">{data.vehicle} · যাচাইকৃত চালান</div>
          </li>
          <li className="pl-5 relative">
            <span className="absolute -left-[9px] top-1 h-4 w-4 rounded-full bg-green-600" />
            <div className="text-sm font-semibold text-green-900">🏙️ বাজারে পৌঁছেছে</div>
            <div className="text-xs text-green-700/70">{data.dest}{data.deliveredDate ? ` · ${data.deliveredDate}` : ""}</div>
          </li>
        </ol>
      </div>

      {/* Story */}
      {data.story && (
        <div className="card p-5 mb-4 bg-green-50/60">
          <h2 className="font-bold text-green-900 mb-2">🌱 এই ফসলের গল্প</h2>
          <p className="text-green-800/90 leading-relaxed text-[15px]">{data.story}</p>
        </div>
      )}

      {/* Fair price */}
      {data.fare != null && (
        <div className="card p-4 mb-4 flex items-center justify-between">
          <span className="text-green-700">স্বচ্ছ পরিবহন খরচ</span>
          <span className="font-bold text-green-900">৳{Number(data.fare).toLocaleString("bn-BD")}</span>
        </div>
      )}

      <div className="text-center mt-6">
        <Logo size={26} textClass="text-base" />
        <p className="text-xs text-green-700/50 mt-2">খেত থেকে ভোক্তা, এক সেতুতে</p>
        <Link href="/" className="text-sm text-green-600 hover:underline mt-2 inline-block">
          ফসলসেতু সম্পর্কে জানুন →
        </Link>
      </div>
    </div>
  );
}

export default function TracePage() {
  return (
    <Suspense fallback={<div className="p-16 text-center text-green-700">লোড হচ্ছে…</div>}>
      <TraceView />
    </Suspense>
  );
}
