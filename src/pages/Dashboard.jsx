import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Plus,
  QrCode,
  TrendingUp,
  Users,
  Wallet
} from 'lucide-react';
import { useApp } from '../lib/store';
import { SHIFTS, SHIFT_MAP } from '../lib/constants';
import {
  daysUntil,
  downloadCSV,
  feeState,
  fmtDate,
  fmtDuration,
  fmtTime,
  formatCompactINR,
  formatINR,
  lastMonths,
  monthKeyOf,
  monthLabel,
  occupantForShift,
  pad2,
  SEATS,
  sessionMinutes,
  shiftOccupancy,
  sum,
  todayKey,
  waLink,
  zoneOccupancy
} from '../lib/utils';
import { Avatar, Badge, Button, MiniBars, Progress } from '../components/ui';
import { ZeroDuesArt } from '../components/illustrations';
import {
  AttendanceQrIllustration,
  FeeReceiptIllustration,
  SeatAvailabilityRing,
  StudyRoomMiniMap
} from '../components/DashboardGraphics';

function currentShiftId() {
  const d = new Date();
  const m = d.getHours() * 60 + d.getMinutes();
  if (m >= 360 && m < 720) return 'Morning';
  if (m >= 720 && m < 1080) return 'Afternoon';
  if (m >= 1080 && m < 1320) return 'Evening';
  if (m >= 1320 || m < 360) return 'Night';
  return 'Morning';
}

