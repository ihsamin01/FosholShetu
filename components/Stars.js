export default function Stars({ value = 0, count, size = "text-sm" }) {
  const v = Math.round(value * 2) / 2;
  return (
    <span className={`inline-flex items-center gap-0.5 ${size}`}>
      <span className="text-amber-500">
        {"★".repeat(Math.floor(v))}
        {v % 1 ? "⯨" : ""}
        <span className="text-green-200">{"★".repeat(5 - Math.ceil(v))}</span>
      </span>
      {value > 0 && <span className="text-green-700 font-semibold ml-1">{value.toFixed(1)}</span>}
      {count != null && <span className="text-green-600/60 ml-1">({count})</span>}
    </span>
  );
}
