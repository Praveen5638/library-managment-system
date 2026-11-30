import { pad2 } from '../lib/utils';

/**
 * Overhead mini floor-plan SVG for the Dashboard Welcome Hero.
 * Reflects actual seat states (available, occupied, due/reserved) without clutter.
 */
export function StudyRoomMiniMap({ occupied = 0, total = 24, due = 0 }) {
  const safeTotal = Math.max(1, Math.min(24, total || 24));
  const occCount = Math.min(safeTotal, Math.max(0, occupied));
  const dueCount = Math.min(occCount, Math.max(0, due));

  // Build 18 representative desk glyphs (3 rows x 6 desks) scaled to real occupancy
  const slots = 18;
  const scaledOcc = Math.round((occCount / safeTotal) * slots);
  const scaledDue = Math.min(scaledOcc, Math.round((dueCount / safeTotal) * slots));

  const desks = Array.from({ length: slots }, (_, i) => {
    const row = Math.floor(i / 6);
    const col = i % 6;
    const x = 28 + col * 42 + (col >= 3 ? 14 : 0);
    const y = 38 + row * 40;
    let state = 'vacant';
    if (i < scaledDue) state = 'due';
    else if (i < scaledOcc) state = 'occupied';
    return { id: i, x, y, state };
  });

  const fillMap = {
    vacant: 'var(--emerald-tint, #E8F7F0)',
    occupied: 'var(--indigo-soft, #EEF0FF)',
    due: 'var(--amber-tint, #FFF6E5)'
  };
  const strokeMap = {
    vacant: 'var(--green, #059669)',
    occupied: 'var(--indigo, #4F46E5)',
    due: 'var(--amber, #D97706)'
  };

  return (
    <div className="hero-minimap" aria-hidden="true">
      <div className="hero-minimap-badge">
        <span className="hero-pulse-dot" />
        <span>LIVE OCCUPANCY</span>
      </div>
      <svg viewBox="0 0 320 172" width="100%" height="100%" fill="none">
        <defs>
          <pattern id="sd-floor-grid" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M 16 0 L 0 0 0 16" stroke="var(--border-subtle, #E6E9F1)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect x="4" y="4" width="312" height="164" rx="14" fill="var(--surface-2, #F8FAFC)" stroke="var(--border-subtle, #E6E9F1)" strokeWidth="1.2" />
        <rect x="4" y="4" width="312" height="164" rx="14" fill="url(#sd-floor-grid)" opacity="0.65" />

        {/* Center aisle */}
        <line x1="160" y1="22" x2="160" y2="152" stroke="var(--border-strong, #D7DCE8)" strokeWidth="1" strokeDasharray="3 3" />

        {desks.map((d) => (
          <g key={d.id}>
            <rect
              x={d.x}
              y={d.y}
              width="30"
              height="20"
              rx="5"
              fill={fillMap[d.state]}
              stroke={strokeMap[d.state]}
              strokeWidth="1.5"
            />
            <circle cx={d.x + 15} cy={d.y + 25} r="3.2" fill={strokeMap[d.state]} opacity="0.75" />
          </g>
        ))}

        <text x="28" y="24" fill="var(--text-muted, #60677D)" fontSize="9" fontWeight="700" letterSpacing="0.08em">
          SILENT ZONE
        </text>
        <text x="174" y="24" fill="var(--text-muted, #60677D)" fontSize="9" fontWeight="700" letterSpacing="0.08em">
          AC HALL · {pad2(occCount)}/{pad2(safeTotal)}
        </text>
      </svg>
    </div>
  );
}

/**
 * Animated circular occupancy ring using stroke-dashoffset.
 */
export function SeatAvailabilityRing({ pct = 0, occupied = 0, total = 0 }) {
  const size = 112;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.min(100, Math.max(0, pct));
  const offset = c - (clamped / 100) * c;

  return (
    <div className="occ-ring-wrap">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="occ-ring-svg">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--surface-3, #EEF1F7)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--indigo, #4F46E5)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="occ-ring-arc"
        />
      </svg>
      <div className="occ-ring-center">
        <strong className="tabular-nums">{clamped}%</strong>
        <span className="tabular-nums">{occupied}/{total}</span>
      </div>
    </div>
  );
}

/**
 * Custom QR frame + scan line SVG for empty Attendance state.
 */
export function AttendanceQrIllustration() {
  return (
    <svg width="88" height="88" viewBox="0 0 88 88" fill="none" aria-hidden="true">
      <rect x="8" y="8" width="72" height="72" rx="16" fill="var(--surface-2, #F8FAFC)" stroke="var(--border-subtle, #E6E9F1)" strokeWidth="1.5" />
      <path d="M22 30V22H30M58 22H66V30M66 58V66H58M30 66H22V58" stroke="var(--indigo, #4F46E5)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="30" y="30" width="10" height="10" rx="2" stroke="var(--text-muted, #60677D)" strokeWidth="1.75" />
      <rect x="48" y="30" width="10" height="10" rx="2" stroke="var(--text-muted, #60677D)" strokeWidth="1.75" />
      <rect x="30" y="48" width="10" height="10" rx="2" stroke="var(--text-muted, #60677D)" strokeWidth="1.75" />
      <path d="M49 49H57V57H49z" fill="var(--green, #059669)" opacity="0.85" />
      <line x1="20" y1="44" x2="68" y2="44" stroke="var(--info, #0EA5E9)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Custom Receipt / Rupee SVG for empty Fee / Payment state.
 */
export function FeeReceiptIllustration() {
  return (
    <svg width="80" height="80" viewBox="0 0 80 80" fill="none" aria-hidden="true">
      <rect x="16" y="10" width="48" height="60" rx="10" fill="var(--surface-2, #F8FAFC)" stroke="var(--border-subtle, #E6E9F1)" strokeWidth="1.75" />
      <path d="M28 28H52M28 38H44M28 48H48" stroke="var(--border-strong, #D7DCE8)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="54" cy="54" r="14" fill="var(--emerald-tint, #E8F7F0)" stroke="var(--green, #059669)" strokeWidth="1.75" />
      <path d="M49 54.5L52.5 58L60 50.5" stroke="var(--green, #059669)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
