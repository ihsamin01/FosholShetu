"use client";
import { useState } from "react";
import { db } from "@/lib/store";

export default function RateBox({ label, targetId, tripId, field }) {
  const [hover, setHover] = useState(0);
  const [done, setDone] = useState(false);

  function rate(stars) {
    const u = db.get("users", targetId);
    if (u) {
      const count = (u.ratingCount || 0) + 1;
      const rating = ((u.rating || 0) * (u.ratingCount || 0) + stars) / count;
      db.update("users", targetId, { rating: Math.round(rating * 10) / 10, ratingCount: count });
    }
    db.update("trips", tripId, { [field]: true });
    setDone(true);
  }

  if (done) return <p className="mt-3 text-sm text-green-600">⭐ রেটিং-এর জন্য ধন্যবাদ!</p>;

  return (
    <div className="mt-3 pt-3 border-t border-green-100">
      <p className="text-sm text-green-800 mb-1">{label}</p>
      <div className="flex gap-1 text-2xl">
        {[1, 2, 3, 4, 5].map((s) => (
          <button key={s} onMouseEnter={() => setHover(s)} onMouseLeave={() => setHover(0)}
            onClick={() => rate(s)}
            className={s <= hover ? "text-amber-500" : "text-green-200"}>
            ★
          </button>
        ))}
      </div>
    </div>
  );
}
