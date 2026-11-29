import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  CheckCircle2,
  Download,
  ImagePlus,
  MessageCircle,
  Printer,
  Receipt,
  ScanLine,
  Sparkles,
  Ticket,
  UserPlus,
  X
} from 'lucide-react';
import { useApp } from '../lib/store';
import { EXAMS, ID_TYPES, LOCKER_COUNT, LOCKER_RATE, PLANS, SHIFTS, SHIFT_MAP, WAITLIST_TOKEN, ZONE_DEFS } from '../lib/constants';
import {
  addMonthsToKey,
  feeState,
  fmtDate,
  formatINR,
  occupantForShift,
  pad2,
  planPrice,
  readImageFile,
  seatById,
  seatConflict,
  todayKey,
  zoneDef,
  zoneSeats
} from '../lib/utils';
import {
  Badge,
  Button,
  Field,
  Input,
  Modal,
  Segmented,
  Select,
  Stat,
  Stepper,
  useToast,
  burstConfetti
} from '../components/ui';
import { IDCard } from '../components/IDCard';
import { Receipt as ReceiptDoc } from '../components/Receipt';
import { CelebrationCheck, LampIcon, SnowIcon, ChatIcon } from '../components/illustrations';

const ZONE_ICON = { silent: LampIcon, ac: SnowIcon, discussion: ChatIcon };
const STEPS = ['Student KYC', 'Seat & plan', 'Payment & pass'];

