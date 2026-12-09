export default function Logo({ size = 36, showText = true, textClass = "" }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        <rect width="48" height="48" rx="13" fill="#16a34a" />
        <rect width="48" height="48" rx="13" fill="url(#lg)" fillOpacity="0.35" />
        {/* bridge arch */}
        <path
          d="M8 32c5-7 10-7 16-7s11 0 16 7"
          stroke="#ffffff"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
          opacity="0.9"
        />
        <path d="M8 32v4M18 29v7M30 29v7M40 32v4" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
        {/* leaf */}
        <path
          d="M24 9c-6 2-9 7-9 12 0 2 .6 3.6 1.6 4.9C19 22 22 18 28 16c-3 3-5 6-6 10 4 .2 7.5-1.4 9.4-4.6C33.8 17 31 11 24 9Z"
          fill="#ffffff"
        />
        <path d="M24 26c0-4 1.5-7 4-9.5" stroke="#16a34a" strokeWidth="1.4" strokeLinecap="round" />
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop stopColor="#4ade80" />
            <stop offset="1" stopColor="#15803d" />
          </linearGradient>
        </defs>
      </svg>
      {showText && (
        <span className={`font-bold tracking-tight text-green-800 ${textClass}`}>
          ফসল<span className="text-green-600">সেতু</span>
        </span>
      )}
    </span>
  );
}
