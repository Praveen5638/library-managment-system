import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlarmClock,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  Fingerprint,
  LogIn,
  LogOut,
  MessageCircle,
  QrCode,
  ScanLine,
  UserCheck,
  Users
} from 'lucide-react';
import { useApp } from '../lib/store';
import { SHIFTS, SHIFT_MAP } from '../lib/constants';
import {
  attendanceStats,
  downloadCSV,
  feeState,
  fmtDate,
  fmtDuration,
  fmtTime,
  kioskQrPayload,
  pad2,
  parseQr,
  sessionMinutes,
  sum,
  todayKey,
  waLink,
  zoneDef
} from '../lib/utils';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Input,
  Modal,
  PageHead,
  SearchInput,
  Select,
  Stat,
  useToast
} from '../components/ui';
import { QrImage } from '../components/QR';
import { CameraScanner } from '../components/CameraScanner';
import { EmptyDeskArt, ScanRings } from '../components/illustrations';

export default function Attendance() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const toast = useToast();
  const navigate = useNavigate();

  const [scannerOpen, setScannerOpen] = useState(false);
  const [code, setCode] = useState('');
  const [tag, setTag] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [query, setQuery] = useState('');
  const [manualId, setManualId] = useState('');

  const today = todayKey();

  const stats = useMemo(() => {
    const todaySessions = state.attendance.filter((a) => a.branchId === branch.id && a.date === today);
    const open = todaySessions.filter((a) => !a.outAt);
    const unique = new Set(todaySessions.map((a) => a.memberId));
    const totalMins = sum(todaySessions, (s) => sessionMinutes(s));
    return {
      open: open.length,
      checkIns: unique.size,
      avgMins: todaySessions.length ? Math.round(totalMins / todaySessions.length) : 0,
      absent: Math.max(0, branchMembers.length - unique.size),
      sessions: [...todaySessions].sort((a, b) => new Date(b.inAt) - new Date(a.inAt))
    };
  }, [state.attendance, branch.id, branchMembers.length, today]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return branchMembers.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.phone.includes(q) ||
        String(m.seat).includes(q) ||
        m.exam.toLowerCase().includes(q)
    );
  }, [branchMembers, query]);

  const handleCode = (raw) => {
    const parsed = parseQr(raw);
    let member = null;
    if (parsed?.type === 'member') member = state.members.find((m) => m.memberId === parsed.memberId);
    else if (parsed?.type === 'tag') member = state.members.find((m) => m.rfid === parsed.tag);
    else {
      const clean = String(raw || '').trim();
      member = state.members.find(
        (m) => m.memberId.toLowerCase() === clean.toLowerCase() || m.rfid === clean || m.phone === clean
      );
    }
    if (!member) {
      toast(`No member matched “${raw}”. Try SDP-xxxx, RF-tag or phone.`, 'error');
      setFeedback({ tone: 'error', text: `No member matched “${raw}”.` });
      return;
    }
    if (member.branchId !== branch.id) {
      toast(`${member.name} belongs to another branch. Switch branch to check them in.`, 'error');
      return;
    }
    const wasOpen = attendanceStats(member, state.attendance).open;
    const before = attendanceStats(member, state.attendance);
    dispatch({ type: 'CHECK_ATTENDANCE', payload: { memberId: member.id, branchId: branch.id }, source: parsed?.type === 'tag' ? 'rfid' : 'qr' });
    setFeedback({
      tone: 'success',
      member,
      direction: wasOpen ? 'out' : 'in',
      at: new Date(),
      mins: wasOpen ? before.open ? sessionMinutes({ ...before.open, outAt: new Date().toISOString() }) : 0 : 0
    });
    toast(`${member.name} ${wasOpen ? 'checked OUT' : 'checked IN'} · Seat ${pad2(member.seat)}`, wasOpen ? 'info' : 'success');
    setScannerOpen(false);
    setCode('');
    setTag('');
  };

  const toggle = (member) => {
    const wasOpen = attendanceStats(member, state.attendance).open;
    dispatch({ type: 'CHECK_ATTENDANCE', payload: { memberId: member.id, branchId: branch.id } });
    setFeedback({ tone: 'success', member, direction: wasOpen ? 'out' : 'in', at: new Date() });
    toast(`${member.name} ${wasOpen ? 'checked out' : 'checked in'}`, wasOpen ? 'info' : 'success');
  };

  const exportRegister = () => {
    const month = today.slice(0, 7);
    const rows = state.attendance
      .filter((a) => a.branchId === branch.id && a.date.startsWith(month))
      .map((a) => {
        const m = state.members.find((x) => x.id === a.memberId);
        return [
          a.date,
          m?.memberId || '',
          m?.name || '',
          m?.phone || '',
          m ? `#${pad2(m.seat)}` : '',
          m?.shift || '',
          fmtTime(a.inAt),
          a.outAt ? fmtTime(a.outAt) : 'Inside',
          sessionMinutes(a)
        ];
      });
    downloadCSV(
      `studydesk-attendance-${branch.id}-${month}.csv`,
      ['Date', 'Member ID', 'Name', 'Phone', 'Seat', 'Shift', 'Check-in', 'Check-out', 'Minutes'],
      rows
    );
    toast('Attendance register exported');
  };

  const demoMembers = branchMembers.slice(0, 3);

  return (
    <>
      <PageHead
        title="QR attendance desk"
        subtitle="Camera pass scanning, USB keyboard-wedge scanners, and RFID/bio door hooks — all logging to one register."
        chip={<span className="live-chip"><i className="live-dot" /> Scanner active</span>}
        actions={
          <>
            <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={exportRegister}>Export register</Button>
            <Button size="sm" icon={<Camera size={15} />} onClick={() => setScannerOpen(true)}>Open camera scanner</Button>
          </>
        }
      />

      <section className="stat-grid">
        <Stat label="Inside right now" value={stats.open} tone="green" delay={0} pulse icon={<Users size={17} />} sub={`of ${branchMembers.length} active members`} />
        <Stat label="Check-ins today" value={stats.checkIns} tone="indigo" delay={90} icon={<UserCheck size={17} />} sub={`${stats.sessions.length} total entries/exits`} />
        <Stat label="Avg study time" value={stats.avgMins} format={(n) => fmtDuration(n)} tone="slate" delay={180} icon={<Clock size={17} />} sub="based on today's scans" />
        <Stat label="Not seen today" value={stats.absent} tone="coral" delay={270} icon={<AlarmClock size={17} />} sub="absentee follow-ups below" />
      </section>

      <div className="att-grid">
        <div className="card kiosk-card">
          <div className="kiosk-head">
            <span className="eyebrow">Entrance kiosk</span>
            <span className="live-chip"><i className="live-dot" /> Live QR</span>
          </div>

          <div className="desk-qr">
            <div className="desk-qr-frame">
              <QrImage value={kioskQrPayload(branch.id)} size={148} alt="Desk attendance QR" />
              <i className="scan-line" />
            </div>
            <div className="desk-qr-copy">
              <strong>{branch.name}</strong>
              <span>Students scan the pass QR at this desk, or tap their card on the reader.</span>
              <span className="mono desk-id">{branch.id.toUpperCase()}</span>
            </div>
          </div>

          <div className="kiosk-actions">
            <Button variant="primary" size="lg" icon={<ScanLine size={17} />} onClick={() => setScannerOpen(true)}>Scan pass with camera</Button>
            <Button variant="outline" icon={<QrCode size={15} />} onClick={() => setManualId(branchMembers[0]?.id || '')}>Manual check-in</Button>
          </div>

          <div className="kiosk-inputs">
            <label className="mini-label">USB scanner / pass code</label>
            <div className="manual-scan">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && code.trim() && handleCode(code.trim())}
                placeholder="Scan or type SDP-1042…"
                className="mono"
              />
              <Button size="sm" onClick={() => code.trim() && handleCode(code.trim())}>Enter</Button>
            </div>

            <label className="mini-label"><Fingerprint size={13} /> RFID / biometric tag hook</label>
            <div className="manual-scan">
              <Input value={tag} onChange={(e) => setTag(e.target.value.toUpperCase())} placeholder="e.g. RF-1A2B3C" className="mono" onKeyDown={(e) => e.key === 'Enter' && tag.trim() && handleCode(tag.trim())} />
              <Button size="sm" variant="outline" onClick={() => tag.trim() && handleCode(tag.trim())}>Simulate</Button>
            </div>
            <div className="tag-chips">
              {demoMembers.map((m) => (
                <button key={m.id} className="chip mono" onClick={() => handleCode(m.rfid)} title={`Scan ${m.name}'s tag`}>
                  <Fingerprint size={12} /> {m.rfid}
                </button>
              ))}
            </div>
          </div>

          {feedback && (
            <div className={`scan-feedback ${feedback.tone}`}>
              {feedback.member ? (
                <>
                  <Avatar name={feedback.member.name} photo={feedback.member.photo} size={36} />
                  <div>
                    <strong>
                      {feedback.direction === 'in' ? 'Checked in' : 'Checked out'} · {feedback.member.name}
                    </strong>
                    <span>
                      Seat {pad2(feedback.member.seat)} · {fmtTime(feedback.at.toISOString())}
                      {feedback.direction === 'in' ? ' · Welcome back!' : feedback.mins ? ` · ${fmtDuration(feedback.mins)} today` : ''}
                    </span>
                  </div>
                  <CheckCircle2 size={20} />
                </>
              ) : (
                <span>{feedback.text}</span>
              )}
            </div>
          )}

          <div className="recent-scans">
            <div className="recent-head">
              <strong>Recent scans</strong>
              <span className="mono">{stats.sessions.length} today</span>
            </div>
            <ul>
              {stats.sessions.slice(0, 5).map((s) => {
                const m = state.members.find((x) => x.id === s.memberId);
                if (!m) return null;
                return (
                  <li key={s.id}>
                    <Avatar name={m.name} photo={m.photo} size={28} />
                    <span>{m.name}</span>
                    <span className="mono">{s.outAt ? fmtTime(s.outAt) : fmtTime(s.inAt)}</span>
                    <Badge tone={s.outAt ? 'slate' : 'green'} dot>{s.outAt ? 'Out' : 'In'}</Badge>
                  </li>
                );
              })}
              {!stats.sessions.length && <li className="recent-empty">Waiting for the first scan…</li>}
            </ul>
          </div>
        </div>

        <div className="card register-card">
          <div className="card-head">
            <div>
              <h3>Today&apos;s register</h3>
              <p>{fmtDate(today, { weekday: 'long', day: 'numeric', month: 'long' })} · {branch.name}</p>
            </div>
            <SearchInput value={query} onChange={setQuery} placeholder="Search name, seat, phone…" />
          </div>

          <div className="table-wrap">
            <table className="table register-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Seat</th>
                  <th>Shift</th>
                  <th>In</th>
                  <th>Out</th>
                  <th>Today</th>
                  <th>Streak</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((m) => {
                  const st = attendanceStats(m, state.attendance);
                  const open = !!st.open;
                  const last = st.todaySessions[st.todaySessions.length - 1];
                  const alertText = `Respected guardian, ${m.name} (${m.exam}, seat ${pad2(m.seat)}) has not marked attendance at ${branch.name} today (${fmtDate(today)}). Please check in with the student.`;
                  return (
                    <tr key={m.id}>
                      <td>
                        <div className="cell-user">
                          <Avatar name={m.name} photo={m.photo} size={32} />
                          <div>
                            <strong>{m.name}</strong>
                            <span>{m.exam}</span>
                          </div>
                        </div>
                      </td>
                      <td className="mono">#{pad2(m.seat)}</td>
                      <td><span className="shift-tag">{m.shift}</span></td>
                      <td className="mono">{st.todaySessions.length ? fmtTime(st.todaySessions[0].inAt) : '—'}</td>
                      <td className="mono">{open ? <span className="inside-label"><i className="live-dot" /> inside</span> : last?.outAt ? fmtTime(last.outAt) : '—'}</td>
                      <td>
                        <div className="att-today">
                          <span className="mono">{fmtDuration(st.todayMins)}</span>
                          <span className="att-mo mono">{st.pct}% mo</span>
                        </div>
                      </td>
                      <td className="mono">{st.streak}d</td>
                      <td>
                        <div className="row-actions">
                          <Button variant={open ? 'outline' : 'green'} size="xs" icon={open ? <LogOut size={13} /> : <LogIn size={13} />} onClick={() => toggle(m)}>
                            {open ? 'Out' : 'In'}
                          </Button>
                          {!st.todaySessions.length && (
                            <a
                              className="icon-btn"
                              href={waLink(m.guardianPhone || m.phone, alertText)}
                              target="_blank"
                              rel="noreferrer"
                              title="Send absent alert to guardian"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!filtered.length && (
              <EmptyState illustration={<EmptyDeskArt height={120} />} title="No members match that search" text="Try a seat number, phone or exam name." compact />
            )}
          </div>
        </div>
      </div>

      <CameraScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onDetect={handleCode} />

      <Modal
        open={!!manualId}
        onClose={() => setManualId('')}
        title="Manual check-in / out"
        subtitle="Use when a pass is damaged or the scanner is offline."
        footer={
          <div className="row-actions end">
            <Button variant="outline" onClick={() => setManualId('')}>Cancel</Button>
            <Button onClick={() => { const m = branchMembers.find((x) => x.id === manualId); if (m) toggle(m); setManualId(''); }}>
              Confirm scan
            </Button>
          </div>
        }
      >
        <Select value={manualId} onChange={(e) => setManualId(e.target.value)}>
          {branchMembers.map((m) => <option key={m.id} value={m.id}>{m.name} · Seat {pad2(m.seat)} · {m.shift}</option>)}
        </Select>
      </Modal>

      <div className="card info-banner">
        <ScanRings size={70} />
        <div>
          <h4>Camera, USB, or hardware reader</h4>
          <p>
            The kiosk accepts the member QR pass (camera), any keyboard-wedge USB scanner (types the code into the input), and
            RFID / fingerprint tags through the integration hook in Settings. Every scan writes the same attendance record.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/settings')}>Configure hardware</Button>
      </div>
    </>
  );
}