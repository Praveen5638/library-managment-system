export function BrandMark({ size = 36 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <rect width="48" height="48" rx="13" fill="url(#brandGrad)" />
      <path
        d="M13 33V17.5A2.5 2.5 0 0 1 15.5 15h7.2l3.1 3.6h6.7a2.5 2.5 0 0 1 2.5 2.5V33"
        stroke="#fff"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M13 30.5h22" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M18.5 23h10" stroke="#c7d2fe" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="34" cy="14" r="3.6" fill="#a5b4fc" />
      <defs>
        <linearGradient id="brandGrad" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366f1" />
          <stop offset="1" stopColor="#4338ca" />
        </linearGradient>
      </defs>
    </svg>
  );
}

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round'
};

export function LampIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <path d="M8.4 3h5.2a1 1 0 0 1 1 .8l1.2 5.2H6.2l1.2-5.2a1 1 0 0 1 1-.8Z" />
      <path d="M11 9v9" />
      <path d="M7.5 21h7" />
      <path d="M9.2 21a1.8 1.8 0 0 1 3.6 0" />
    </svg>
  );
}

export function ChairIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <path d="M7 3h7a3 3 0 0 1 3 3v6H7V3Z" />
      <path d="M6 12h12" />
      <path d="M8 12v3m8-3v3" />
      <path d="m8 20 1-5m7 5-1-5" />
      <path d="M18 7.5h3" />
    </svg>
  );
}

export function LockerIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M12 3v18" />
      <path d="M8 8.5h1.5M14.5 8.5H16" />
      <path d="M9 11.5h.01M15 11.5h.01" />
    </svg>
  );
}

export function QrMark({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <rect x="3" y="3" width="6.5" height="6.5" rx="1.6" />
      <rect x="14.5" y="3" width="6.5" height="6.5" rx="1.6" />
      <rect x="3" y="14.5" width="6.5" height="6.5" rx="1.6" />
      <path d="M14.5 14.5h3v3h3v3h-6z" />
      <path d="M14.5 20.5h-2v-2" />
    </svg>
  );
}

export function IdPassIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <rect x="3" y="4.5" width="18" height="15" rx="2.4" />
      <path d="M9.5 4.5v3M14.5 4.5v3" />
      <circle cx="8.5" cy="12" r="2" />
      <path d="M5.8 17c.4-1.5 1.5-2.3 2.7-2.3S10.8 15.5 11.2 17" />
      <path d="M14 11h4M14 14h4M14 17h2.5" />
    </svg>
  );
}

export function ScanIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16" />
      <path d="M4 12h16" />
    </svg>
  );
}

export function SnowIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5 4.2 16.5" />
      <path d="M12 3 10 5m2-2 2 2M12 21l-2-2m2 2 2-2" />
    </svg>
  );
}

export function ChatIcon({ size = 20, ...rest }) {
  return (
    <svg width={size} height={size} {...base} {...rest}>
      <path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20l1-4.7A7.5 7.5 0 1 1 20 12.5Z" />
      <path d="M8.5 11.5h7M8.5 14.5h4" />
    </svg>
  );
}

export function EmptyDeskArt({ height = 150 }) {
  return (
    <svg width="100%" height={height} viewBox="0 0 320 170" fill="none" aria-hidden="true">
      <ellipse cx="160" cy="152" rx="110" ry="9" fill="var(--illustration-shadow, #e8ecf7)" />
      <path d="M62 112h196" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      <path d="M78 112v34M242 112v34" stroke="#94a3b8" strokeWidth="3" strokeLinecap="round" />
      <path d="M100 112V84a4 4 0 0 1 4-4h112a4 4 0 0 1 4 4v28" fill="#eef2ff" stroke="#c7d2fe" strokeWidth="2" />
      <path d="M118 96h52M118 103h32" stroke="#a5b4fc" strokeWidth="3" strokeLinecap="round" />
      <path d="M196 80V62" stroke="#64748b" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M188 62h16l-3-13h-10l-3 13Z" fill="#fde68a" stroke="#f59e0b" strokeWidth="1.8" />
      <path d="M192.5 49h7" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" />
      <path d="M220 95c0-7 3-12 8-12s8 5 8 12" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" />
      <path d="M224 95v12m8-12v12" stroke="#4f46e5" strokeWidth="3" strokeLinecap="round" />
      <path d="M228 95v-2" stroke="#4f46e5" strokeWidth="3" />
      <path d="M248 108c-2-8 3-15 10-17 2 8-2 15-10 17Z" fill="#d1fae5" stroke="#10b981" strokeWidth="1.8" />
      <path d="M247 107c4-4 7-7 9-10" stroke="#10b981" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="60" y="96" width="30" height="6" rx="2" fill="#e0e7ff" />
      <rect x="64" y="89" width="26" height="6" rx="2" fill="#c7d2fe" />
      <circle cx="160" cy="42" r="2" fill="#c7d2fe" />
      <circle cx="172" cy="34" r="1.4" fill="#a5b4fc" />
      <circle cx="148" cy="32" r="1.6" fill="#e0e7ff" />
    </svg>
  );
}