export default function Dashboard() {
  const { state, branch, branchMembers } = useApp();
  const navigate = useNavigate();
  const [shift, setShift] = useState(currentShiftId);

  const today = todayKey();
  const month = monthKeyOf();

  const data = useMemo(() => {
    const monthPayments = state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(month));
    const todayPayments = state.payments.filter((p) => p.branchId === branch.id && p.date === today);
    const revenue = sum(monthPayments, (p) => p.amount);
    const todayRevenue = sum(todayPayments, (p) => p.amount);
    const monthExpenses = state.expenses.filter((e) => e.branchId === branch.id && e.date.startsWith(month));
    const expenses = sum(monthExpenses, (e) => e.amount);
    const todaySessions = state.attendance.filter((a) => a.branchId === branch.id && a.date === today);
    const openNow = todaySessions.filter((a) => !a.outAt);
    const uniqueInToday = new Set(todaySessions.map((a) => a.memberId));

    const overdue = branchMembers.filter((m) => feeState(m) === 'overdue');
    const pending = branchMembers.filter((m) => feeState(m) === 'pending');
    const expiring = branchMembers.filter((m) => feeState(m) === 'expiring');
    const pendingAmount = sum([...overdue, ...pending, ...expiring], (m) => m.monthlyFee || 0);

    const occupancy = shiftOccupancy(branchMembers, shift);
    const allShifts = SHIFTS.map((s) => ({
      ...s,
      ...shiftOccupancy(branchMembers, s.id)
    }));
    const bestShift = [...allShifts].sort((a, b) => b.vacant - a.vacant)[0];

    const modeTotals = monthPayments.reduce((acc, p) => {
      const key = p.mode || 'Other';
      acc[key] = (acc[key] || 0) + p.amount;
      return acc;
    }, {});

    const revenueTrend = lastMonths(6).map((key) => ({
      label: monthLabel(key).split(' ')[0],
      value: sum(
        state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(key)),
        (p) => p.amount
      )
    }));

    const feed = [...todaySessions]
      .sort((a, b) => new Date(b.inAt) - new Date(a.inAt))
      .slice(0, 6)
      .map((s) => ({
        session: s,
        member: branchMembers.find((m) => m.id === s.memberId) || state.members.find((m) => m.id === s.memberId)
      }));

    const seatGlyphs = SEATS.map((seat) => {
      const occ = occupantForShift(branchMembers, seat.id, shift);
      const st = !occ ? 'vacant' : feeState(occ) === 'paid' ? 'occupied' : 'due';
      const fullDayLock = Boolean(occ && occ.shift === 'Full Day' && shift !== 'Full Day');
      return { seat, occ, st, fullDayLock };
    });

    const alerts = [];
    if (overdue.length > 0) {
      alerts.push({
        id: 'overdue',
        tone: 'coral',
        title: `${overdue.length} overdue fee${overdue.length > 1 ? 's' : ''} requiring follow-up`,
        meta: `${formatINR(sum(overdue, (m) => m.monthlyFee || 0))} pending collection`,
        cta: 'Review dues',
        to: '/fees'
      });
    }
    if (expiring.length > 0) {
      alerts.push({
        id: 'expiring',
        tone: 'amber',
        title: `${expiring.length} membership${expiring.length > 1 ? 's' : ''} expiring within 3 days`,
        meta: 'Send WhatsApp renewal reminders before seat expiry',
        cta: 'Open fees',
        to: '/fees'
      });
    }
    if (occupancy.vacant > 0) {
      alerts.push({
        id: 'vacant',
        tone: 'indigo',
        title: `${occupancy.vacant} vacant seat${occupancy.vacant > 1 ? 's' : ''} open in ${shift}`,
        meta: `Best capacity: ${bestShift.label} (${bestShift.vacant} open)`,
        cta: 'Seat matrix',
        to: '/seats'
      });
    }

    return {
      revenue,
      todayRevenue,
      todayPaymentCount: todayPayments.length,
      expenses,
      profit: revenue - expenses,
      paymentCount: monthPayments.length,
      openNow,
      uniqueInToday: uniqueInToday.size,
      overdue,
      pending,
      expiring,
      pendingAmount,
      occupancy,
      allShifts,
      bestShift,
      modeTotals,
      revenueTrend,
      feed,
      seatGlyphs,
      alerts,
      zones: zoneOccupancy(branchMembers, shift),
      newThisMonth: branchMembers.filter((m) => (m.startedAt || '').startsWith(month)).length
    };
  }, [state, branchMembers, branch.id, month, today, shift]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const duesCount = data.overdue.length + data.pending.length + data.expiring.length;

  const exportSnapshot = () => {
    downloadCSV(
      `studydesk-dashboard-${branch.id}-${today}.csv`,
      ['Metric', 'Value'],
      [
        ['Branch', branch.name],
        ['Monthly collection', data.revenue],
        ['Today collection', data.todayRevenue],
        ['Monthly expenses', data.expenses],
        ['Net profit', data.profit],
        ['Checked in now', data.openNow.length],
        ['Members', branchMembers.length],
        ['Overdue / pending', data.overdue.length + data.pending.length],
        ['Expiring in 3 days', data.expiring.length],
        ['Vacant seats (' + shift + ')', data.occupancy.vacant]
      ]
    );
  };

  return (
    <div className="home-dash">
      {/* SECTION A — WELCOME HERO */}
      <section className="home-hero home-reveal">
        <div className="home-hero-main">
          <div className="home-hero-eyebrow">
            <span>YOUR LIBRARY AT A GLANCE</span>
            <Badge tone="indigo">{branch.name}</Badge>
            <span className="home-hero-date">{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</span>
          </div>
          <h1>{greeting}, Manager</h1>
          <p className="home-hero-sub">
            Here’s what’s happening across your study spaces today —{' '}
            <strong className="tabular-nums">{data.openNow.length}</strong> member{data.openNow.length === 1 ? '' : 's'} currently inside and{' '}
            <strong className="tabular-nums">{data.occupancy.vacant}</strong> seats open for {shift}.
          </p>
          <div className="home-hero-actions">
            <Button icon={<Plus size={16} />} onClick={() => navigate('/onboarding')}>
              New Admission
            </Button>
            <Button variant="outline" icon={<QrCode size={16} />} onClick={() => navigate('/attendance')}>
              Scan Attendance
            </Button>
            <Button variant="ghost" size="sm" icon={<Download size={14} />} onClick={exportSnapshot}>
              Export Snapshot
            </Button>
          </div>
        </div>

        <StudyRoomMiniMap
          occupied={data.occupancy.occupied}
          total={data.occupancy.total}
          due={data.overdue.length + data.expiring.length}
        />
      </section>

      {/* SECTION B — 4-COLUMN KPI STRIP */}
      <section className="home-kpis" aria-label="Key operational metrics">
        <article className="home-kpi home-reveal" style={{ animationDelay: '55ms' }}>
          <div className="home-kpi-head">
            <span>Seat Occupancy ({shift})</span>
            <span className="home-kpi-icon tone-indigo"><CalendarDays size={16} /></span>
          </div>
          <div className="home-kpi-val tabular-nums">
            {data.occupancy.occupied} <small>/ {data.occupancy.total}</small>
          </div>
          <div className="home-kpi-meta">
            <span>{data.occupancy.vacant} seats vacant ({data.occupancy.pct}% full)</span>
            <Progress value={data.occupancy.pct} tone="indigo" height={5} />
          </div>
          <button className="home-kpi-link" onClick={() => navigate('/seats')}>
            View Seat Matrix <ArrowRight size={13} />
          </button>
        </article>

        <article className="home-kpi home-reveal" style={{ animationDelay: '110ms' }}>
          <div className="home-kpi-head">
            <span>Currently Checked In</span>
            <span className="home-kpi-icon tone-green"><Users size={16} /></span>
          </div>
          <div className="home-kpi-val tabular-nums">
            {data.openNow.length}
            <i className="home-live-dot" aria-hidden="true" />
          </div>
          <div className="home-kpi-meta">
            <span>of {branchMembers.length} active members · {data.uniqueInToday} visited today</span>
          </div>
          <button className="home-kpi-link" onClick={() => navigate('/attendance')}>
            Open Attendance <ArrowRight size={13} />
          </button>
        </article>

        <article className="home-kpi home-reveal" style={{ animationDelay: '165ms' }}>
          <div className="home-kpi-head">
            <span>Fees Collected (Month)</span>
            <span className="home-kpi-icon tone-indigo"><Wallet size={16} /></span>
          </div>
          <div className="home-kpi-val tabular-nums">{formatINR(data.revenue)}</div>
          <div className="home-kpi-meta">
            <span>Today: {formatINR(data.todayRevenue)} · {data.paymentCount} receipts</span>
          </div>
          <button className="home-kpi-link" onClick={() => navigate('/fees')}>
            Open Fee Desk <ArrowRight size={13} />
          </button>
        </article>

        <article
          className={`home-kpi home-reveal ${data.overdue.length > 0 ? 'is-coral' : duesCount > 0 ? 'is-amber' : ''}`}
          style={{ animationDelay: '220ms' }}
        >
          <div className="home-kpi-head">
            <span>Pending Dues</span>
            <span className={`home-kpi-icon ${data.overdue.length > 0 ? 'tone-coral' : 'tone-amber'}`}>
              <TrendingUp size={16} />
            </span>
          </div>
          <div className="home-kpi-val tabular-nums">{formatINR(data.pendingAmount)}</div>
          <div className="home-kpi-meta">
            <span>{data.overdue.length} overdue · {data.expiring.length} due in ≤3d</span>
          </div>
          <button className="home-kpi-link" onClick={() => navigate('/fees')}>
            Review Dues <ArrowRight size={13} />
          </button>
        </article>
      </section>

      {/* SECTION C — SHIFT-WISE OCCUPANCY OVERVIEW (7 + 5 COLS) */}
      <section className="home-grid-12">
        <div className="home-card home-occ-panel">
          <div className="home-card-head">
            <div>
              <h3>Seat Availability</h3>
              <p>A quick view of capacity across today’s shifts.</p>
            </div>
            <Button variant="ghost" size="sm" trailing={<ArrowRight size={14} />} onClick={() => navigate('/seats')}>
              Open Seat Matrix
            </Button>
          </div>

          <div className="home-shift-tabs" role="tablist" aria-label="Select shift">
            {data.allShifts.map((s) => (
              <button
                key={s.id}
                role="tab"
                aria-selected={shift === s.id}
                className={`home-shift-pill ${shift === s.id ? 'active' : ''}`}
                onClick={() => setShift(s.id)}
              >
                <span>{s.label}</span>
                <strong className="tabular-nums">{s.vacant} open</strong>
              </button>
            ))}
          </div>

          <div className="home-glyph-wrap">
            <div className="home-glyph-grid" role="img" aria-label={`${data.occupancy.occupied} occupied and ${data.occupancy.vacant} vacant seats in ${shift}`}>
              {data.seatGlyphs.map(({ seat, occ, st, fullDayLock }) => (
                <button
                  key={seat.id}
                  type="button"
                  onClick={() => navigate('/seats')}
                  className={`home-glyph is-${st}${fullDayLock ? ' is-locked' : ''}`}
                  title={occ ? `Seat ${pad2(seat.id)}: ${occ.name} (${occ.shift})` : `Seat ${pad2(seat.id)}: Available`}
                  aria-label={occ ? `Seat ${pad2(seat.id)} occupied by ${occ.name}` : `Seat ${pad2(seat.id)} available`}
                >
                  {fullDayLock ? <Lock size={9} /> : pad2(seat.id)}
                </button>
              ))}
            </div>
            <div className="home-glyph-legend">
              <span><i className="leg-dot is-vacant" /> Available</span>
              <span><i className="leg-dot is-occupied" /> Occupied</span>
              <span><i className="leg-dot is-due" /> Fee due / Expiring</span>
              <span><i className="leg-dot is-locked" /> Full-Day lock</span>
            </div>
          </div>

          <div className="home-zone-strip">
            {data.zones.map((z) => (
              <div key={z.id} className="home-zone-chip">
                <span>{z.name}</span>
                <strong className="tabular-nums">{z.vacant}/{z.total} open</strong>
              </div>
            ))}
          </div>
        </div>

        <div className="home-card home-shift-summary">
          <div className="home-card-head">
            <div>
              <h3>{SHIFT_MAP[shift]?.label} Summary</h3>
              <p className="tabular-nums">{SHIFT_MAP[shift]?.time}</p>
            </div>
            <Badge tone={data.occupancy.vacant > 0 ? 'green' : 'coral'}>
              {data.occupancy.vacant > 0 ? `${data.occupancy.vacant} Vacant` : 'Full'}
            </Badge>
          </div>

          <div className="home-ring-box">
            <SeatAvailabilityRing
              pct={data.occupancy.pct}
              occupied={data.occupancy.occupied}
              total={data.occupancy.total}
            />
            <div className="home-ring-stats">
              <div><span>Total Seats</span><strong className="tabular-nums">{data.occupancy.total}</strong></div>
              <div><span>Occupied</span><strong className="tabular-nums">{data.occupancy.occupied}</strong></div>
              <div><span>Vacant Now</span><strong className="tabular-nums green-text">{data.occupancy.vacant}</strong></div>
            </div>
          </div>

          <div className="home-insight-box">
            <CheckCircle2 size={16} />
            <div>
              <strong>Best availability: {data.bestShift.label}</strong>
              <span>{data.bestShift.vacant} seats open ({data.bestShift.pct}% occupied). Full-Day bookings lock Morning, Afternoon &amp; Evening slots.</span>
            </div>
          </div>

          <Button className="home-full-btn" trailing={<ArrowRight size={15} />} onClick={() => navigate('/seats')}>
            Open Full Seat Matrix
          </Button>
        </div>

        {/* SECTION D — TODAY'S ATTENDANCE ACTIVITY (6 COLS) */}
        <div className="home-card home-att-panel">
          <div className="home-card-head">
            <div>
              <h3>Today’s Attendance</h3>
              <p>Latest member check-ins and check-outs.</p>
            </div>
            <Button variant="ghost" size="sm" trailing={<ArrowRight size={14} />} onClick={() => navigate('/attendance')}>
              View Attendance
            </Button>
          </div>

          {data.feed.length > 0 ? (
            <ul className="home-att-list">
              {data.feed.map(({ session, member }) => {
                if (!member) return null;
                const isInside = !session.outAt;
                const mins = sessionMinutes(session);
                return (
                  <li key={session.id} className="home-att-row">
                    <Avatar name={member.name} photo={member.photo} size={34} />
                    <div className="home-att-info">
                      <strong>{member.name}</strong>
                      <span className="tabular-nums">
                        <span className="mono">{member.memberId}</span> · Seat {pad2(member.seat)} · {member.shift}
                      </span>
                    </div>
                    <div className="home-att-right">
                      <Badge tone={isInside ? 'green' : 'slate'} dot>
                        {isInside ? <LogIn size={11} /> : <LogOut size={11} />}
                        {isInside ? 'Checked in' : 'Checked out'}
                      </Badge>
                      <span className="mono home-att-time">
                        {fmtTime(isInside ? session.inAt : session.outAt)}
                        {!isInside && mins > 0 ? ` · ${fmtDuration(mins)}` : ''}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="home-empty-box">
              <AttendanceQrIllustration />
              <div>
                <strong>No attendance activity yet today</strong>
                <p>Scan a member QR pass at the desk to record the first check-in.</p>
              </div>
              <Button size="sm" onClick={() => navigate('/attendance')}>Open Attendance</Button>
            </div>
          )}
        </div>

        {/* SECTION E — FEE COLLECTION & PENDING DUES (6 COLS) */}
        <div className="home-card home-fin-panel">
          <div className="home-card-head">
            <div>
              <h3>Fee Collection &amp; Dues</h3>
              <p>6-month collection trend and pending follow-ups.</p>
            </div>
            <Button variant="ghost" size="sm" trailing={<ArrowRight size={14} />} onClick={() => navigate('/fees')}>
              Open Fee Management
            </Button>
          </div>

          <div className="home-fin-top">
            <div>
              <span className="home-fin-label">This Month ({data.paymentCount} receipts)</span>
              <strong className="home-fin-val tabular-nums">{formatINR(data.revenue)}</strong>
            </div>
            <div className="home-mode-chips">
              {Object.entries(data.modeTotals).map(([mode, amt]) => (
                <span key={mode} className="home-mode-chip tabular-nums">
                  {mode}: <strong>{formatCompactINR(amt)}</strong>
                </span>
              ))}
            </div>
          </div>

          {data.revenueTrend.some((t) => t.value > 0) ? (
            <MiniBars data={data.revenueTrend} height={112} format={(v) => formatINR(v)} />
          ) : (
            <div className="home-empty-box compact">
              <FeeReceiptIllustration />
              <div><strong>No fee receipts recorded yet</strong></div>
            </div>
          )}

          <div className="home-dues-block">
            <div className="home-dues-head">
              <strong>Pending Follow-ups ({duesCount})</strong>
              <span className="tabular-nums">{data.overdue.length} overdue · {data.expiring.length} due soon</span>
            </div>

            {duesCount === 0 ? (
              <div className="home-zero-dues">
                <ZeroDuesArt size={68} />
                <div>
                  <strong>Zero dues. All caught up.</strong>
                  <span>Every active member has a valid seat and cleared balance.</span>
                </div>
              </div>
            ) : (
              <ul className="home-dues-list">
                {[...data.overdue, ...data.pending, ...data.expiring]
                  .sort((a, b) => daysUntil(a.validTill) - daysUntil(b.validTill))
                  .slice(0, 4)
                  .map((m) => {
                    const st = feeState(m);
                    const left = daysUntil(m.validTill);
                    return (
                      <li key={m.id} className="home-due-row">
                        <Avatar name={m.name} photo={m.photo} size={28} />
                        <div className="home-due-info">
                          <strong>{m.name}</strong>
                          <span className="mono">Seat #{pad2(m.seat)} · {formatINR(m.monthlyFee)}</span>
                        </div>
                        <Badge tone={st === 'overdue' ? 'coral' : st === 'pending' ? 'indigo' : 'amber'}>
                          {left < 0 ? `${Math.abs(left)}d overdue` : `${left}d left`}
                        </Badge>
                        <a
                          className="icon-btn"
                          href={waLink(m.phone, `Hello ${m.name}, your fee at ${branch.name} is pending. Valid till ${fmtDate(m.validTill)}.`)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Send WhatsApp reminder to ${m.name}`}
                          title="Send WhatsApp reminder"
                        >
                          <MessageCircle size={15} />
                        </a>
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        </div>

        {/* SECTION F — QUICK ACTIONS (5 COLS) */}
        <div className="home-card home-qa-panel">
          <div className="home-card-head">
            <div>
              <h3>Quick Actions</h3>
              <p>Frequent reception &amp; desk shortcuts.</p>
            </div>
          </div>

          <div className="home-qa-grid">
            <button className="home-qa-tile" onClick={() => navigate('/onboarding')}>
              <span className="qa-icon tone-indigo"><Plus size={16} /></span>
              <div><strong>New Admission</strong><span>3-step KYC &amp; QR pass</span></div>
            </button>
            <button className="home-qa-tile" onClick={() => navigate('/attendance')}>
              <span className="qa-icon tone-green"><QrCode size={16} /></span>
              <div><strong>Scan Attendance</strong><span>QR check-in / out</span></div>
            </button>
            <button className="home-qa-tile" onClick={() => navigate('/fees')}>
              <span className="qa-icon tone-amber"><Wallet size={16} /></span>
              <div><strong>Collect Fee</strong><span>Receipts &amp; dues</span></div>
            </button>
            <button className="home-qa-tile" onClick={() => navigate('/seats')}>
              <span className="qa-icon tone-indigo"><CalendarDays size={16} /></span>
              <div><strong>Vacant Seats</strong><span>Shift-wise matrix</span></div>
            </button>
            <button className="home-qa-tile" onClick={() => navigate('/operations')}>
              <span className="qa-icon tone-slate"><Lock size={16} /></span>
              <div><strong>Assign Locker</strong><span>Lockers &amp; P&amp;L</span></div>
            </button>
            <button className="home-qa-tile" onClick={exportSnapshot}>
              <span className="qa-icon tone-green"><Download size={16} /></span>
              <div><strong>Export CSV</strong><span>Today’s snapshot</span></div>
            </button>
          </div>
        </div>

        {/* SECTION G — OPERATIONAL ALERTS & ACTIVITY (7 COLS) */}
        <div className="home-card home-alerts-panel">
          <div className="home-card-head">
            <div>
              <h3>Operational Alerts &amp; Summary</h3>
              <p>Prioritized items needing manager attention.</p>
            </div>
            <Badge tone={data.overdue.length > 0 ? 'coral' : 'green'}>
              {data.alerts.length} Active
            </Badge>
          </div>

          <div className="home-alerts-list">
            {data.alerts.map((al) => (
              <div key={al.id} className={`home-alert-row tone-${al.tone}`}>
                <span className="home-alert-icon">
                  {al.tone === 'coral' ? <AlertTriangle size={16} /> : al.tone === 'amber' ? <Clock size={16} /> : <CheckCircle2 size={16} />}
                </span>
                <div className="home-alert-body">
                  <strong>{al.title}</strong>
                  <span>{al.meta}</span>
                </div>
                <Button variant="outline" size="sm" trailing={<ArrowUpRight size={13} />} onClick={() => navigate(al.to)}>
                  {al.cta}
                </Button>
              </div>
            ))}
            <div className="home-alert-row tone-slate">
              <span className="home-alert-icon"><Users size={16} /></span>
              <div className="home-alert-body">
                <strong>{data.newThisMonth} new admissions this month</strong>
                <span>Net profit {formatINR(data.profit)} after {formatINR(data.expenses)} expenses</span>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/operations')}>P&amp;L</Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
