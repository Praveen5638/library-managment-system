export const SLIDES_META = [
  { id: 'matrix', caption: 'Seat matrix · shift-wise, live' },
  { id: 'qr-pass', caption: 'QR pass · student ke WhatsApp par' },
  { id: 'fees-wa', caption: 'Dues · 1-click reminder' },
  { id: 'profit', caption: 'Profit · ek nazar mein' }
];

const MATRIX_SEATS = Array.from({ length: 24 }, (_, i) => {
  const num = String(i + 1).padStart(2, '0');
  if (i + 1 === 14) return { num, state: 'booking' };
  if ([3, 9, 19].includes(i + 1)) return { num, state: 'due' };
  if ([6, 12, 22].includes(i + 1)) return { num, state: 'locked' };
  if ([2, 5, 8, 11, 16, 20, 24].includes(i + 1)) return { num, state: 'available' };
  return { num, state: 'occupied' };
});

const FEE_ROWS = [
  { seat: '#09', name: 'Aman Verma (DEMO)', amount: '₹800', status: 'Due', tone: 'amber' },
  { seat: '#14', name: 'Priya Singh (DEMO)', amount: '₹1,400', status: 'Paid', tone: 'emerald' },
  { seat: '#19', name: 'Rohit Yadav (DEMO)', amount: '₹800', status: 'Due', tone: 'amber' }
];

const PROFIT_BARS = [
  { label: 'M1', inc: 0.62, exp: 0.34 },
  { label: 'M2', inc: 0.72, exp: 0.36 },
  { label: 'M3', inc: 0.68, exp: 0.32 },
  { label: 'M4', inc: 0.84, exp: 0.38 },
  { label: 'M5', inc: 0.91, exp: 0.41 },
  { label: 'M6', inc: 0.96, exp: 0.39 }
];

export function HeroSlideContent({ slideIndex }) {
  if (slideIndex === 0) {
    return (
      <div className="lp-slide-inner lp-slide-matrix">
        <div className="lp-slide-bar">
          <div>
            <strong>Silent Zone · Morning Shift</strong>
            <span>6:00 AM – 12:00 PM</span>
          </div>
          <span className="lp-demo-pill">DEMO</span>
        </div>

        <div className="lp-matrix-6x4" role="img" aria-label="24-seat shift-wise matrix demo">
          {MATRIX_SEATS.map((s) => (
            <div
              key={s.num}
              className={`lp-m-seat is-${s.state}${s.state === 'booking' ? ' lp-seat-booking-demo' : ''}`}
            >
              <span className="lp-mono">{s.num}</span>
              {s.state === 'locked' ? (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="5" y="11" width="14" height="10" rx="2" />
                  <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                </svg>
              ) : (
                <span className={`lp-m-dot is-${s.state}`} aria-hidden="true" />
              )}
            </div>
          ))}
        </div>

        <div className="lp-matrix-legend">
          <span><i className="lp-m-dot is-available" aria-hidden="true" /> Open</span>
          <span><i className="lp-m-dot is-occupied" aria-hidden="true" /> Occupied</span>
          <span><i className="lp-m-dot is-due" aria-hidden="true" /> Fee Due</span>
          <span>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            Full-Day Lock
          </span>
        </div>
      </div>
    );
  }

  if (slideIndex === 1) {
    return (
      <div className="lp-slide-inner lp-slide-pass">
        <div className="lp-id-card-3d">
          <div className="lp-id-shine" aria-hidden="true" />
          <div className="lp-id-top">
            <div>
              <span className="lp-id-brand">STUDYDESK PRO · PASS</span>
              <strong className="lp-id-name">Aarav Mishra (DEMO)</strong>
            </div>
            <span className="lp-demo-pill is-dark">DEMO</span>
          </div>

          <div className="lp-id-mid">
            <div className="lp-id-qr-box" aria-hidden="true">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#0F172A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="3" width="6" height="6" rx="1" />
                <rect x="15" y="3" width="6" height="6" rx="1" />
                <rect x="3" y="15" width="6" height="6" rx="1" />
                <path d="M15 15h2v2h-2zM19 15h2v4h-4v-2" />
              </svg>
            </div>
            <div className="lp-id-meta">
              <span className="lp-mono lp-id-code">SD-DEMO-041</span>
              <span>Silent Zone · Seat #14</span>
              <span className="lp-mono">Morning (6AM–12PM)</span>
            </div>
          </div>

          <div className="lp-id-foot">
            <span className="lp-id-valid">
              <span className="lp-chip-dot" aria-hidden="true" />
              Valid · Active Pass
            </span>
            <span className="lp-mono">QR Check-in</span>
          </div>
        </div>
      </div>
    );
  }

  if (slideIndex === 2) {
    return (
      <div className="lp-slide-inner lp-slide-fees">
        <div className="lp-slide-bar">
          <div>
            <strong>Fee Desk &amp; Due Alerts</strong>
            <span>Tap reminder to notify on WhatsApp</span>
          </div>
          <span className="lp-demo-pill">DEMO</span>
        </div>

        <div className="lp-fee-rows">
          {FEE_ROWS.map((r) => (
            <div key={r.seat} className="lp-fee-row">
              <span className="lp-mono lp-fee-seat">{r.seat}</span>
              <span className="lp-fee-name">{r.name}</span>
              <span className="lp-mono lp-fee-amt">{r.amount}</span>
              <span className={`lp-fee-badge is-${r.tone}`}>
                <span className={`lp-m-dot is-${r.tone === 'amber' ? 'due' : 'available'}`} aria-hidden="true" />
                <span>{r.status}</span>
              </span>
            </div>
          ))}
        </div>

        <div className="lp-wa-bubble">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
          <span>“Namaste Aman, Seat #09 ki fee (₹800) due hai. Kripya renewal karein.”</span>
        </div>
      </div>
    );
  }

  return (
    <div className="lp-slide-inner lp-slide-profit">
      <div className="lp-slide-bar">
        <div>
          <strong>Income vs Expense (Illustrative)</strong>
          <span>6-month branch P&amp;L snapshot</span>
        </div>
        <span className="lp-demo-pill">DEMO</span>
      </div>

      <div className="lp-profit-chart" role="img" aria-label="6-month illustrative income versus expense bar chart">
        {PROFIT_BARS.map((b, idx) => (
          <div key={b.label} className="lp-bar-pair">
            <div className="lp-bars-col">
              <span
                className="lp-bar is-income"
                style={{ '--bar-h': b.inc, '--bar-delay': `${idx * 100}ms` }}
              />
              <span
                className="lp-bar is-expense"
                style={{ '--bar-h': b.exp, '--bar-delay': `${idx * 100 + 60}ms` }}
              />
            </div>
            <span className="lp-mono lp-bar-lbl">{b.label}</span>
          </div>
        ))}
      </div>

      <div className="lp-matrix-legend">
        <span><i className="lp-m-dot is-occupied" aria-hidden="true" /> Income (Example)</span>
        <span><i className="lp-m-dot is-due" aria-hidden="true" /> Expense (Example)</span>
      </div>
    </div>
  );
}
