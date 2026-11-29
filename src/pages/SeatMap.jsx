import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Phone,
  Plus,
  ScanLine,
  Ticket,
  Trash2,
  UserPlus
} from 'lucide-react';
import { useApp } from '../lib/store';
import { SHIFTS, SHIFT_MAP, ZONE_DEFS } from '../lib/constants';
import {
  attendanceStats,
  daysUntil,
  feeState,
  fmtDate,
  fmtDuration,
  fmtTime,
  formatINR,
  occupantForShift,
  pad2,
  seatById,
  seatConflict,
  SEATS,
  shiftOccupancy,
  todayKey,
  vacantByShift,
  waLink,
  zoneDef,
  zoneOccupancy
} from '../lib/utils';
import {
  Avatar,
  Badge,
  Button,
  CopyButton,
  Drawer,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHead,
  Progress,
  Ring,
  Segmented,
  Select,
  useToast
} from '../components/ui';
import { FloorMap } from '../components/FloorMap';
import { ChairIcon } from '../components/illustrations';

const ZONE_FILTERS = [{ value: 'all', label: 'All zones' }, ...ZONE_DEFS.map((z) => ({ value: z.id, label: z.name }))];

export default function SeatMap() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const navigate = useNavigate();
  const toast = useToast();

  const [shift, setShift] = useState('Morning');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [drawer, setDrawer] = useState(null);
  const [transfer, setTransfer] = useState(null);
  const [transferShift, setTransferShift] = useState('Morning');
  const [transferSeat, setTransferSeat] = useState(null);
  const [vacate, setVacate] = useState(null);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [wl, setWl] = useState({ name: '', phone: '', exam: 'UPSC CSE', zoneId: 'silent' });

  const vacantSheet = useMemo(() => vacantByShift(branchMembers), [branchMembers]);
  const occ = useMemo(() => shiftOccupancy(branchMembers, shift), [branchMembers, shift]);
  const zones = useMemo(() => zoneOccupancy(branchMembers, shift), [branchMembers, shift]);

  const copyText = useMemo(() => {
    const lines = vacantSheet.map((v) => {
      const list = v.seats.length ? v.seats.map((n) => `#${pad2(n)}`).join(', ') : 'FULL — waitlist open';
      return `${SHIFT_MAP[v.shift].label} (${SHIFT_MAP[v.shift].time}): ${v.vacant} vacant\n${list}`;
    });
    return `${branch.name} — Vacant seats (${fmtDate(todayKey())})\n\n${lines.join('\n\n')}\n\nBook: ${branch.phone}\nUPI: ${branch.upiId}`;
  }, [vacantSheet, branch]);

  const openDrawer = (seat, member) => {
    setDrawer({ seat, member });
  };

  const closeDrawer = () => setDrawer(null);

  const drawerMember = drawer?.member;
  const drawerSeat = drawer?.seat;
  const stats = drawerMember ? attendanceStats(drawerMember, state.attendance) : null;
  const memberFee = drawerMember ? feeState(drawerMember) : null;

  const currentShiftFull = vacantSheet.find((v) => v.shift === shift)?.vacant === 0;

  const startTransfer = (member) => {
    setTransfer(member);
    setTransferShift(member.shift);
    setTransferSeat(member.seat);
    closeDrawer();
  };

  const transferOptions = useMemo(() => {
    if (!transfer) return [];
    return SEATS.filter(
      (s) =>
        !seatConflict(state.members, {
          seat: s.id,
          shift: transferShift,
          startKey: transfer.startedAt,
          endKey: transfer.validTill,
          ignoreId: transfer.id
        })
    );
  }, [transfer, transferShift, state.members]);

  const confirmTransfer = () => {
    if (!transfer || !transferSeat) return;
    const clash = seatConflict(state.members, {
      seat: transferSeat,
      shift: transferShift,
      startKey: transfer.startedAt,
      endKey: transfer.validTill,
      ignoreId: transfer.id
    });
    if (clash) {
      toast(`Seat ${pad2(transferSeat)} is already locked by ${clash.name} for an overlapping shift.`, 'error');
      return;
    }
    dispatch({
      type: 'TRANSFER_MEMBER',
      id: transfer.id,
      seat: transferSeat,
      shift: transferShift,
      zoneId: seatById(transferSeat).zoneId
    });
    toast(`${transfer.name} moved to Seat ${pad2(transferSeat)} · ${transferShift}`);
    setTransfer(null);
  };

  const doVacate = () => {
    if (!vacate) return;
    dispatch({ type: 'DELETE_MEMBER', id: vacate.id });
    toast(`Seat ${pad2(vacate.seat)} released. ${vacate.name} removed from active members.`, 'info');
    setVacate(null);
  };

  const toggleAttendance = (member) => {
    const open = attendanceStats(member, state.attendance).open;
    dispatch({ type: 'CHECK_ATTENDANCE', payload: { memberId: member.id, branchId: member.branchId } });
    toast(`${member.name} ${open ? 'checked out' : 'checked in'} · Seat ${pad2(member.seat)}`, open ? 'info' : 'success');
    setDrawer((d) => (d ? { ...d } : d));
  };

  const submitWaitlist = () => {
    if (!wl.name.trim() || wl.phone.trim().length < 10) {
      toast('Name and a 10-digit phone are required for a reservation.', 'error');
      return;
    }
    dispatch({
      type: 'ADD_WAITLIST',
      entry: {
        id: `wl_${Date.now()}`,
        branchId: branch.id,
        name: wl.name.trim(),
        phone: wl.phone.trim(),
        exam: wl.exam,
        zoneId: wl.zoneId,
        shift,
        note: 'Reserved from seat map — ₹200 token collected',
        token: 200,
        tokenMode: 'UPI',
        status: 'waiting',
        createdAt: todayKey()
      }
    });
    toast(`${wl.name} added to the ${shift} waitlist · ₹200 token logged`);
    setWaitlistOpen(false);
    setWl({ name: '', phone: '', exam: 'UPSC CSE', zoneId: 'silent' });
  };

  return (
    <>
      <PageHead
        title="Seat map & vacant sheet"
        subtitle="Floor-plan view with smart shift conflict locking. Full Day locks Morning, Afternoon and Evening; Night overlaps only Evening's tail."
        chip={<span className="live-chip"><i className="live-dot" /> Scanner active</span>}
        actions={
          <>
            <CopyButton text={copyText} label="Copy vacant list" toastMessage="Vacant seat sheet copied for WhatsApp" />
            <Button size="sm" icon={<Plus size={15} />} onClick={() => navigate('/onboarding')}>Book a seat</Button>
          </>
        }
      />

      <div className="seats-toolbar card">
        <div className="toolbar-block">
          <span className="toolbar-label">Shift</span>
          <Segmented
            size="sm"
            value={shift}
            onChange={setShift}
            options={SHIFTS.map((s) => ({ value: s.id, label: s.label, count: shiftOccupancy(branchMembers, s.id).vacant }))}
          />
        </div>
        <div className="toolbar-block">
          <span className="toolbar-label">Zone</span>
          <select className="select select-sm" value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)}>
            {ZONE_FILTERS.map((z) => <option key={z.value} value={z.value}>{z.label}</option>)}
          </select>
        </div>
        <div className="toolbar-stats">
          <div><strong className="mono">{pad2(occ.occupied)}</strong><span>occupied</span></div>
          <div><strong className="mono">{pad2(occ.vacant)}</strong><span>vacant</span></div>
          <div><Ring value={occ.pct} size={46} stroke={6} tone={currentShiftFull ? 'coral' : 'indigo'}><span className="mono ring-small">{occ.pct}%</span></Ring></div>
        </div>
      </div>

      <div className="legend-row card">
        <span><i className="legend-dot vacant" /> Vacant</span>
        <span><i className="legend-dot occupied" /> Occupied · paid</span>
        <span><i className="legend-dot due" /> Fee due / expiring</span>
        <span className="legend-hint"><ChairIcon size={14} /> Click a seat to inspect, transfer or book</span>
      </div>

      <div className="seat-layout">
        <div className="card floor-card">
          <div className="card-head">
            <div>
              <h3>{SHIFT_MAP[shift].label} shift · live layout</h3>
              <p>{SHIFT_MAP[shift].time} · {branch.name}</p>
            </div>
            {currentShiftFull ? (
              <Button variant="outline" size="sm" icon={<Ticket size={14} />} onClick={() => setWaitlistOpen(true)}>Waitlist</Button>
            ) : (
              <Badge tone="green" dot>{occ.vacant} seats open</Badge>
            )}
          </div>
          <FloorMap members={branchMembers} shift={shift} zoneFilter={zoneFilter} onSeatClick={openDrawer} />
          <div className="zone-footer">
            {zones.map((z) => (
              <div key={z.id} className="zone-foot-item">
                <span>{z.name}</span>
                <Progress value={z.pct} height={5} tone={z.tone} />
                <span className="mono">{z.occupied}/{z.total}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card vacant-card">
          <div className="card-head">
            <div>
              <h3>Shift-wise vacant sheet</h3>
              <p>Exact seat numbers, ready to paste in WhatsApp.</p>
            </div>
            <CopyButton text={copyText} label="Copy all" toastMessage="Full sheet copied" />
          </div>
          <div className="vacant-list">
            {vacantSheet.map((v) => {
              const full = v.vacant === 0;
              return (
                <div key={v.shift} className={`vacant-row${shift === v.shift ? ' active' : ''}`}>
                  <div className="vacant-row-head">
                    <div>
                      <strong>{SHIFT_MAP[v.shift].label}</strong>
                      <span className="mono">{SHIFT_MAP[v.shift].time}</span>
                    </div>
                    <Badge tone={full ? 'coral' : 'green'}>{full ? 'Full' : `${v.vacant} vacant`}</Badge>
                  </div>
                  <div className="vacant-chips">
                    {full ? (
                      <button className="link-btn" onClick={() => { setShift(v.shift); setWaitlistOpen(true); }}>
                        <Ticket size={13} /> Open waitlist (₹200 token)
                      </button>
                    ) : (
                      v.seats.map((n) => (
                        <button
                          key={n}
                          className="vacant-chip mono"
                          title={`Book seat ${pad2(n)} for ${v.shift}`}
                          onClick={() => navigate(`/onboarding?shift=${encodeURIComponent(v.shift)}&seat=${n}`)}
                        >
                          {pad2(n)}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="vacant-foot">
                    <span className="mono">{v.occupied}/{v.total} filled</span>
                    <button className="link-btn" onClick={() => setShift(v.shift)}>View map <ArrowRight size={12} /></button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Seat detail drawer */}
      <Drawer
        open={!!drawer}
        onClose={closeDrawer}
        title={drawerSeat ? `Seat ${pad2(drawerSeat.id)} · ${zoneDef(drawerSeat.zoneId).name}` : ''}
        subtitle={drawerSeat ? `${zoneDef(drawerSeat.zoneId).floor} · viewing ${shift} shift` : ''}
        footer={
          drawerMember ? (
            <div className="drawer-actions">
              <Button
                variant={stats?.open ? 'outline' : 'green'}
                icon={stats?.open ? <LogOut size={15} /> : <LogIn size={15} />}
                onClick={() => toggleAttendance(drawerMember)}
              >
                {stats?.open ? 'Check out now' : 'Check in now'}
              </Button>
              <Button
                variant="primary"
                icon={<CheckCircle2 size={15} />}
                onClick={() => { closeDrawer(); navigate(`/fees?collect=${drawerMember.id}`); }}
              >
                Collect fee
              </Button>
            </div>
          ) : (
            <div className="drawer-actions">
              <Button
                variant="green"
                icon={<UserPlus size={15} />}
                onClick={() => { closeDrawer(); navigate(`/onboarding?shift=${encodeURIComponent(shift)}&seat=${drawerSeat.id}`); }}
              >
                Onboard at this seat
              </Button>
              {currentShiftFull && (
                <Button variant="outline" icon={<Ticket size={15} />} onClick={() => { closeDrawer(); setWaitlistOpen(true); }}>Waitlist</Button>
              )}
            </div>
          )
        }
      >
        {drawerMember ? (
          <>
            <div className="drawer-person">
              <Avatar name={drawerMember.name} photo={drawerMember.photo} size={52} />
              <div>
                <h4>{drawerMember.name}</h4>
                <p>{drawerMember.exam} · {drawerMember.memberId}</p>
              </div>
              <Badge tone={memberFee === 'paid' ? 'green' : memberFee === 'expiring' ? 'amber' : 'coral'} dot>
                {memberFee === 'paid' ? 'Paid' : memberFee === 'expiring' ? 'Expiring' : memberFee === 'overdue' ? 'Overdue' : 'Pending'}
              </Badge>
            </div>

            <div className="drawer-meta">
              <div><span><Clock size={13} /> Shift</span><strong>{drawerMember.shift} · {SHIFT_MAP[drawerMember.shift].time}</strong></div>
              <div><span><Phone size={13} /> WhatsApp</span><strong className="mono">{drawerMember.phone}</strong></div>
              <div><span><Lock size={13} /> Locker</span><strong>{drawerMember.locker || 'Not assigned'}</strong></div>
              <div><span><Flame size={13} /> Streak</span><strong>{stats?.streak || 0} days</strong></div>
            </div>

            <div className="drawer-stats">
              <div><span>Today</span><strong className="mono">{fmtDuration(stats?.todayMins || 0)}</strong></div>
              <div><span>This month</span><strong className="mono">{stats?.monthDays || 0} days</strong></div>
              <div><span>Attendance</span><strong className="mono">{stats?.pct || 0}%</strong></div>
            </div>

            <div className={`fee-strip ${memberFee}`}>
              <div>
                <span>Monthly fee</span>
                <strong>{formatINR(drawerMember.monthlyFee)}</strong>
              </div>
              <div>
                <span>Valid till</span>
                <strong className="mono">{fmtDate(drawerMember.validTill)}</strong>
                <small>{daysUntil(drawerMember.validTill) < 0 ? `${Math.abs(daysUntil(drawerMember.validTill))} days overdue` : `${daysUntil(drawerMember.validTill)} days left`}</small>
              </div>
            </div>

            <div className="drawer-actions secondary">
              <Button variant="outline" size="sm" icon={<CheckCircle2 size={14} />} onClick={() => { closeDrawer(); navigate(`/fees?receipt=${drawerMember.id}`); }}>Receipt</Button>
              <a className="btn btn-outline btn-sm" href={waLink(drawerMember.phone, `Hello ${drawerMember.name}, reminder from ${branch.name}: seat ${pad2(drawerMember.seat)} fee ${formatINR(drawerMember.monthlyFee)} is due on ${fmtDate(drawerMember.validTill)}.`)} target="_blank" rel="noreferrer">
                <MessageCircle size={14} /> Reminder
              </a>
              <Button variant="outline" size="sm" icon={<ArrowLeftRight size={14} />} onClick={() => startTransfer(drawerMember)}>Transfer</Button>
            </div>
            <button className="danger-link" onClick={() => { setVacate(drawerMember); closeDrawer(); }}>
              <Trash2 size={14} /> Vacate seat & remove member
            </button>
          </>
        ) : drawerSeat ? (
          <>
            <div className="seat-open-hero">
              <span className="seat-open-num mono">{pad2(drawerSeat.id)}</span>
              <div>
                <h4>Available desk</h4>
                <p>{zoneDef(drawerSeat.zoneId).name} · {zoneDef(drawerSeat.zoneId).floor}</p>
              </div>
              <Badge tone="green" dot>Vacant</Badge>
            </div>
            <div className="seat-avail-list">
              <span className="drawer-section-label">Availability at this desk</span>
              {SHIFTS.map((s) => {
                const occupant = occupantForShift(branchMembers, drawerSeat.id, s.id);
                return (
                  <div key={s.id} className={`seat-avail${occupant ? ' taken' : ''}`}>
                    <span className="mono">{s.time}</span>
                    <strong>{s.label}</strong>
                    <span>{occupant ? occupant.name : 'Open'}</span>
                    {occupant ? <Badge tone="indigo">Locked</Badge> : <Badge tone="green">Bookable</Badge>}
                  </div>
                );
              })}
            </div>
            <p className="drawer-note">
              Full Day bookings auto-lock Morning, Afternoon and Evening. The conflict engine checks date overlap before every booking.
            </p>
          </>
        ) : null}
      </Drawer>

      {/* Transfer modal */}
      <Modal
        open={!!transfer}
        onClose={() => setTransfer(null)}
        title="Transfer seat / change shift"
        subtitle={transfer ? `${transfer.name} · currently Seat ${pad2(transfer.seat)} (${transfer.shift})` : ''}
        footer={<div className="row-actions end"><Button variant="outline" onClick={() => setTransfer(null)}>Cancel</Button><Button onClick={confirmTransfer} disabled={!transferSeat}>Confirm transfer</Button></div>}
      >
        <div className="form-row">
          <Field label="New shift">
            <Select value={transferShift} onChange={(e) => { setTransferShift(e.target.value); setTransferSeat(null); }}>
              {SHIFTS.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.time})</option>)}
            </Select>
          </Field>
          <Field label="Available seats" hint={`${transferOptions.length} seats conflict-free`}>
            <span className="select-like mono">{transferSeat ? `Seat ${pad2(transferSeat)}` : 'Pick below'}</span>
          </Field>
        </div>
        <div className="seat-picker-grid">
          {transferOptions.map((s) => (
            <button
              key={s.id}
              className={`seat-pick monoTile${transferSeat === s.id ? ' active' : ''}${transfer?.seat === s.id ? ' current' : ''}`}
              onClick={() => setTransferSeat(s.id)}
              type="button"
            >
              {pad2(s.id)}
              <small>{zoneDef(s.zoneId).name.split(' ')[0]}</small>
            </button>
          ))}
        </div>
        {transfer?.seat === transferSeat && <p className="form-note">This is the student&apos;s current seat. Pick another desk or change the shift.</p>}
      </Modal>

      {/* Vacate confirm */}
      <Modal
        open={!!vacate}
        onClose={() => setVacate(null)}
        title="Vacate this seat?"
        subtitle="The seat becomes instantly available for booking. Fee and attendance history stay saved."
        footer={<div className="row-actions end"><Button variant="outline" onClick={() => setVacate(null)}>Keep member</Button><Button variant="danger" onClick={doVacate}>Vacate seat</Button></div>}
      >
        {vacate && (
          <div className="confirm-card">
            <Avatar name={vacate.name} photo={vacate.photo} size={42} />
            <div><strong>{vacate.name}</strong><span>Seat {pad2(vacate.seat)} · {vacate.shift} · {vacate.exam}</span></div>
          </div>
        )}
      </Modal>

      {/* Waitlist modal */}
      <Modal
        open={waitlistOpen}
        onClose={() => setWaitlistOpen(false)}
        title="Reserve a seat · ₹200 token"
        subtitle={`${SHIFT_MAP[shift].label} shift is full. Capture a token advance to hold the waitlist spot.`}
        footer={<div className="row-actions end"><Button variant="outline" onClick={() => setWaitlistOpen(false)}>Cancel</Button><Button onClick={submitWaitlist}>Save reservation</Button></div>}
      >
        <div className="form-row">
          <Field label="Student name"><Input value={wl.name} onChange={(e) => setWl({ ...wl, name: e.target.value })} placeholder="e.g. Shalini Rastogi" /></Field>
          <Field label="WhatsApp number"><Input value={wl.phone} onChange={(e) => setWl({ ...wl, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="98XXXXXXXX" /></Field>
        </div>
        <div className="form-row">
          <Field label="Exam target">
            <Select value={wl.exam} onChange={(e) => setWl({ ...wl, exam: e.target.value })}>
              {['UPSC CSE', 'UPPSC / PCS', 'SSC CGL / CHSL', 'Judiciary (PCS-J)', 'NEET', 'Other Competitive'].map((x) => <option key={x}>{x}</option>)}
            </Select>
          </Field>
          <Field label="Preferred zone">
            <Select value={wl.zoneId} onChange={(e) => setWl({ ...wl, zoneId: e.target.value })}>
              {ZONE_DEFS.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </Select>
          </Field>
        </div>
        <div className="token-note"><Ticket size={16} /> Token ₹200 · adjust against first month fee on conversion.</div>
      </Modal>
    </>
  );
}