export default function Onboarding() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const [params] = useSearchParams();
  const fileRef = useRef(null);

  const preselectSeat = Number(params.get('seat')) || null;
  const preselected = preselectSeat ? seatById(preselectSeat) : null;

  const [step, setStep] = useState(1);
  const [success, setSuccess] = useState(null);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    name: params.get('name') || '',
    fatherName: '',
    phone: (params.get('phone') || '').replace(/\D/g, '').slice(0, 10),
    exam: params.get('exam') || 'UPSC CSE',
    idType: 'Aadhaar Card',
    idLast4: '',
    guardianPhone: '',
    photo: null,
    zoneId: preselected?.zoneId || params.get('zone') || 'silent',
    shift: SHIFTS.some((s) => s.id === params.get('shift')) ? params.get('shift') : 'Morning',
    seat: preselectSeat,
    locker: '',
    planMonths: 1,
    payMode: 'UPI',
    amount: 0,
    note: ''
  });

  const waitlistId = params.get('waitlist');

  const plan = PLANS.find((p) => p.months === form.planMonths) || PLANS[0];
  const monthlyFee = branch?.rates?.[form.shift] || 800;
  const price = useMemo(
    () => planPrice({ monthly: monthlyFee, months: form.planMonths, locker: !!form.locker, discount: plan.discount }),
    [monthlyFee, form.planMonths, form.locker, plan.discount]
  );
  const validTill = addMonthsToKey(todayKey(), form.planMonths);

  const availableSeats = useMemo(
    () => zoneSeats(form.zoneId).filter((s) => !occupantForShift(branchMembers, s.id, form.shift)),
    [branchMembers, form.zoneId, form.shift]
  );

  const takenLockers = useMemo(() => new Set(branchMembers.map((m) => m.locker).filter(Boolean)), [branchMembers]);
  const lockers = Array.from({ length: LOCKER_COUNT }, (_, i) => `L-${pad2(i + 1)}`).filter((c) => !takenLockers.has(c));

  useEffect(() => {
    if (form.seat && !availableSeats.some((s) => s.id === form.seat)) {
      setForm((f) => ({ ...f, seat: null }));
    }
  }, [availableSeats, form.seat]);

  useEffect(() => {
    if (step === 3) setForm((f) => ({ ...f, amount: f.payMode === 'Pending' ? 0 : price.total }));
  }, [step, price.total]);

  const previewMember = {
    name: form.name || 'Student Name',
    exam: form.exam,
    seat: form.seat || preselectSeat || 1,
    zoneId: form.zoneId,
    shift: form.shift,
    validTill,
    memberId: `SDP-${state.settings.memberSeq}`,
    photo: form.photo,
    branchId: branch?.id,
    locker: form.locker
  };

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const validateStep = (n) => {
    const e = {};
    if (n === 1) {
      if (form.name.trim().length < 3) e.name = 'Enter the student’s full name.';
      if (!/^\d{10}$/.test(form.phone)) e.phone = 'Enter a valid 10-digit WhatsApp number.';
      if (!/^\d{4}$/.test(form.idLast4)) e.idLast4 = 'Enter the last 4 digits of the ID.';
    }
    if (n === 2 && !form.seat) e.seat = 'Choose an available seat to continue.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const next = () => {
    if (!validateStep(step)) {
      toast('Please complete the highlighted fields.', 'error');
      return;
    }
    if (step === 2 && form.seat) {
      const clash = occupantForShift(branchMembers, form.seat, form.shift);
      if (clash) {
        toast(`Seat ${pad2(form.seat)} was just locked by ${clash.name}. Pick another seat.`, 'error');
        return;
      }
    }
    setStep((s) => Math.min(3, s + 1));
  };

  const back = () => setStep((s) => Math.max(1, s - 1));

  const onPhoto = async (file) => {
    if (!file) return;
    try {
      const data = await readImageFile(file, 300);
      set({ photo: data });
      toast('Photo attached to the member pass');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const submit = () => {
    if (!validateStep(1)) { setStep(1); return; }
    if (!validateStep(2)) { setStep(2); return; }

    const clash = seatConflict(state.members, {
      seat: form.seat,
      shift: form.shift,
      startKey: todayKey(),
      endKey: validTill
    });
    if (clash) {
      toast(`Conflict: ${clash.name} holds seat ${pad2(form.seat)} on an overlapping shift.`, 'error');
      setStep(2);
      return;
    }

    const memberId = `SDP-${state.settings.memberSeq}`;
    const receiptNo = `SD-${state.settings.receiptSeq}`;
    const amount = Number(form.amount) || 0;
    const isPending = form.payMode === 'Pending' || amount <= 0;
    const status = isPending || amount < price.total ? 'due' : 'paid';
    const member = {
      id: `m_${Date.now()}`,
      memberId,
      branchId: branch.id,
      name: form.name.trim(),
      fatherName: form.fatherName.trim(),
      phone: form.phone,
      exam: form.exam,
      idType: form.idType,
      idLast4: form.idLast4,
      guardianPhone: form.guardianPhone,
      photo: form.photo,
      seat: form.seat,
      zoneId: seatById(form.seat).zoneId,
      shift: form.shift,
      locker: form.locker,
      planMonths: form.planMonths,
      monthlyFee,
      startedAt: todayKey(),
      validTill,
      status,
      paymentMode: isPending ? 'Pending' : form.payMode,
      createdAt: new Date().toISOString(),
      totalPaid: isPending ? 0 : amount,
      rfid: `RF-${Date.now().toString(16).slice(-6).toUpperCase()}`,
      fromWaitlistId: waitlistId || null
    };

    const payment = isPending
      ? null
      : {
          id: `pay_${Date.now()}`,
          receiptNo,
          branchId: branch.id,
          memberId: member.id,
          amount,
          mode: form.payMode,
          months: form.planMonths,
          note: form.note || 'Admission fee',
          date: todayKey(),
          createdAt: new Date().toISOString(),
          validTill
        };

    dispatch({ type: 'ADD_MEMBER', payload: { member, payment } });
    burstConfetti();
    setSuccess({ member, payment, planMonths: form.planMonths, balance: Math.max(0, price.total - amount) });
    toast(`${member.name} admitted to seat ${pad2(member.seat)} · pass generated`);
  };

  const resetWizard = () => {
    setSuccess(null);
    setStep(1);
    setErrors({});
    setForm((f) => ({
      ...f,
      name: '',
      fatherName: '',
      phone: '',
      idLast4: '',
      guardianPhone: '',
      photo: null,
      seat: null,
      locker: '',
      planMonths: 1,
      payMode: 'UPI',
      amount: 0,
      note: ''
    }));
  };

  if (success) {
    const { member, payment } = success;
    const waText = `Welcome to ${branch.name}, ${member.name}!\nSeat ${pad2(member.seat)} · ${member.shift} shift · ${zoneDef(member.zoneId).name}\nValid till ${fmtDate(member.validTill)}\nMember ID ${member.memberId}\nShow your QR pass at the entrance.`;
    return (
      <>
        <div className="success-hero card">
          <CelebrationCheck size={104} />
          <div className="success-copy">
            <Badge tone="green" dot>Onboarding complete</Badge>
            <h2>{member.name} is on the floor!</h2>
            <p>
              Seat <strong className="mono">{pad2(member.seat)}</strong> in {zoneDef(member.zoneId).name} · {member.shift} shift · valid till{' '}
              <strong>{fmtDate(member.validTill)}</strong>. The QR pass below is ready to print or send on WhatsApp.
            </p>
            <div className="success-chips">
              <span className="chip"><BadgeCheck size={14} /> {member.memberId}</span>
              <span className="chip"><ScanLine size={14} /> QR pass active</span>
              <span className="chip"><Receipt size={14} /> {payment ? payment.receiptNo : 'Fee marked pending'}</span>
              {success.balance > 0 && <span className="chip warn">Balance {formatINR(success.balance)} due</span>}
            </div>
          </div>
        </div>

        <div className="success-grid">
          <div className="card pass-stage">
            <IDCard member={member} branch={branch} className="printable" />
            <div className="pass-actions">
              <Button variant="outline" icon={<Printer size={15} />} onClick={() => window.print()}>Print pass</Button>
              <a className="btn btn-green" href={`https://wa.me/91${member.phone}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer">
                <MessageCircle size={15} /> Send pass on WhatsApp
              </a>
              {payment && <Button variant="outline" icon={<Receipt size={15} />} onClick={() => setReceiptOpen(true)}>View receipt</Button>}
            </div>
          </div>

          <div className="card success-side">
            <h3>What happens next</h3>
            <ol className="timeline">
              <li><span>1</span><div><strong>Student scans the entrance QR</strong><p>Check-in and check-out are logged at the kiosk. Monthly attendance is calculated automatically.</p></div></li>
              <li><span>2</span><div><strong>Fee reminders at 3 days</strong><p>Automated WhatsApp nudges go out before expiry, with a UPI payment link.</p></div></li>
              <li><span>3</span><div><strong>Student portal access</strong><p>{member.phone} can log in via OTP to see study hours, rank and raise maintenance tickets.</p></div></li>
            </ol>
            <div className="success-actions">
              <Button variant="outline" onClick={resetWizard} icon={<UserPlus size={15} />}>Admit another</Button>
              <Button onClick={() => navigate('/seats')} trailing={<ArrowRight size={15} />}>Back to seat map</Button>
            </div>
          </div>
        </div>

        <Modal
          open={receiptOpen}
          onClose={() => setReceiptOpen(false)}
          title="Official fee receipt"
          subtitle="Print or save as PDF from the browser dialog."
          size="md"
          footer={<div className="row-actions end no-print"><Button variant="outline" onClick={() => setReceiptOpen(false)}>Close</Button><Button icon={<Printer size={15} />} onClick={() => window.print()}>Print receipt</Button></div>}
        >
          {payment && <ReceiptDoc payment={payment} member={member} branch={branch} />}
        </Modal>
      </>
    );
  }

  const zoneFull = availableSeats.length === 0;

  return (
    <>
      <div className="onboard-top card">
        <Stepper steps={STEPS} current={step} />
        <div className="onboard-meta">
          <Badge tone="indigo">{branch.name}</Badge>
          <span className="mono">NEXT ID {previewMember.memberId}</span>
        </div>
      </div>

      <div className="onboard-grid">
        <div className="card onboard-form-card">
          {step === 1 && (
            <div className="step-body">
              <div className="step-head">
                <span className="eyebrow">Step 1 of 3</span>
                <h3>Student KYC &amp; contact</h3>
                <p>Verified identity keeps the reading room safe. Photo is optional but prints on the pass.</p>
              </div>

              <div className="photo-row">
                <div className={`photo-drop${form.photo ? ' has-photo' : ''}`}>
                  {form.photo ? (
                    <>
                      <img src={form.photo} alt="Student" />
                      <button type="button" className="photo-remove" onClick={() => set({ photo: null })} aria-label="Remove photo"><X size={14} /></button>
                    </>
                  ) : (
                    <span className="photo-placeholder"><Camera size={26} /><small>Photo</small></span>
                  )}
                </div>
                <div className="photo-copy">
                  <strong>Passport photo</strong>
                  <p>JPG or PNG, cropped automatically. Stored locally with the member profile.</p>
                  <div className="photo-actions">
                    <Button variant="outline" size="sm" icon={<ImagePlus size={14} />} onClick={() => fileRef.current?.click()}>Upload photo</Button>
                    {form.photo && <Button variant="ghost" size="sm" onClick={() => set({ photo: null })}>Remove</Button>}
                    <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => onPhoto(e.target.files?.[0])} />
                  </div>
                </div>
              </div>

              <div className="form-row">
                <Field label="Full name" error={errors.name}>
                  <Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Vivek Kumar Patel" autoFocus />
                </Field>
                <Field label="Father / guardian name">
                  <Input value={form.fatherName} onChange={(e) => set({ fatherName: e.target.value })} placeholder="e.g. Rajesh Patel" />
                </Field>
              </div>
              <div className="form-row">
                <Field label="WhatsApp number" error={errors.phone} hint="Receipts and reminders go here.">
                  <Input value={form.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="98XXXXXXXX" inputMode="numeric" />
                </Field>
                <Field label="Exam target">
                  <Select value={form.exam} onChange={(e) => set({ exam: e.target.value })}>
                    {EXAMS.map((x) => <option key={x}>{x}</option>)}
                  </Select>
                </Field>
              </div>
              <div className="form-row three">
                <Field label="ID proof verified">
                  <Select value={form.idType} onChange={(e) => set({ idType: e.target.value })}>
                    {ID_TYPES.map((x) => <option key={x}>{x}</option>)}
                  </Select>
                </Field>
                <Field label="ID last 4 digits" error={errors.idLast4}>
                  <Input value={form.idLast4} onChange={(e) => set({ idLast4: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="4821" inputMode="numeric" className="mono" />
                </Field>
                <Field label="Parent WhatsApp (optional)" hint="For absent alerts.">
                  <Input value={form.guardianPhone} onChange={(e) => set({ guardianPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="98XXXXXXXX" inputMode="numeric" />
                </Field>
              </div>

              {waitlistId && (
                <div className="token-note"><Ticket size={16} /> Converting a waitlist reservation — ₹{WAITLIST_TOKEN} token will be adjusted at the desk.</div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="step-body">
              <div className="step-head">
                <span className="eyebrow">Step 2 of 3</span>
                <h3>Zone, shift, seat &amp; plan</h3>
                <p>Seats shown below are conflict-free for the selected shift and booking window.</p>
              </div>

              <div className="zone-pick">
                {ZONE_DEFS.map((z) => {
                  const Icon = ZONE_ICON[z.id];
                  const open = zoneSeats(z.id).filter((s) => !occupantForShift(branchMembers, s.id, form.shift)).length;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      className={`zone-card${form.zoneId === z.id ? ' active' : ''}`}
                      onClick={() => set({ zoneId: z.id, seat: null })}
                    >
                      <span className={`zone-card-icon tone-${z.tone}`}><Icon size={17} /></span>
                      <strong>{z.name}</strong>
                      <span>{z.floor}</span>
                      <span className={`zone-card-open${open ? '' : ' full'}`}>{open ? `${open} open` : 'Full'}</span>
                    </button>
                  );
                })}
              </div>

              <div className="form-row">
                <Field label="Shift">
                  <Select value={form.shift} onChange={(e) => set({ shift: e.target.value, seat: null })}>
                    {SHIFTS.map((s) => <option key={s.id} value={s.id}>{s.label} · {s.time} · ₹{branch.rates[s.id]}/mo</option>)}
                  </Select>
                </Field>
                <Field label="Optional locker" hint={`₹${LOCKER_RATE}/month · ${lockers.length} free`}>
                  <Select value={form.locker} onChange={(e) => set({ locker: e.target.value })}>
                    <option value="">No locker</option>
                    {lockers.map((c) => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </Field>
              </div>

              <div className="seat-select-block">
                <div className="seat-select-head">
                  <span className="field-label">Available seat · {zoneDef(form.zoneId).name}</span>
                  <span className="mono muted-sm">{availableSeats.length} of {zoneSeats(form.zoneId).length} free</span>
                </div>
                {zoneFull ? (
                  <div className="full-seat-note">
                    <p>No conflict-free seats left in this zone for the {form.shift} shift.</p>
                    <Button variant="outline" size="sm" icon={<Ticket size={14} />} onClick={() => navigate('/waitlist')}>Open waitlist</Button>
                  </div>
                ) : (
                  <>
                    <div className="seat-picker-grid onboard">
                      {zoneSeats(form.zoneId).map((s) => {
                        const occ = occupantForShift(branchMembers, s.id, form.shift);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            disabled={!!occ}
                            className={`seat-pick monoTile${form.seat === s.id ? ' active' : ''}${occ ? ' disabled' : ''}`}
                            onClick={() => set({ seat: s.id })}
                            title={occ ? `Occupied by ${occ.name}` : `Seat ${pad2(s.id)} available`}
                          >
                            {pad2(s.id)}
                            <small>{occ ? occ.name.split(' ')[0] : 'free'}</small>
                          </button>
                        );
                      })}
                    </div>
                    {errors.seat && <span className="field-error">{errors.seat}</span>}
                  </>
                )}
              </div>

              <div className="plan-pick">
                <span className="field-label">Plan duration</span>
                <div className="plan-grid">
                  {PLANS.map((p) => {
                    const pr = planPrice({ monthly: monthlyFee, months: p.months, locker: !!form.locker, discount: p.discount });
                    return (
                      <button
                        type="button"
                        key={p.months}
                        className={`plan-card${form.planMonths === p.months ? ' active' : ''}`}
                        onClick={() => set({ planMonths: p.months })}
                      >
                        <strong>{p.label}</strong>
                        <span className="mono">{formatINR(pr.total)}</span>
                        {p.discount > 0 ? <Badge tone="green">Save {Math.round(p.discount * 100)}%</Badge> : <span className="plan-base">Standard rate</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="step-body">
              <div className="step-head">
                <span className="eyebrow">Step 3 of 3</span>
                <h3>Record payment &amp; issue pass</h3>
                <p>Receipts are numbered automatically in the #SD-XXXX series and include GST when enabled.</p>
              </div>

              <div className="pay-summary">
                <div><span>Student</span><strong>{form.name || '—'}</strong></div>
                <div><span>Seat</span><strong className="mono">{form.seat ? `#${pad2(form.seat)}` : '—'} · {zoneDef(form.zoneId).name}</strong></div>
                <div><span>Shift</span><strong>{form.shift} · {SHIFT_MAP[form.shift].time}</strong></div>
                <div><span>Plan</span><strong>{plan.label} · till {fmtDate(validTill)}</strong></div>
                {form.locker && <div><span>Locker</span><strong>{form.locker}</strong></div>}
              </div>

              <Field label="Payment mode">
                <Segmented
                  value={form.payMode}
                  onChange={(v) => set({ payMode: v, amount: v === 'Pending' ? 0 : price.total })}
                  options={[
                    { value: 'UPI', label: 'UPI / GPay' },
                    { value: 'Cash', label: 'Cash at desk' },
                    { value: 'Pending', label: 'Mark due' }
                  ]}
                />
              </Field>

              <div className="form-row">
                <Field label={`Amount received (total ${formatINR(price.total)})`} hint="Partial payments are allowed; the balance is marked due.">
                  <Input
                    type="number"
                    min="0"
                    value={form.amount}
                    onChange={(e) => set({ amount: Number(e.target.value) })}
                    disabled={form.payMode === 'Pending'}
                    className="mono"
                  />
                </Field>
                <Field label="Note (optional)">
                  <Input value={form.note} onChange={(e) => set({ note: e.target.value })} placeholder="e.g. First month + locker" />
                </Field>
              </div>

              {form.payMode !== 'Pending' && Number(form.amount) < price.total && (
                <div className="token-note warn">
                  <Ticket size={16} /> Balance of {formatINR(price.total - Number(form.amount))} will be tracked as a due in the fees desk.
                </div>
              )}

              <div className="upi-strip">
                <span>UPI</span>
                <strong className="mono">{branch.upiId}</strong>
                <button type="button" className="link-btn" onClick={() => navigator.clipboard?.writeText(branch.upiId).then(() => toast('UPI ID copied'))}>Copy</button>
              </div>
            </div>
          )}

          <div className="step-foot">
            <div>
              {step > 1 && <Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={back}>Back</Button>}
            </div>
            <div className="row-actions">
              <span className="step-price mono">{formatINR(price.total)}</span>
              {step < 3 ? (
                <Button onClick={next} trailing={<ArrowRight size={15} />}>Continue</Button>
              ) : (
                <Button variant="green" onClick={submit} icon={<Sparkles size={15} />}>Complete &amp; issue pass</Button>
              )}
            </div>
          </div>
        </div>

        <aside className="card onboard-side">
          <div className="side-price">
            <span className="eyebrow">Live quote</span>
            <div className="price-line"><span>{plan.label} × {formatINR(monthlyFee)}</span><strong className="mono">{formatINR(price.base)}</strong></div>
            {price.discountAmt > 0 && <div className="price-line discount"><span>Plan discount ({Math.round(plan.discount * 100)}%)</span><strong className="mono">−{formatINR(price.discountAmt)}</strong></div>}
            {price.lockerFee > 0 && <div className="price-line"><span>Locker ({form.locker})</span><strong className="mono">{formatINR(price.lockerFee)}</strong></div>}
            <div className="price-total"><span>Payable now</span><strong>{formatINR(price.total)}</strong><small>≈ {formatINR(price.perMonth)} / month</small></div>
          </div>

          <div className="side-pass">
            <span className="eyebrow">Digital pass preview</span>
            <IDCard member={previewMember} branch={branch} />
            <p className="side-note">Unique QR and member ID are generated when you complete onboarding.</p>
          </div>

          <div className="side-trust">
            <div><CheckCircle2 size={14} /> Conflict-checked seat</div>
            <div><CheckCircle2 size={14} /> Print &amp; WhatsApp ready</div>
            <div><CheckCircle2 size={14} /> Auto GST receipt</div>
          </div>
        </aside>
      </div>
    </>
  );
}