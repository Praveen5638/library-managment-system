import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Download,
  MessageCircle,
  Plus,
  QrCode,
  TrendingUp,
  Users,
  Wallet
} from 'lucide-react';
import { useApp } from '../lib/store';
import { SHIFTS } from '../lib/constants';
import {
  attendanceStats,
  daysUntil,
  downloadCSV,
  feeState,
  fmtDate,
  fmtDuration,
  fmtTime,
  formatCompactINR,
  formatINR,
  lastMonths,
  liveCheckIns,
  monthKeyOf,
  monthLabel,
  pad2,
  shiftOccupancy,
  sum,
  todayKey,
  waLink,
  zoneOccupancy
} from '../lib/utils';
import { Avatar, Badge, Button, MiniBars, PageHead, Progress, Ring, Stat, timeAgo } from '../components/ui';
import { EmptyDeskArt, ZeroDuesArt } from '../components/illustrations';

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
  const { state, branch, branchMembers, dispatch } = useApp();
  const navigate = useNavigate();
  const [shift, setShift] = useState(currentShiftId());

  const today = todayKey();
  const month = monthKeyOf();

  const data = useMemo(() => {
    const monthPayments = state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(month));
    const revenue = sum(monthPayments, (p) => p.amount);
    const monthExpenses = state.expenses.filter((e) => e.branchId === branch.id && e.date.startsWith(month));
    const expenses = sum(monthExpenses, (e) => e.amount);
    const todaySessions = state.attendance.filter((a) => a.branchId === branch.id && a.date === today);
    const openNow = todaySessions.filter((a) => !a.outAt);
    const uniqueInToday = new Set(todaySessions.map((a) => a.memberId));
    const dues = branchMembers.filter((m) => ['overdue', 'pending'].includes(feeState(m)));
    const expiring = branchMembers.filter((m) => feeState(m) === 'expiring');
    const occupancy = shiftOccupancy(branchMembers, shift);

    const revenueTrend = lastMonths(6).map((key) => ({
      label: monthLabel(key).split(' ')[0],
      value: sum(
        state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(key)),
        (p) => p.amount
      )
    }));

    const feed = [...todaySessions]
      .sort((a, b) => new Date(b.inAt) - new Date(a.inAt))
      .slice(0, 7)
      .map((s) => ({
        session: s,
        member: branchMembers.find((m) => m.id === s.memberId) || state.members.find((m) => m.id === s.memberId)
      }));

    return {
      revenue,
      expenses,
      profit: revenue - expenses,
      paymentCount: monthPayments.length,
      openNow,
      uniqueInToday: uniqueInToday.size,
      dues,
      expiring,
      occupancy,
      revenueTrend,
      feed,
      newThisMonth: branchMembers.filter((m) => (m.startedAt || '').startsWith(month)).length,
      zones: zoneOccupancy(branchMembers, shift)
    };
  }, [state, branchMembers, branch.id, month, today, shift]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const duesCount = data.dues.length + data.expiring.length;

  const exportSnapshot = () => {
    downloadCSV(
      `studydesk-dashboard-${branch.id}-${today}.csv`,
      ['Metric', 'Value'],
      [
        ['Branch', branch.name],
        ['Monthly collection', data.revenue],
        ['Monthly expenses', data.expenses],
        ['Net profit', data.profit],
        ['Checked in now', data.openNow.length],
        ['Members', branchMembers.length],
        ['Overdue / pending', data.dues.length],
        ['Expiring in 3 days', data.expiring.length],
        ['Vacant seats (' + shift + ')', data.occupancy.vacant]
      ]
    );
  };

  return (
    <>
      <PageHead
        title={`${greeting}, Manager`}
        subtitle={`${branch.name} · ${fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })} · ${
          data.openNow.length
        } student${data.openNow.length === 1 ? '' : 's'} currently inside`}
        chip={<Badge tone="green" dot>Live floor</Badge>}
        actions={
          <>
            <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={exportSnapshot}>Snapshot</Button>
            <Button size="sm" icon={<Plus size={15} />} onClick={() => navigate('/onboarding')}>New admission</Button>
          </>
        }
      />

      <section className="stat-grid">
        <Stat
          label="Collection this month"
          value={data.revenue}
          format={(n) => formatINR(n)}
          tone="indigo"
          delay={0}
          icon={<Wallet size={17} />}
          sub={`${data.paymentCount} receipts issued`}
          foot={<span className="stat-note">Net profit <strong>{formatINR(data.profit)}</strong> after {formatINR(data.expenses)} expenses</span>}
        />
        <Stat
          label="Students inside now"
          value={data.openNow.length}
          tone="green"
          delay={90}
          pulse
          icon={<Users size={17} />}
          sub={`${data.uniqueInToday} checked in today`}
          foot={<span className="stat-note">{branchMembers.length - data.uniqueInToday} yet to arrive today</span>}
        />
        <Stat
          label={`Vacant · ${shift}`}
          value={data.occupancy.vacant}
          tone="slate"
          delay={180}
          format={(n) => `${Math.round(n)} / ${data.occupancy.total}`}
          icon={<CalendarDays size={17} />}
          sub={`${data.occupancy.pct}% occupied`}
          foot={<Progress value={data.occupancy.pct} tone="indigo" height={6} />}
        />
        <Stat
          label="Fees needing action"
          value={duesCount}
          tone="coral"
          delay={270}
          icon={<TrendingUp size={17} />}
          sub={`${data.dues.length} overdue/pending · ${data.expiring.length} expiring`}
          foot={<span className="stat-note">1-click reminders ready on the fees desk</span>}
        />
      </section>

      <section className="dash-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Shift occupancy</h3>
              <p>Live seat utilisation across all five shift windows.</p>
            </div>
            <Button variant="ghost" size="sm" trailing={<ArrowRight size={14} />} onClick={() => navigate('/seats')}>
              Seat map
            </Button>
          </div>
          <div className="occ-list">
            {SHIFTS.map((s) => {
              const occ = shiftOccupancy(branchMembers, s.id);
              return (
                <div key={s.id} className={`occ-row${shift === s.id ? ' current' : ''}`}>
                  <div className="occ-name">
                    <strong>{s.label}</strong>
                    <span className="mono">{s.time}</span>
                  </div>
                  <div className="occ-bar">
                    <Progress value={occ.pct} tone={s.id === 'Full Day' ? 'violet' : s.id === 'Night' ? 'slate' : 'indigo'} height={7} />
                  </div>
                  <div className="occ-num mono">{pad2(occ.occupied)}<span>/{occ.total}</span></div>
                </div>
              );
            })}
          </div>
          <div className="dash-tip">
            <span className="tip-icon">i</span>
            Night (10 PM–6 AM) and Full Day (6 AM–10 PM) overlap only at the boundary, so one seat can serve both shifts.
          </div>
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Live floor activity</h3>
              <p>Today&apos;s check-ins and exits, newest first.</p>
            </div>
            <span className="live-chip"><i className="live-dot" /> Realtime</span>
          </div>
          {data.feed.length ? (
            <ul className="feed">
              {data.feed.map(({ session, member }) => {
                if (!member) return null;
                const zone = member.zoneId;
                const open = !session.outAt;
                return (
                  <li key={session.id} className={open ? 'open' : ''}>
                    <Avatar name={member.name} photo={member.photo} size={34} />
                    <div className="feed-main">
                      <strong>{member.name}</strong>
                      <span>Seat {pad2(member.seat)} · {member.shift} · {zone === 'ac' ? 'AC Hall' : zone === 'silent' ? 'Silent Zone' : 'Discussion Zone'}</span>
                    </div>
                    <div className="feed-meta">
                      <span className="mono">{fmtTime(session.inAt)}</span>
                      {open ? (
                        <Badge tone="green" dot>Inside</Badge>
                      ) : (
                        <span className="mono exit">{fmtTime(session.outAt)}</span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="empty-feed">
              <EmptyDeskArt height={130} />
              <p>No check-ins yet today. The desk is quiet — for now.</p>
            </div>
          )}
          <div className="feed-foot">
            <button className="link-btn" onClick={() => navigate('/attendance')}>Open attendance register <ArrowUpRight size={13} /></button>
          </div>
        </div>
      </section>

      <section className="dash-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Fee follow-ups</h3>
              <p>Overdue and expiring members, ready for a WhatsApp nudge.</p>
            </div>
            <Button variant="ghost" size="sm" trailing={<ArrowRight size={14} />} onClick={() => navigate('/fees')}>All fees</Button>
          </div>

          {data.dues.length === 0 && data.expiring.length === 0 ? (
            <div className="zero-dues">
              <ZeroDuesArt size={132} />
              <div>
                <h4>Zero dues. All caught up.</h4>
                <p>Every active member has a valid seat and no pending balance. Send the team a chai break.</p>
              </div>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table compact">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Seat</th>
                    <th>Amount</th>
                    <th>Validity</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {[...data.dues, ...data.expiring]
                    .sort((a, b) => daysUntil(a.validTill) - daysUntil(b.validTill))
                    .slice(0, 5)
                    .map((m) => {
                      const st = feeState(m);
                      const left = daysUntil(m.validTill);
                      return (
                        <tr key={m.id}>
                          <td>
                            <div className="cell-user">
                              <Avatar name={m.name} photo={m.photo} size={30} />
                              <div>
                                <strong>{m.name}</strong>
                                <span>{m.exam}</span>
                              </div>
                            </div>
                          </td>
                          <td className="mono">#{pad2(m.seat)}</td>
                          <td className="mono">{formatINR(m.monthlyFee)}</td>
                          <td>
                            <Badge tone={st === 'overdue' ? 'coral' : st === 'pending' ? 'indigo' : 'amber'} dot>
                              {left < 0 ? `${Math.abs(left)}d overdue` : `${left}d left`}
                            </Badge>
                          </td>
                          <td>
                            <div className="row-actions">
                              <a
                                className="icon-btn"
                                href={waLink(m.phone, `Hello ${m.name}, your fee at ${branch.name} is pending. Valid till ${fmtDate(m.validTill)}.`)}
                                target="_blank"
                                rel="noreferrer"
                                title="WhatsApp reminder"
                              >
                                <MessageCircle size={15} />
                              </a>
                              <button className="link-btn" onClick={() => navigate('/fees')}>Collect</button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-head">
            <div>
              <h3>Zone health</h3>
              <p>Occupancy split for the {shift} shift.</p>
            </div>
            <select className="select select-sm" value={shift} onChange={(e) => setShift(e.target.value)} aria-label="Shift">
              {SHIFTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
          <div className="zone-health">
            {data.zones.map((z) => (
              <div key={z.id} className="zone-health-row">
                <Ring value={z.pct} size={54} stroke={6} tone={z.tone}>
                  <span className="mono">{z.pct}%</span>
                </Ring>
                <div className="zone-health-info">
                  <strong>{z.name}</strong>
                  <span>{z.occupied} occupied · {z.vacant} vacant</span>
                </div>
                <span className="zone-health-floor">{z.floor}</span>
              </div>
            ))}
          </div>
          <div className="quick-grid">
            <button className="quick-action" onClick={() => navigate('/onboarding')}>
              <span className="qa-icon tone-indigo"><Plus size={16} /></span>
              <span><strong>Admit student</strong><span>3-step wizard</span></span>
            </button>
            <button className="quick-action" onClick={() => navigate('/attendance')}>
              <span className="qa-icon tone-green"><QrCode size={16} /></span>
              <span><strong>Scan pass</strong><span>QR check-in</span></span>
            </button>
            <button className="quick-action" onClick={() => navigate('/fees')}>
              <span className="qa-icon tone-coral"><Wallet size={16} /></span>
              <span><strong>Collect fee</strong><span>Receipt + GST</span></span>
            </button>
            <button className="quick-action" onClick={exportSnapshot}>
              <span className="qa-icon tone-amber"><Download size={16} /></span>
              <span><strong>Export</strong><span>CSV snapshot</span></span>
            </button>
          </div>
        </div>
      </section>

      <section className="dash-grid triple">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Revenue trend</h3>
              <p>Fee collections over the last 6 months.</p>
            </div>
            <Badge tone="green">{formatCompactINR(data.revenue)} this month</Badge>
          </div>
          <MiniBars data={data.revenueTrend} height={150} format={(v) => formatINR(v)} />
        </div>
        <div className="card mini-list-card">
          <h3>Desk checklist</h3>
          <ul className="checklist">
            <li className={data.dues.length ? '' : 'done'}>
              <span className="check" /><span>Follow up {data.dues.length || 'all'} overdue members</span>
            </li>
            <li className={data.expiring.length ? '' : 'done'}>
              <span className="check" /><span>Send {data.expiring.length || 'no'} expiring-in-3-days reminders</span>
            </li>
            <li>
              <span className="check" /><span>{data.newThisMonth} new admissions this month</span>
            </li>
            <li>
              <span className="check" /><span>{data.zones.reduce((t, z) => t + z.vacant, 0)} seats still open for {shift}</span>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}