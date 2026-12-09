const MAP = {
  requested: { label: "⏳ অপেক্ষমাণ", cls: "bg-green-50 text-green-700 border border-green-200" },
  confirmed: { label: "✅ নিশ্চিত", cls: "bg-green-100 text-green-700" },
  completed: { label: "🏁 সম্পন্ন", cls: "bg-green-600 text-white" },
  cancelled: { label: "✖ বাতিল", cls: "bg-red-100 text-red-600" },
};

export default function TripStatus({ status }) {
  const s = MAP[status] || MAP.requested;
  return <span className={`chip ${s.cls}`}>{s.label}</span>;
}