export function ZeroDuesArt({ size = 122 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="50" fill="var(--zero-bg, #ecfdf5)" />
      <circle cx="60" cy="60" r="50" stroke="var(--zero-border, #a7f3d0)" strokeWidth="2" strokeDasharray="4 5" />
      <circle cx="60" cy="58" r="30" fill="#10b981" />
      <path d="M48 58.5 56 66l16-16" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 88l-6 16 6-4 6 4-6-16Z" fill="#059669" />
      <path d="M60 20l-7-10 7 3 7-3-7 10Z" fill="#34d399" />
      <path d="M22 42l-8-2m14 24-7 4m79-26 8-2M102 68l7 4" stroke="#fbbf24" strokeWidth="3" strokeLinecap="round" />
      <circle cx="23" cy="72" r="3" fill="#c7d2fe" />
      <circle cx="100" cy="34" r="2.4" fill="#a5b4fc" />
    </svg>
  );
}

export function CelebrationCheck({ size = 110 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <circle cx="60" cy="60" r="44" fill="var(--check-bg, #eef2ff)" />
      <circle cx="60" cy="60" r="32" fill="#4f46e5" />
      <path d="M46 60.5 55.5 70 76 49" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M60 4v8M60 108v8M4 60h8M108 60h8M18 18l6 6M96 96l6 6M102 18l-6 6M24 96l-6 6" stroke="#a5b4fc" strokeWidth="3" strokeLinecap="round" />
      <circle cx="98" cy="40" r="4" fill="#fbbf24" />
      <circle cx="24" cy="82" r="3" fill="#34d399" />
    </svg>
  );
}

export function ScanRings({ size = 96 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="46" stroke="var(--ring-track, #e0e7ff)" strokeWidth="2" strokeDasharray="3 6" />
      <circle cx="48" cy="48" r="34" stroke="#a5b4fc" strokeWidth="2" strokeDasharray="6 8" />
      <circle cx="48" cy="48" r="22" fill="var(--qr-bg, #eef2ff)" />
      <path d="M40 40h5v5h-5zM51 40h5v5h-5zM40 51h5v5h-5zM51 53h2v2m3-2h3v3h-3" stroke="#4f46e5" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M48 2v10M48 84v10M2 48h10M84 48h10" stroke="#c7d2fe" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function BucketArt({ size = 92, tone = 'indigo' }) {
  const map = {
    indigo: ['#eef2ff', '#4f46e5'],
    emerald: ['#ecfdf5', '#10b981'],
    amber: ['#fffbeb', '#f59e0b'],
    coral: ['#fff1f2', '#f43f5e']
  };
  const [bg, fg] = map[tone] || map.indigo;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill={bg} />
      <rect x="28" y="46" width="44" height="10" rx="3" stroke={fg} strokeWidth="2.4" />
      <rect x="32" y="34" width="36" height="9" rx="3" stroke={fg} strokeWidth="2.4" opacity=".65" />
      <path d="M30 46v16a4 4 0 0 0 4 4h32a4 4 0 0 0 4-4V46" stroke={fg} strokeWidth="2.4" />
      <path d="M42 60h16" stroke={fg} strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function BuildingArt({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect width="44" height="44" rx="12" fill="var(--primary-soft, #eef2ff)" />
      <path
        d="M13 32V14.5A1.5 1.5 0 0 1 14.5 13H25v19M25 20h5.5A1.5 1.5 0 0 1 32 21.5V32M10 32h24"
        stroke="var(--primary, #4f46e5)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M17 18h4M17 23h4M17 28h4M28 24h.01M28 28h.01" stroke="var(--primary, #4f46e5)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function SweepLine() {
  return <span className="sweep-line" aria-hidden="true" />;
}