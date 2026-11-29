import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Flame,
  GraduationCap,
  Home,
  IndianRupee,
  KeyRound,
  LogIn,
  LogOut,
  MessageCircle,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Ticket,
  Trophy,
  Wrench
} from 'lucide-react';
import { useApp } from '../lib/store';
import { TICKET_CATEGORIES } from '../lib/constants';
import {
  attendanceStats,
  dateKey,
  daysUntil,
  feeState,
  fmtDate,
  fmtDuration,
  fmtTime,
  formatINR,
  leaderboard,
  pad2,
  sessionMinutes,
  todayKey,
  upiUri,
  zoneDef
} from '../lib/utils';
import { Avatar, Badge, Button, Field, Input, PageHead, Progress, Ring, Segmented, Select, Textarea, useToast } from '../components/ui';
import { IDCard } from '../components/IDCard';
import { ThemeToggle } from '../components/layout';
import { BrandMark, CelebrationCheck, ScanRings } from '../components/illustrations';

const SESSION_KEY = 'studydesk_portal_member';

export default function Portal() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
  const toast = useToast();

  const [memberId, setMemberId] = useState(() => {
    try { return sessionStorage.getItem(SESSION_KEY) || null; } catch { return null; }
  });
  const [tab, setTab] = useState('home');
  const [auth, setAuth] = useState({ step: 'phone', phone: '', sent: '', otp: '', input: '' });
  const [ticketForm, setTicketForm] = useState({ category: 'Wi-Fi', description: '' });
  const [installEvt, setInstallEvt] = useState(null);

  const member = state.members.find((m) => m.id === memberId) || null;
  const branch = state.branches.find((b) => b.id === member?.branchId) || null;
  const branchMembers = useMemo(
    () => (member ? state.members.filter((m) => m.branchId === member.branchId) : []),
    [state.members, member]
  );

  useEffect(() => {
    if (memberId && !member) {
      setMemberId(null);
      try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
    }
  }, [memberId, member]);

  useEffect(() => {
    if (member && state.activeBranchId !== member.branchId) {
      dispatch({ type: 'SET_BRANCH', branchId: member.branchId });
    }
  }, [member, state.activeBranchId, dispatch]);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallEvt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const login = () => {
    const phone = auth.phone.trim();
    const found = state.members.find((m) => m.phone === phone);
    if (!found) {
      toast('No member found with that WhatsApp number. Ask the desk to update your profile.', 'error');
      return;
    }
    const code = String(Math.floor(1000 + Math.random() * 9000));
    setAuth((a) => ({ ...a, step: 'otp', sent: code, otp: '' }));
    toast(`Demo OTP for ${found.name.split(' ')[0]}: ${code}`, 'info');
  };

  const verify = () => {
    const found = state.members.find((m) => m.phone === auth.phone.trim());
    if (!found) return;
    if (auth.otp !== auth.sent) {
      toast('That OTP does not match. Try again.', 'error');
      return;
    }
    setMemberId(found.id);
    try { sessionStorage.setItem(SESSION_KEY, found.id); } catch { /* ignore */ }
    dispatch({ type: 'SET_BRANCH', branchId: found.branchId });
    toast(`Welcome back, ${found.name.split(' ')[0]}!`);
  };

  const logout = () => {
    setMemberId(null);
    setAuth({ step: 'phone', phone: '', sent: '', otp: '', input: '' });
    setTab('home');
    try { sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  };

  const toManager = () => {
    dispatch({ type: 'SET_ROLE', role: 'manager' });
    navigate('/');
  };

  if (!member) {
    const demoMembers = state.members.filter((m) => m.branchId === state.activeBranchId).slice(0, 3);
    return (
      <div className="portal portal-login">
        <header className="portal-top">
          <div className="portal-brand">
            <BrandMark size={34} />
            <div><strong>StudyDesk</strong><span>Student portal</span></div>
          </div>
          <div className="row-actions">
            <ThemeToggle />
            <Button variant="outline" size="sm" icon={<ArrowLeft size={14} />} onClick={toManager}>Manager desk</Button>
          </div>
        </header>

        <div className="login-grid">
          <div className="login-copy">
            <Badge tone="indigo" dot>PWA ready · install to home screen</Badge>
            <h1>Your seat, streak &amp; fee pass — in one pocket.</h1>
            <p>
              Log in with the WhatsApp number registered at the library desk. See live study hours, monthly attendance,
              the leaderboard and raise Wi-Fi/AC tickets without queueing at reception.
            </p>
            <ul className="login-points">
              <li><CheckCircle2 size={16} /> Study-hour leaderboard with your rank</li>
              <li><CheckCircle2 size={16} /> Validity reminders with direct UPI payment</li>
              <li><CheckCircle2 size={16} /> QR member pass for entry and exit</li>
              <li><CheckCircle2 size={16} /> Maintenance tickets with status tracking</li>
            </ul>
            <div className="demo-phones">
              <span>Try a demo member:</span>
              {demoMembers.map((m) => (
                <button key={m.id} className="chip mono" onClick={() => setAuth((a) => ({ ...a, phone: m.phone, step: 'phone' }))}>
                  <Smartphone size={12} /> {m.phone}
                </button>
              ))}
            </div>
          </div>

          <div className="card login-card">
            <div className="login-card-head">
              <span className="login-icon"><KeyRound size={20} /></span>
              <div>
                <h3>{auth.step === 'phone' ? 'Member login' : 'Verify OTP'}</h3>
                <p>{auth.step === 'phone' ? 'We send a 4-digit code to WhatsApp.' : `Sent to +91 ${auth.phone}`}</p>
              </div>
            </div>

            {auth.step === 'phone' ? (
              <>
                <Field label="WhatsApp number" hint="No password needed — OTP only.">
                  <Input
                    value={auth.phone}
                    onChange={(e) => setAuth((a) => ({ ...a, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))}
                    placeholder="98XXXXXXXX"
                    inputMode="numeric"
                    onKeyDown={(e) => e.key === 'Enter' && login()}
                    className="mono"
                    autoFocus
                  />
                </Field>
                <Button className="block-btn" size="lg" icon={<LogIn size={16} />} onClick={login} disabled={auth.phone.length !== 10}>
                  Send OTP
                </Button>
              </>
            ) : (
              <>
                <Field label="4-digit OTP" hint="Demo mode: the code is shown to the desk manager.">
                  <Input
                    value={auth.otp}
                    onChange={(e) => setAuth((a) => ({ ...a, otp: e.target.value.replace(/\D/g, '').slice(0, 4) }))}
                    placeholder="••••"
                    className="mono otp-input"
                    inputMode="numeric"
                    onKeyDown={(e) => e.key === 'Enter' && verify()}
                    autoFocus
                  />
                </Field>
                <div className="otp-demo">Demo OTP <strong className="mono">{auth.sent}</strong></div>
                <Button className="block-btn" size="lg" icon={<ShieldCheck size={16} />} onClick={verify}>Verify &amp; open portal</Button>
                <button className="link-btn back-link" onClick={() => setAuth((a) => ({ ...a, step: 'phone', otp: '' }))}>
                  <ArrowLeft size={13} /> Change number
                </button>
              </>
            )}

            <div className="login-foot">
              <ScanRings size={54} />
              <span>Same QR pass you scan at the entrance works here — no separate app.</span>
            </div>
          </div>
        </div>

        <p className="portal-legal">StudyDesk Pro · Local-first demo · OTP is simulated for evaluation purposes.</p>
      </div>
    );
  }

  const zone = zoneDef(member.zoneId);
  const stats = attendanceStats(member, state.attendance);
  const stKey = feeState(member);
  const left = daysUntil(member.validTill);
  const myBoard = leaderboard(branchMembers, state.attendance, 999);
  const myIndex = myBoard.findIndex((b) => b.member.id === member.id);
  const rank = myIndex >= 0 ? myIndex + 1 : branchMembers.length;
  const topBoard = myBoard.slice(0, 8);
  if (myIndex >= 8) topBoard.push(myBoard[myIndex]);
  const myTickets = state.tickets.filter((t) => t.memberId === member.id);

  const now = new Date();
  const year = now.getFullYear();
  const monthIdx = now.getMonth();
  const firstDay = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const today = todayKey();
  const attendedDates = new Set(stats.attendedDays);
  const calendarCells = [
    ...Array.from({ length: firstDay }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
  ];

  const recentSessions = state.attendance
    .filter((a) => a.memberId === member.id)
    .sort((a, b) => new Date(b.inAt) - new Date(a.inAt))
    .slice(0, 8);

  const payLink = upiUri({
    pa: branch.upiId,
    pn: branch.name,
    am: member.monthlyFee,
    tn: `${member.memberId} seat ${pad2(member.seat)} renewal`
  });

  const submitTicket = () => {
    if (ticketForm.description.trim().length < 8) {
      toast('Describe the issue in a few words so the manager can act on it.', 'error');
      return;
    }
    dispatch({
      type: 'ADD_TICKET',
      ticket: {
        id: `tk_${Date.now()}`,
        branchId: branch.id,
        memberId: member.id,
        category: ticketForm.category,
        description: ticketForm.description.trim(),
        status: 'open',
        createdAt: new Date().toISOString()
      }
    });
    toast('Ticket submitted to the manager desk');
    setTicketForm({ category: 'Wi-Fi', description: '' });
  };

  const install = async () => {
    if (!installEvt) return;
    installEvt.prompt();
    const choice = await installEvt.userChoice;
    if (choice?.outcome === 'accepted') toast('StudyDesk installed on your device');
    setInstallEvt(null);
  };

  return (
    <div className="portal">
      <header className="portal-top">
        <div className="portal-brand">
          <BrandMark size={34} />
          <div><strong>{branch.name}</strong><span>Student portal · {member.memberId}</span></div>
        </div>
        <div className="row-actions">
          {installEvt && <Button variant="outline" size="sm" icon={<Smartphone size={14} />} onClick={install}>Install</Button>}
          <ThemeToggle />
          <Button variant="outline" size="sm" icon={<ArrowLeft size={14} />} onClick={toManager}>Manager</Button>
          <button className="icon-btn" title="Log out" onClick={logout}><LogOut size={17} /></button>
        </div>
      </header>

      <nav className="portal-nav">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'attendance', label: 'Attendance', icon: CalendarDays },
          { id: 'tickets', label: 'Tickets', icon: Wrench },
          { id: 'pass', label: 'My pass', icon: QrCode }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.id} className={`portal-nav-item${tab === t.id ? ' active' : ''}`} onClick={() => setTab(t.id)}>
              <Icon size={17} />
              <span>{t.label}</span>
              {t.id === 'tickets' && myTickets.some((x) => x.status === 'open') && <i className="nav-dot" />}
            </button>
          );
        })}
      </nav>

      <main className="portal-main">
        {tab === 'home' && (
          <>
            <section className="portal-hero card">
              <div className="portal-hero-main">
                <Avatar name={member.name} photo={member.photo} size={64} />
                <div>
                  <span className="eyebrow">Namaste</span>
                  <h1>{member.name}</h1>
                  <p>{member.exam} · {zone.name} · Seat <strong className="mono">{pad2(member.seat)}</strong> · {member.shift} shift</p>
                </div>
              </div>
              <div className="portal-hero-side">
                <Ring value={Math.min(100, Math.max(0, (left / (member.planMonths * 30)) * 100))} size={72} tone={stKey === 'paid' ? 'green' : 'coral'}>
                  <div className="ring-days"><strong className="mono">{Math.max(0, left)}</strong><span>days</span></div>
                </Ring>
                <div>
                  <span>Fee validity</span>
                  <strong>{fmtDate(member.validTill)}</strong>
                  <Badge tone={stKey === 'paid' ? 'green' : stKey === 'expiring' ? 'amber' : 'coral'} dot>
                    {stKey === 'paid' ? 'Paid' : stKey === 'expiring' ? 'Renew soon' : 'Payment due'}
                  </Badge>
                </div>
              </div>
            </section>

            {stKey !== 'paid' && (
              <div className="pay-banner card">
                <div>
                  <strong>{stKey === 'overdue' ? 'Your fee is overdue' : 'Renew your seat'}</strong>
                  <p>{formatINR(member.monthlyFee)} for the {member.shift} shift · valid till {fmtDate(member.validTill)}</p>
                </div>
                <div className="row-actions">
                  <a className="btn btn-green" href={payLink}><IndianRupee size={15} /> Pay via UPI</a>
                  <a className="btn btn-outline" href={`https://wa.me/91${branch.phone}?text=${encodeURIComponent(`Hello, I want to renew seat ${pad2(member.seat)} (${member.memberId}).`)}`} target="_blank" rel="noreferrer">
                    <MessageCircle size={15} /> Desk
                  </a>
                </div>
              </div>
            )}

            <section className="portal-stats">
              <div className="pstat"><span><Flame size={15} /> Streak</span><strong>{stats.streak}<small>days</small></strong></div>
              <div className="pstat"><span><CalendarDays size={15} /> This month</span><strong>{fmtDuration(stats.monthMins)}</strong></div>
              <div className="pstat"><span><CheckCircle2 size={15} /> Attendance</span><strong>{stats.pct}<small>%</small></strong></div>
              <div className="pstat"><span><Trophy size={15} /> Rank</span><strong>#{rank}<small>of {branchMembers.length}</small></strong></div>
            </section>

            <div className="portal-grid">
              <section className="card leaderboard-card">
                <div className="card-head">
                  <div><h3>Study hours leaderboard</h3><p>{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} · this branch</p></div>
                  <Badge tone="amber"><Sparkles size={12} /> Top grinders</Badge>
                </div>
                <ol className="leaderboard">
                  {topBoard.map((row, i) => {
                    const rankNo = myIndex >= 8 && row.member.id === member.id ? myIndex + 1 : i + 1;
                    const me = row.member.id === member.id;
                    return (
                      <li key={row.member.id} className={me ? 'me' : ''}>
                        <span className={`rank rank-${rankNo}`}>{rankNo <= 3 ? ['🥇', '🥈', '🥉'][rankNo - 1] : rankNo}</span>
                        <Avatar name={row.member.name} photo={row.member.photo} size={32} />
                        <div className="leader-name">
                          <strong>{row.member.name}{me ? ' (you)' : ''}</strong>
                          <span>Seat {pad2(row.member.seat)} · {row.member.exam}</span>
                        </div>
                        <div className="leader-bar"><i style={{ width: `${myBoard[0]?.minutes ? (row.minutes / myBoard[0].minutes) * 100 : 0}%` }} /></div>
                        <strong className="mono leader-mins">{fmtDuration(row.minutes)}</strong>
                      </li>
                    );
                  })}
                </ol>
              </section>

              <section className="card">
                <div className="card-head">
                  <div><h3>Recent sessions</h3><p>Your last check-ins at the kiosk.</p></div>
                </div>
                <ul className="session-list">
                  {recentSessions.map((s) => (
                    <li key={s.id}>
                      <span className={`session-dot${!s.outAt ? ' live' : ''}`} />
                      <div>
                        <strong>{fmtDate(s.date, { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
                        <span className="mono">{fmtTime(s.inAt)} → {s.outAt ? fmtTime(s.outAt) : 'inside now'}</span>
                      </div>
                      <span className="mono session-dur">{fmtDuration(sessionMinutes(s))}</span>
                    </li>
                  ))}
                  {!recentSessions.length && <li className="muted-sm">No sessions yet. Scan your pass at the entrance to start.</li>}
                </ul>
                <div className="portal-quick">
                  <button className="quick-action" onClick={() => setTab('pass')}>
                    <span className="qa-icon tone-indigo"><QrCode size={16} /></span>
                    <span><strong>Show pass</strong><span>Entrance QR</span></span>
                  </button>
                  <button className="quick-action" onClick={() => setTab('tickets')}>
                    <span className="qa-icon tone-amber"><Wrench size={16} /></span>
                    <span><strong>Raise ticket</strong><span>Wi-Fi / AC</span></span>
                  </button>
                </div>
              </section>
            </div>
          </>
        )}

        {tab === 'attendance' && (
          <div className="portal-grid">
            <section className="card">
              <div className="card-head">
                <div><h3>{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} attendance</h3><p>Every green square is a day you studied here.</p></div>
                <Badge tone="green">{stats.monthDays} days</Badge>
              </div>
              <div className="calendar">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={`${d}-${i}`} className="cal-head">{d}</span>)}
                {calendarCells.map((day, i) => {
                  if (!day) return <span key={`empty-${i}`} className="cal-empty" />;
                  const key = dateKey(new Date(year, monthIdx, day));
                  const sessions = state.attendance.filter((a) => a.memberId === member.id && a.date === key);
                  const open = sessions.some((s) => !s.outAt);
                  const isToday = key === today;
                  const future = key > today;
                  const cls = sessions.length ? 'done' : future ? 'future' : 'miss';
                  return (
                    <span key={key} className={`cal-day ${cls}${isToday ? ' today' : ''}${open ? ' open' : ''}`} title={`${fmtDate(key)}${sessions.length ? ' · present' : ''}`}>
                      <b>{day}</b>
                      {open && <i className="live-dot" />}
                    </span>
                  );
                })}
              </div>
              <div className="cal-legend">
                <span><i className="legend-dot occupied" /> Present</span>
                <span><i className="legend-dot slate" /> No visit</span>
                <span><i className="legend-dot due" /> Today</span>
              </div>
              <div className="att-summary">
                <div><span>Monthly attendance</span><strong>{stats.pct}%</strong><Progress value={stats.pct} tone="indigo" /></div>
                <div><span>Study time</span><strong>{fmtDuration(stats.monthMins)}</strong><Progress value={Math.min(100, (stats.monthMins / (30 * 480)) * 100)} tone="green" /></div>
                <div><span>Best streak</span><strong>{stats.streak} days <Flame size={15} /></strong><Progress value={Math.min(100, stats.streak * 4)} tone="amber" /></div>
              </div>
            </section>

            <section className="card">
              <div className="card-head"><div><h3>Session log</h3><p>Exact in/out timestamps.</p></div></div>
              <ul className="session-list tall">
                {recentSessions.map((s) => (
                  <li key={s.id}>
                    <span className={`session-dot${!s.outAt ? ' live' : ''}`} />
                    <div>
                      <strong>{fmtDate(s.date, { weekday: 'long', day: 'numeric', month: 'short' })}</strong>
                      <span className="mono">{fmtTime(s.inAt)} → {s.outAt ? fmtTime(s.outAt) : 'inside now'}</span>
                    </div>
                    <span className="mono session-dur">{fmtDuration(sessionMinutes(s))}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}

        {tab === 'tickets' && (
          <div className="portal-grid">
            <section className="card">
              <div className="card-head"><div><h3>Raise a maintenance ticket</h3><p>Wi-Fi, AC, water or lighting — the manager sees it instantly.</p></div></div>
              <div className="form-row">
                <Field label="Category">
                  <Select value={ticketForm.category} onChange={(e) => setTicketForm({ ...ticketForm, category: e.target.value })}>
                    {TICKET_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
                <Field label="Seat / zone">
                  <span className="select-like">Seat {pad2(member.seat)} · {zone.name}</span>
                </Field>
              </div>
              <Field label="Describe the issue">
                <Textarea
                  rows={4}
                  value={ticketForm.description}
                  onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                  placeholder="e.g. Wi-Fi drops every evening near seat 24…"
                />
              </Field>
              <Button icon={<Wrench size={15} />} onClick={submitTicket}>Submit ticket</Button>
            </section>

            <section className="card">
              <div className="card-head">
                <div><h3>Your tickets</h3><p>{myTickets.length} raised</p></div>
                <Badge tone="indigo">{myTickets.filter((t) => t.status !== 'resolved').length} open</Badge>
              </div>
              <ul className="ticket-list">
                {myTickets.map((t) => (
                  <li key={t.id}>
                    <span className={`ticket-icon status-${t.status}`}><Wrench size={15} /></span>
                    <div>
                      <strong>{t.category} · {t.description}</strong>
                      <span>{fmtDate(t.createdAt.slice(0, 10))} · {t.status}</span>
                    </div>
                    <Badge tone={t.status === 'open' ? 'amber' : t.status === 'in-progress' ? 'indigo' : 'green'} dot>{t.status}</Badge>
                  </li>
                ))}
                {!myTickets.length && (
                  <li className="muted-sm">No tickets yet. A smooth library day is a good day.</li>
                )}
              </ul>
              <div className="ticket-note">
                <ShieldCheck size={16} />
                <span>Average resolution time at this branch: 6 hours. You will get a WhatsApp update when it moves.</span>
              </div>
            </section>
          </div>
        )}

        {tab === 'pass' && (
          <div className="pass-page">
            <div className="card pass-stage">
              <IDCard member={member} branch={branch} className="printable" />
              <div className="pass-actions">
                <Button variant="outline" icon={<Printer size={15} />} onClick={() => window.print()}>Print / save PDF</Button>
                <a className="btn btn-green" href={`https://wa.me/91${member.phone}?text=${encodeURIComponent(`My StudyDesk member ID ${member.memberId}, seat ${pad2(member.seat)}.`)}`} target="_blank" rel="noreferrer">
                  <MessageCircle size={15} /> Share on WhatsApp
                </a>
              </div>
              <p className="side-note">Show this QR at the entrance kiosk. Lost pass? The desk can regenerate it from your member profile.</p>
            </div>

            <div className="card pass-info">
              <h3>Membership details</h3>
              <dl>
                <div><dt>Member ID</dt><dd className="mono">{member.memberId}</dd></div>
                <div><dt>Exam target</dt><dd>{member.exam}</dd></div>
                <div><dt>Seat</dt><dd className="mono">#{pad2(member.seat)} · {zone.name}</dd></div>
                <div><dt>Shift</dt><dd>{member.shift}</dd></div>
                <div><dt>Plan</dt><dd>{member.planMonths} months · {formatINR(member.monthlyFee)}/mo</dd></div>
                <div><dt>Locker</dt><dd>{member.locker || 'Not assigned'}</dd></div>
                <div><dt>Valid till</dt><dd>{fmtDate(member.validTill)}</dd></div>
                <div><dt>Emergency contact</dt><dd className="mono">{member.guardianPhone || '—'}</dd></div>
                <div><dt>Branch</dt><dd>{branch.name}, {branch.city}</dd></div>
              </dl>
              <div className="pass-help">
                <GraduationCap size={18} />
                <p>Need a seat change? Message the desk on <a href={`https://wa.me/91${branch.phone}`} target="_blank" rel="noreferrer">WhatsApp <ArrowUpRight size={11} /></a>.</p>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="portal-foot">
        <span>StudyDesk Pro · {branch.name}</span>
        <span className="mono">Local-first · your data stays on this device</span>
      </footer>
    </div>
  );
}