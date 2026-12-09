"use client";
import { useEffect, useRef, useState } from "react";
import { loadGeo, filterLevel, buildLabel } from "@/lib/geo";

function Combo({ label, placeholder, rows, selected, onPick, disabled }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    function onDoc(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const list = (open ? filterLevel(rows, null, q) : []).slice(0, 60);
  const display = open ? q : selected?.bn || "";

  return (
    <div ref={boxRef} className="relative">
      <label className="label">{label}</label>
      <input
        className="input disabled:bg-green-50/50 disabled:cursor-not-allowed"
        placeholder={placeholder}
        disabled={disabled}
        value={display}
        onFocus={() => { setOpen(true); setQ(""); }}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
      />
      {open && !disabled && (
        <div className="absolute z-30 mt-1 w-full max-h-56 overflow-y-auto rounded-xl border border-green-200 bg-white shadow-lg">
          {list.length === 0 ? (
            <div className="px-4 py-3 text-sm text-green-600/60">কিছু পাওয়া যায়নি</div>
          ) : (
            list.map((r) => (
              <button
                type="button"
                key={r.id}
                onClick={() => { onPick(r); setOpen(false); setQ(""); }}
                className="w-full text-left px-4 py-2.5 hover:bg-green-50 text-green-900 text-sm border-b border-green-50 last:border-0"
              >
                {r.bn} <span className="text-green-500/60 text-xs">{r.en}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default function LocationPicker({ onChange }) {
  const [geo, setGeo] = useState(null);
  const [div, setDiv] = useState(null);
  const [dis, setDis] = useState(null);
  const [upz, setUpz] = useState(null);
  const [uni, setUni] = useState(null);
  const [village, setVillage] = useState("");

  useEffect(() => {
    loadGeo().then(setGeo);
  }, []);

  useEffect(() => {
    if (!onChange) return;
    const anchor = uni || upz || dis || div;
    const label = buildLabel({
      village: village.trim(),
      union: uni?.bn,
      upazila: upz?.bn,
      district: dis?.bn,
    });
    onChange({
      divisionId: div?.id ?? null,
      districtId: dis?.id ?? null,
      upazilaId: upz?.id ?? null,
      unionId: uni?.id ?? null,
      village: village.trim(),
      lat: anchor?.lat ?? null,
      lon: anchor?.lon ?? null,
      label,
      complete: !!(dis && upz && uni && village.trim()),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [div, dis, upz, uni, village]);

  if (!geo) return <div className="text-sm text-green-600 py-2">অবস্থান তালিকা লোড হচ্ছে…</div>;

  return (
    <div className="space-y-3">
      <Combo label="বিভাগ" placeholder="বিভাগ খুঁজুন / নির্বাচন করুন"
        rows={geo.div} selected={div}
        onPick={(r) => { setDiv(r); setDis(null); setUpz(null); setUni(null); }} />

      <Combo label="জেলা" placeholder="জেলা খুঁজুন" disabled={!div}
        rows={div ? filterLevel(geo.dis, div.id, "") : []} selected={dis}
        onPick={(r) => { setDis(r); setUpz(null); setUni(null); }} />

      <Combo label="উপজেলা" placeholder="উপজেলা খুঁজুন" disabled={!dis}
        rows={dis ? filterLevel(geo.upz, dis.id, "") : []} selected={upz}
        onPick={(r) => { setUpz(r); setUni(null); }} />

      <Combo label="ইউনিয়ন" placeholder="ইউনিয়ন খুঁজুন" disabled={!upz}
        rows={upz ? filterLevel(geo.uni, upz.id, "") : []} selected={uni}
        onPick={(r) => setUni(r)} />

      <div>
        <label className="label">গ্রাম</label>
        <input className="input disabled:bg-green-50/50" placeholder="গ্রামের নাম লিখুন" disabled={!uni}
          value={village} onChange={(e) => setVillage(e.target.value)} />
      </div>

      {dis && upz && uni && village.trim() && (
        <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 fade-in">
          <div className="text-xs text-green-600 mb-0.5">সম্পূর্ণ ঠিকানা</div>
          <div className="text-sm font-semibold text-green-900">
            {dis.bn} জেলার {upz.bn} উপজেলার {village.trim()} গ্রাম
          </div>
        </div>
      )}
    </div>
  );
}
