// Shows how a fare was worked out. `f` is a computeFare() result, or a trip,
// which stores the same fields from when it was booked.
export default function FareBreakdown({ f, pooled = false }) {
  const { breakdown, factors } = f;
  return (
    <div className="mt-3 pt-3 border-t border-green-100 text-sm space-y-1.5 fade-in">
      <Row l="বেস ভাড়া" v={`৳${breakdown.baseFare.toLocaleString("bn-BD")}`} />
      <Row l={`দূরত্ব (${f.distanceKm} কিমি)`} v={`৳${breakdown.distanceCost.toLocaleString("bn-BD")}`} />
      <Row l="ওজন সারচার্জ" v={`৳${breakdown.weightSurcharge.toLocaleString("bn-BD")}`} />
      <Row l="সাবটোটাল" v={`৳${f.subtotal.toLocaleString("bn-BD")}`} bold />
      <div className="pt-2 mt-1 border-t border-dashed border-green-100">
        <Row l={`আবহাওয়া (${factors.weather.label})`} v={`${factors.weather.factor}x`} />
        <Row l={`মৌসুম (${factors.season.label})`} v={`${factors.season.factor}x`} />
        <Row l={`দিন (${factors.day.label})`} v={`${factors.day.factor}x`} />
        <Row l={`চাহিদা (surge, ratio ${factors.demand.ratio})`} v={`${factors.demand.factor}x`} />
      </div>
      <Row l="সর্বমোট গুণক" v={`${f.multiplier}x`} bold />
      {pooled && (
        <p className="text-xs text-green-700/70">
          👥 শেয়ার বুকিং: বেস ভাড়া ও দূরত্বের খরচ কৃষকদের মধ্যে ভাগ হয়েছে, তাই মোট ভাড়া কম।
        </p>
      )}
      <Row l="মোট ভাড়া" v={`৳${f.fare.toLocaleString("bn-BD")}`} bold />
    </div>
  );
}

function Row({ l, v, bold }) {
  return (
    <div className={`flex justify-between gap-3 ${bold ? "font-bold text-green-900" : "text-green-700/80"}`}>
      <span>{l}</span>
      <span>{v}</span>
    </div>
  );
}
