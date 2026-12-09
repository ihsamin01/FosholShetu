"use client";
import { use, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Guard from "@/components/Guard";
import { useApp } from "@/app/providers";
import { db } from "@/lib/store";
import { getLocation } from "@/lib/data";

function Chat({ id }) {
  const router = useRouter();
  const { user, tick } = useApp();
  const [text, setText] = useState("");
  const endRef = useRef(null);

  const trip = db.get("trips", id);
  const messages = db.find("messages", (m) => m.tripId === id).sort((a, b) => a.createdAt - b.createdAt);
  void tick;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (!trip) return <div className="p-10 text-center text-green-700">যাত্রা খুঁজে পাওয়া যায়নি।</div>;

  const isParticipant = user.id === trip.farmerId || user.id === trip.driverId;
  if (!isParticipant) return <div className="p-10 text-center text-green-700">আপনি এই কথোপকথনের অংশ নন।</div>;

  const otherId = user.id === trip.farmerId ? trip.driverId : trip.farmerId;
  const other = otherId ? db.get("users", otherId) : null;

  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    db.add("messages", { tripId: id, senderId: user.id, text: text.trim() });
    setText("");
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-6 flex flex-col h-[calc(100vh-4rem)]">
      <div className="card p-3 mb-3 flex items-center justify-between">
        <button onClick={() => router.back()} className="text-green-600 text-sm">←</button>
        <div className="text-center">
          <div className="font-bold text-green-900">{other?.name || "যাত্রা"}</div>
          <div className="text-xs text-green-600">
            {getLocation(trip.originId)?.name} → {getLocation(trip.destId)?.name}
          </div>
        </div>
        {other ? <a href={`tel:${other.phone}`} className="btn-primary !py-1.5 !px-3 text-sm">📞</a> : <span />}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 px-1">
        {messages.length === 0 && (
          <p className="text-center text-sm text-green-600/60 mt-6">
            কথোপকথন শুরু করুন। যাত্রার বিস্তারিত এখানে আলোচনা করুন।
          </p>
        )}
        {messages.map((m) => {
          const mine = m.senderId === user.id;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] px-4 py-2 rounded-2xl text-sm ${
                mine ? "bg-green-600 text-white rounded-br-sm" : "bg-white border border-green-100 text-green-900 rounded-bl-sm"
              }`}>
                {m.text}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="mt-3 flex gap-2">
        <input className="input flex-1" placeholder="বার্তা লিখুন…"
          value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn-primary !px-4">পাঠান</button>
      </form>
    </div>
  );
}

export default function ChatPage({ params }) {
  const { id } = use(params);
  return (
    <>
      <Navbar />
      <Guard>
        <Chat id={id} />
      </Guard>
    </>
  );
}
