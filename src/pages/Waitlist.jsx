import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  MessageCircle,
  Plus,
  RotateCcw,
  Ticket,
  UserPlus,
  XCircle
} from 'lucide-react';
import { useApp } from '../lib/store';
import { EXAMS, SHIFTS, SHIFT_MAP, WAITLIST_TOKEN, ZONE_DEFS } from '../lib/constants';
import { fmtDate, formatINR, monthKeyOf, pad2, todayKey, vacantByShift, waLink, zoneDef } from '../lib/utils';
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHead,
  Segmented,
  Select,
  Stat,
  useToast
} from '../components/ui';
import { EmptyDeskArt } from '../components/illustrations';

const STATUS_TONE = { waiting: 'amber', converted: 'green', cancelled: 'slate' };

export default function Waitlist() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const toast = useToast();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('waiting');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', exam: 'UPSC CSE', zoneId: 'silent', shift: 'Morning', note: '' });

  const entries = useMemo(
    () => state.waitlist.filter((w) => w.branchId === branch.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [state.waitlist, branch.id]
  );

  const counts = useMemo(() => {
    const c = { all: entries.length, waiting: 0, converted: 0, cancelled: 0 };
    entries.forEach((w) => { c[w.status] = (c[w.status] || 0) + 1; });
    return c;
  }, [entries]);

  const visible = filter === 'all' ? entries : entries.filter((w) => w.status === filter);
  const tokenCollected = entries.filter((w) => w.status !== 'cancelled').reduce((t, w) => t + w.token, 0);
  const convertedThisMonth = entries.filter((w) => w.status === 'converted' && (w.convertedAt || '').startsWith(monthKeyOf())).length;
  const vacancies = useMemo(() => vacantByShift(branchMembers), [branchMembers]);

  const addEntry = () => {
    if (form.name.trim().length < 3 || !/^\d{10}$/.test(form.phone)) {
      toast('Enter a name and a 10-digit WhatsApp number.', 'error');
      return;
    }
    dispatch({
      type: 'ADD_WAITLIST',
      entry: {
        id: `wl_${Date.now()}`,
        branchId: branch.id,
        name: form.name.trim(),
        phone: form.phone,
        exam: form.exam,
        zoneId: form.zoneId,
        shift: form.shift,
        note: form.note || 'Reservation with ₹200 token',
        token: WAITLIST_TOKEN,
        tokenMode: 'UPI',
        status: 'waiting',
        createdAt: todayKey()
      }
    });
    toast(`${form.name} added to the ${form.shift} waitlist`);
    setOpen(false);
    setForm({ name: '', phone: '', exam: 'UPSC CSE', zoneId: 'silent', shift: 'Morning', note: '' });
  };

  const convert = (w) => {
    navigate(
      `/onboarding?waitlist=${w.id}&name=${encodeURIComponent(w.name)}&phone=${w.phone}&exam=${encodeURIComponent(w.exam)}&shift=${encodeURIComponent(w.shift)}&zone=${w.zoneId}`
    );
  };

  const setStatus = (w, status) => {
    dispatch({ type: 'UPDATE_WAITLIST', id: w.id, patch: { status } });
    toast(`${w.name} marked ${status}`, 'info');
  };

  const notifyText = (w) =>
    `Hello ${w.name}, good news from ${branch.name}! A ${w.shift} shift seat is opening up. Your ₹${WAITLIST_TOKEN} waitlist token is on file. Reply here to confirm your desk and complete admission.`;

  return (
    <>
      <PageHead
        title="Waitlist & seat reservations"
        subtitle="When a shift is full, hold the student with a ₹200 token advance — then convert to admission in one click."
        chip={<Badge tone="amber" dot>{counts.waiting} waiting</Badge>}
        actions={<Button size="sm" icon={<Plus size={15} />} onClick={() => setOpen(true)}>New reservation</Button>}
      />

      <section className="stat-grid">
        <Stat label="On the waitlist" value={counts.waiting} tone="amber" delay={0} icon={<Clock size={17} />} sub={`${activeShiftsFull(vacancies)} shifts currently full`} />
        <Stat label="Token advances" value={tokenCollected} format={(n) => formatINR(n)} tone="green" delay={90} icon={<Ticket size={17} />} sub={`₹${WAITLIST_TOKEN} per reservation`} />
        <Stat label="Converted this month" value={convertedThisMonth} tone="indigo" delay={180} icon={<UserPlus size={17} />} sub="token adjusted against fees" />
        <Stat label="Total reservations" value={entries.length} tone="slate" delay={270} icon={<CalendarClock size={17} />} sub={`${counts.converted} converted all-time`} />
      </section>

      <div className="waitlist-grid">
        <div className="card">
          <div className="card-head">
            <div>
              <h3>Reservation pipeline</h3>
              <p>{branch.name} · tokens are tracked as advances</p>
            </div>
            <Segmented
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'waiting', label: 'Waiting', count: counts.waiting },
                { value: 'converted', label: 'Converted', count: counts.converted },
                { value: 'cancelled', label: 'Cancelled', count: counts.cancelled },
                { value: 'all', label: 'All', count: counts.all }
              ]}
            />
          </div>

          <div className="table-wrap">
            <table className="table waitlist-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Preference</th>
                  <th>Token</th>
                  <th>Waiting</th>
                  <th>Status</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((w) => {
                  const ageDays = Math.max(0, Math.round((Date.now() - new Date(`${w.createdAt}T00:00:00`).getTime()) / 86400000));
                  return (
                    <tr key={w.id}>
                      <td>
                        <strong>{w.name}</strong>
                        <div className="cell-sub mono">{w.phone} · {w.exam}</div>
                      </td>
                      <td>
                        <span>{w.shift} shift</span>
                        <div className="cell-sub">{zoneDef(w.zoneId).name}</div>
                      </td>
                      <td>
                        <strong className="mono">{formatINR(w.token)}</strong>
                        <div className="cell-sub">{w.tokenMode}</div>
                      </td>
                      <td>
                        <span className="mono">{ageDays}d</span>
                        <div className="cell-sub">{fmtDate(w.createdAt)}</div>
                      </td>
                      <td><Badge tone={STATUS_TONE[w.status]} dot>{w.status}</Badge></td>
                      <td>
                        <div className="row-actions end">
                          {w.status === 'waiting' && (
                            <>
                              <Button size="xs" variant="green" icon={<ArrowRight size={13} />} onClick={() => convert(w)}>Convert</Button>
                              <a className="icon-btn" title="WhatsApp offer" href={waLink(w.phone, notifyText(w))} target="_blank" rel="noreferrer"><MessageCircle size={15} /></a>
                              <button className="icon-btn danger" title="Cancel" onClick={() => setStatus(w, 'cancelled')}><XCircle size={15} /></button>
                            </>
                          )}
                          {w.status === 'cancelled' && (
                            <Button size="xs" variant="outline" icon={<RotateCcw size={13} />} onClick={() => setStatus(w, 'waiting')}>Reopen</Button>
                          )}
                          {w.status === 'converted' && <Badge tone="green"><CheckCircle2 size={12} /> Admitted</Badge>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!visible.length && (
              <EmptyState
                illustration={<EmptyDeskArt height={130} />}
                title="No reservations in this bucket"
                text="When a shift fills up, capture a ₹200 token here so eager students do not walk away."
                action={<Button size="sm" icon={<Plus size={14} />} onClick={() => setOpen(true)}>Add a reservation</Button>}
                compact
              />
            )}
          </div>
        </div>

        <div className="card wait-vacancy-card">
          <div className="card-head">
            <div><h3>Live vacancies</h3><p>Convert only when a seat is actually free.</p></div>
          </div>
          <div className="wait-vacancy-list">
            {vacancies.map((v) => (
              <div key={v.shift} className={`wait-vacancy${v.vacant === 0 ? ' full' : ''}`}>
                <div>
                  <strong>{SHIFT_MAP[v.shift].label}</strong>
                  <span className="mono">{SHIFT_MAP[v.shift].time}</span>
                </div>
                <div className="wait-vacancy-num">
                  <strong className="mono">{pad2(v.vacant)}</strong>
                  <span>{v.vacant === 0 ? 'full' : 'open'}</span>
                </div>
                <div className="wait-vacancy-seats">
                  {v.seats.slice(0, 6).map((n) => <span key={n} className="mini-seat mono">{pad2(n)}</span>)}
                  {v.seats.length > 6 && <span className="mini-seat more">+{v.seats.length - 6}</span>}
                  {!v.seats.length && <span className="muted-sm">Waitlist only</span>}
                </div>
              </div>
            ))}
          </div>
          <div className="token-policy">
            <Ticket size={17} />
            <div>
              <strong>Token policy</strong>
              <p>₹{WAITLIST_TOKEN} advance is adjusted against the first month fee. Cancelled reservations keep the token as a desk credit.</p>
            </div>
          </div>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New seat reservation"
        subtitle={`Collect a ₹${WAITLIST_TOKEN} token advance when the requested shift is full.`}
        footer={<div className="row-actions end"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={addEntry}>Save reservation</Button></div>}
      >
        <div className="form-row">
          <Field label="Student name"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Shalini Rastogi" /></Field>
          <Field label="WhatsApp number"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="98XXXXXXXX" /></Field>
        </div>
        <div className="form-row">
          <Field label="Exam target">
            <Select value={form.exam} onChange={(e) => setForm({ ...form, exam: e.target.value })}>
              {EXAMS.map((x) => <option key={x}>{x}</option>)}
            </Select>
          </Field>
          <Field label="Shift">
            <Select value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
              {SHIFTS.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.time})</option>)}
            </Select>
          </Field>
        </div>
        <div className="form-row">
          <Field label="Zone preference">
            <Select value={form.zoneId} onChange={(e) => setForm({ ...form, zoneId: e.target.value })}>
              {ZONE_DEFS.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
            </Select>
          </Field>
          <Field label="Token mode">
            <span className="select-like mono">UPI · ₹{WAITLIST_TOKEN}</span>
          </Field>
        </div>
        <Field label="Note">
          <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Prefers window seat, evening shift" />
        </Field>
        <div className="token-note"><Ticket size={16} /> Token is recorded in the waitlist ledger and adjusted against the admission fee.</div>
      </Modal>
    </>
  );
}

function activeShiftsFull(vacancies) {
  return vacancies.filter((v) => v.vacant === 0).length;
}