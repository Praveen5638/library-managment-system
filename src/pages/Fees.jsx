import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Download,
  History,
  MessageCircle,
  Printer,
  Receipt as ReceiptIcon,
  Send,
  Wallet
} from 'lucide-react';
import { useApp } from '../lib/store';
import { PLANS, SHIFT_MAP } from '../lib/constants';
import {
  addMonthsToKey,
  daysUntil,
  downloadCSV,
  feeState,
  fmtDate,
  formatINR,
  gstBreakup,
  lastMonths,
  monthKeyOf,
  monthLabel,
  pad2,
  planPrice,
  reminderMessage,
  sum,
  todayKey,
  waLink,
  zoneDef
} from '../lib/utils';
import {
  Avatar,
  Badge,
  Button,
  CopyButton,
  Field,
  Input,
  MiniBars,
  Modal,
  PageHead,
  Progress,
  SearchInput,
  Segmented,
  Select,
  Stat,
  Textarea,
  burstConfetti,
  useToast
} from '../components/ui';
import { Receipt } from '../components/Receipt';
import { EmptyDeskArt, ZeroDuesArt } from '../components/illustrations';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'paid', label: 'Paid' },
  { value: 'expiring', label: 'Expiring ≤3d' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'pending', label: 'Pending' }
];

const ORDER = { overdue: 0, pending: 1, expiring: 2, paid: 3 };

export default function Fees() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [collect, setCollect] = useState(null);
  const [collectForm, setCollectForm] = useState({ months: 1, amount: 0, mode: 'UPI', includeLocker: false, note: '' });
  const [receiptView, setReceiptView] = useState(null);
  const [remind, setRemind] = useState(null);
  const [lang, setLang] = useState('hi');
  const [history, setHistory] = useState(null);

  const month = monthKeyOf();
  const today = todayKey();

  const stats = useMemo(() => {
    const monthPayments = state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(month));
    const collected = sum(monthPayments, (p) => p.amount);
    const overdue = branchMembers.filter((m) => feeState(m) === 'overdue');
    const pending = branchMembers.filter((m) => feeState(m) === 'pending');
    const expiring = branchMembers.filter((m) => feeState(m) === 'expiring');
    const outstanding = sum([...overdue, ...pending], (m) => m.monthlyFee);
    const modeTotals = monthPayments.reduce((acc, p) => {
      acc[p.mode] = (acc[p.mode] || 0) + p.amount;
      return acc;
    }, {});
    return { monthPayments, collected, overdue, pending, expiring, outstanding, modeTotals };
  }, [state.payments, branchMembers, branch.id, month]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return branchMembers
      .filter((m) => {
        const st = feeState(m);
        if (filter !== 'all' && st !== filter) return false;
        return (
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.phone.includes(q) ||
          m.memberId.toLowerCase().includes(q) ||
          String(m.seat).includes(q)
        );
      })
      .sort((a, b) => ORDER[feeState(a)] - ORDER[feeState(b)] || daysUntil(a.validTill) - daysUntil(b.validTill));
  }, [branchMembers, filter, query]);

  const counts = useMemo(() => {
    const c = { all: branchMembers.length, paid: 0, expiring: 0, overdue: 0, pending: 0 };
    branchMembers.forEach((m) => { c[feeState(m)] += 1; });
    return c;
  }, [branchMembers]);

  const trend = useMemo(
    () =>
      lastMonths(6).map((key) => ({
        label: monthLabel(key).split(' ')[0],
        value: sum(state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(key)), (p) => p.amount)
      })),
    [state.payments, branch.id]
  );

  const openCollect = (member) => {
    const months = member.planMonths || 1;
    const plan = PLANS.find((p) => p.months === months) || PLANS.find((p) => p.months === 1);
    const price = planPrice({ monthly: member.monthlyFee, months: plan.months, locker: !!member.locker, discount: plan.discount });
    setCollect(member);
    setCollectForm({ months: plan.months, amount: price.total, mode: member.paymentMode === 'Cash' ? 'Cash' : 'UPI', includeLocker: !!member.locker, note: '' });
  };

  const refreshCollectPrice = (patch) => {
    if (!collect) return;
    const next = { ...collectForm, ...patch };
    const plan = PLANS.find((p) => p.months === next.months) || PLANS[0];
    const price = planPrice({ monthly: collect.monthlyFee, months: plan.months, locker: next.includeLocker, discount: plan.discount });
    setCollectForm({ ...next, amount: price.total });
  };

  const collectPrice = useMemo(() => {
    if (!collect) return planPrice({ monthly: 800, months: 1, discount: 0 });
    const plan = PLANS.find((p) => p.months === collectForm.months) || PLANS[0];
    return planPrice({ monthly: collect.monthlyFee, months: plan.months, locker: collectForm.includeLocker, discount: plan.discount });
  }, [collect, collectForm.months, collectForm.includeLocker]);

  const doCollect = () => {
    if (!collect) return;
    const amount = Number(collectForm.amount) || 0;
    if (amount <= 0) {
      toast('Enter the amount received.', 'error');
      return;
    }
    const base = daysUntil(collect.validTill) > 0 ? collect.validTill : todayKey();
    const newValid = addMonthsToKey(base, collectForm.months);
    const payment = {
      id: `pay_${Date.now()}`,
      receiptNo: `SD-${state.settings.receiptSeq}`,
      branchId: branch.id,
      memberId: collect.id,
      amount,
      mode: collectForm.mode,
      months: collectForm.months,
      monthlyFee: collect.monthlyFee,
      note: collectForm.note || 'Fee renewal',
      date: today,
      createdAt: new Date().toISOString(),
      validTill: newValid
    };
    dispatch({ type: 'ADD_PAYMENT', payload: { payment, memberId: collect.id } });
    burstConfetti();
    setReceiptView({ payment, member: { ...collect, validTill: newValid } });
    toast(`${formatINR(amount)} collected from ${collect.name} · ${payment.receiptNo}`);
    setCollect(null);
  };

  const latestPayment = (memberId) =>
    state.payments
      .filter((p) => p.memberId === memberId)
      .sort((a, b) => (a.date < b.date ? 1 : -1))[0] || null;

  const openReceipt = (member) => {
    const payment = latestPayment(member.id);
    if (!payment) {
      toast(`${member.name} has no payment on record. Collect the fee first.`, 'info');
      openCollect(member);
      return;
    }
    setReceiptView({ payment, member });
  };

  useEffect(() => {
    const c = searchParams.get('collect');
    const r = searchParams.get('receipt');
    if (c) {
      const m = branchMembers.find((x) => x.id === c);
      if (m) openCollect(m);
      setSearchParams({}, { replace: true });
    } else if (r) {
      const m = branchMembers.find((x) => x.id === r);
      if (m) openReceipt(m);
      setSearchParams({}, { replace: true });
    }
    // run when the query string changes (deep links from seat map)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const exportPayments = () => {
    const rowsCsv = state.payments
      .filter((p) => p.branchId === branch.id)
      .map((p) => {
        const m = state.members.find((x) => x.id === p.memberId);
        return [p.receiptNo, p.date, m?.name || '', m?.phone || '', m ? `#${pad2(m.seat)}` : '', p.amount, p.mode, p.months, p.note];
      });
    downloadCSV(
      `studydesk-payments-${branch.id}.csv`,
      ['Receipt No', 'Date', 'Member', 'Phone', 'Seat', 'Amount', 'Mode', 'Months', 'Note'],
      rowsCsv
    );
    toast('Payments CSV exported');
  };

  const reminderText = remind ? reminderMessage({ member: remind, branch, lang, feeStateKey: feeState(remind) }) : '';
  const collectGst = collect ? gstBreakup(collectForm.amount, branch.gstEnabled) : null;

  return (
    <>
      <PageHead
        title="Fees, receipts & dues"
        subtitle="Collect renewals, issue GST receipts in the #SD series, and send Hindi/English WhatsApp reminders with a UPI link."
        chip={<Badge tone={stats.overdue.length ? 'coral' : 'green'} dot>{stats.overdue.length ? `${stats.overdue.length} overdue` : 'No overdue'}</Badge>}
        actions={
          <>
            <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={exportPayments}>Export payments</Button>
            <Button size="sm" icon={<Wallet size={15} />} onClick={() => { const first = rows[0] || branchMembers[0]; if (first) openCollect(first); }}>Collect fee</Button>
          </>
        }
      />

      <section className="stat-grid">
        <Stat label="Collected this month" value={stats.collected} format={(n) => formatINR(n)} tone="green" delay={0} icon={<Wallet size={17} />} sub={`${stats.monthPayments.length} receipts · ${monthLabel(month)}`} />
        <Stat label="Outstanding" value={stats.outstanding} format={(n) => formatINR(n)} tone="coral" delay={90} icon={<AlertTriangle size={17} />} sub={`${stats.overdue.length} overdue · ${stats.pending.length} pending`} />
        <Stat label="Expiring in 3 days" value={stats.expiring.length} tone="amber" delay={180} icon={<CalendarClock size={17} />} sub="auto-reminders queued" />
        <Stat label="Active members" value={branchMembers.length} tone="indigo" delay={270} icon={<BadgeCheck size={17} />} sub={`${counts.paid} fully paid`} />
      </section>

      <div className="card fees-card">
        <div className="fees-toolbar">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={FILTERS.map((f) => ({ ...f, count: counts[f.value] }))}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Search member, seat, phone…" />
        </div>

        <div className="table-wrap">
          <table className="table fees-table">
            <thead>
              <tr>
                <th>Member</th>
                <th>Seat · zone</th>
                <th>Plan &amp; fee</th>
                <th>Valid till</th>
                <th>Status</th>
                <th>Last payment</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => {
                const st = feeState(m);
                const left = daysUntil(m.validTill);
                const last = latestPayment(m.id);
                return (
                  <tr key={m.id}>
                    <td>
                      <div className="cell-user">
                        <Avatar name={m.name} photo={m.photo} size={34} />
                        <div>
                          <strong>{m.name}</strong>
                          <span className="mono">{m.phone} · {m.exam}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="mono">#{pad2(m.seat)}</span>
                      <div className="cell-sub">{zoneDef(m.zoneId).name} · {m.shift}</div>
                    </td>
                    <td>
                      <strong className="mono">{formatINR(m.monthlyFee)}</strong>
                      <div className="cell-sub">{m.planMonths} month plan{m.locker ? ` · ${m.locker}` : ''}</div>
                    </td>
                    <td>
                      <span className="mono">{fmtDate(m.validTill)}</span>
                      <div className={`cell-sub ${left < 0 ? 'coral-text' : ''}`}>{left < 0 ? `${Math.abs(left)}d overdue` : `${left}d left`}</div>
                    </td>
                    <td>
                      <Badge tone={st === 'paid' ? 'green' : st === 'expiring' ? 'amber' : st === 'pending' ? 'indigo' : 'coral'} dot>
                        {st === 'paid' ? 'Paid' : st === 'expiring' ? 'Expiring' : st === 'pending' ? 'Pending' : 'Overdue'}
                      </Badge>
                    </td>
                    <td>
                      {last ? (
                        <>
                          <span className="mono">{formatINR(last.amount)}</span>
                          <div className="cell-sub">{fmtDate(last.date)} · {last.mode}</div>
                        </>
                      ) : (
                        <span className="muted-sm">No payments</span>
                      )}
                    </td>
                    <td>
                      <div className="row-actions end">
                        <Button variant={st === 'paid' ? 'outline' : 'green'} size="xs" icon={<CheckCircle2 size={13} />} onClick={() => openCollect(m)}>
                          {st === 'paid' ? 'Renew' : 'Collect'}
                        </Button>
                        <button className="icon-btn" title="Receipt" onClick={() => openReceipt(m)}><ReceiptIcon size={15} /></button>
                        <button className="icon-btn" title="WhatsApp reminder" onClick={() => { setRemind(m); setLang('hi'); }}><MessageCircle size={15} /></button>
                        <button className="icon-btn" title="Payment history" onClick={() => setHistory(m)}><History size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <div className="zero-dues">
              <ZeroDuesArt size={110} />
              <div>
                <h4>Nothing in this bucket</h4>
                <p>Switch the filter or clear the search. Zero-dues days deserve a chai.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="fees-bottom">
        <div className="card">
          <div className="card-head">
            <div><h3>Collection trend</h3><p>Fees collected over six months.</p></div>
            <Badge tone="green">{formatINR(stats.collected)}</Badge>
          </div>
          <MiniBars data={trend} height={140} format={(v) => formatINR(v)} />
        </div>
        <div className="card">
          <div className="card-head">
            <div><h3>Payment mix</h3><p>This month by mode.</p></div>
            <Button variant="ghost" size="sm" trailing={<ArrowRight size={14} />} onClick={exportPayments}>CSV</Button>
          </div>
          {['UPI', 'Cash'].map((mode) => {
            const amount = stats.modeTotals[mode] || 0;
            const pct = stats.collected ? Math.round((amount / stats.collected) * 100) : 0;
            return (
              <div key={mode} className="mix-row">
                <div className="mix-head"><span>{mode}</span><span className="mono">{formatINR(amount)} · {pct}%</span></div>
                <Progress value={pct} tone={mode === 'UPI' ? 'indigo' : 'green'} />
              </div>
            );
          })}
          <div className="due-buckets">
            <div><span>Due in 3 days</span><strong className="mono">{stats.expiring.length}</strong></div>
            <div><span>Overdue</span><strong className="mono coral-text">{stats.overdue.length}</strong></div>
            <div><span>Pending</span><strong className="mono">{stats.pending.length}</strong></div>
          </div>
          <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={exportPayments} className="block-btn">Download monthly accounts</Button>
        </div>
      </div>

      {/* Collect modal */}
      <Modal
        open={!!collect}
        onClose={() => setCollect(null)}
        title="Collect fee"
        subtitle={collect ? `${collect.name} · Seat ${pad2(collect.seat)} · ${collect.shift} shift` : ''}
        size="md"
        footer={
          <div className="row-actions end">
            <Button variant="outline" onClick={() => setCollect(null)}>Cancel</Button>
            <Button variant="green" icon={<CheckCircle2 size={15} />} onClick={doCollect}>Collect {formatINR(Number(collectForm.amount) || 0)}</Button>
          </div>
        }
      >
        {collect && (
          <>
            <div className="collect-top">
              <div>
                <span>Current validity</span>
                <strong className="mono">{fmtDate(collect.validTill)}</strong>
                <small>{daysUntil(collect.validTill) < 0 ? `${Math.abs(daysUntil(collect.validTill))} days overdue` : `${daysUntil(collect.validTill)} days left`}</small>
              </div>
              <div>
                <span>Monthly fee</span>
                <strong className="mono">{formatINR(collect.monthlyFee)}</strong>
                <small>{collect.shift} · {SHIFT_MAP[collect.shift].time}</small>
              </div>
              <div>
                <span>GST receipt</span>
                <strong>{branch.gstEnabled ? 'Enabled' : 'Off'}</strong>
                <small>{branch.gstEnabled ? branch.gstin : 'No GSTIN configured'}</small>
              </div>
            </div>

            <div className="plan-row">
              {PLANS.map((p) => (
                <button
                  key={p.months}
                  type="button"
                  className={`plan-pill${collectForm.months === p.months ? ' active' : ''}`}
                  onClick={() => refreshCollectPrice({ months: p.months })}
                >
                  <strong>{p.label}</strong>
                  <span>{p.discount ? `-${Math.round(p.discount * 100)}%` : 'standard'}</span>
                </button>
              ))}
            </div>

            <div className="form-row">
              <Field label="Amount received">
                <Input type="number" min="0" value={collectForm.amount} onChange={(e) => setCollectForm((f) => ({ ...f, amount: Number(e.target.value) }))} className="mono" />
              </Field>
              <Field label="Mode">
                <Select value={collectForm.mode} onChange={(e) => setCollectForm((f) => ({ ...f, mode: e.target.value }))}>
                  <option>UPI</option>
                  <option>Cash</option>
                </Select>
              </Field>
            </div>

            {collect.locker && (
              <label className="check-row">
                <input type="checkbox" checked={collectForm.includeLocker} onChange={(e) => refreshCollectPrice({ includeLocker: e.target.checked })} />
                Add locker {collect.locker} renewal (+₹150/mo)
              </label>
            )}

            <Field label="Note (prints on the receipt)">
              <Input value={collectForm.note} onChange={(e) => setCollectForm((f) => ({ ...f, note: e.target.value }))} placeholder="e.g. Renewal + locker" />
            </Field>

            <div className="collect-summary">
              <div><span>Base</span><strong className="mono">{formatINR(collectPrice.base)}</strong></div>
              {collectPrice.discountAmt > 0 && <div className="discount"><span>Plan discount</span><strong className="mono">−{formatINR(collectPrice.discountAmt)}</strong></div>}
              {collectPrice.lockerFee > 0 && <div><span>Locker</span><strong className="mono">{formatINR(collectPrice.lockerFee)}</strong></div>}
              <div className="total"><span>Total payable</span><strong className="mono">{formatINR(collectForm.amount)}</strong></div>
              {collectGst?.enabled && <small>Includes CGST {formatINR(collectGst.cgst)} + SGST {formatINR(collectGst.sgst)}</small>}
            </div>
          </>
        )}
      </Modal>

      {/* Receipt modal */}
      <Modal
        open={!!receiptView}
        onClose={() => setReceiptView(null)}
        title="Fee receipt"
        subtitle="Print or save as PDF. Share on WhatsApp with one tap."
        footer={
          <div className="row-actions end no-print">
            <Button variant="outline" onClick={() => setReceiptView(null)}>Close</Button>
            <a
              className="btn btn-outline"
              href={receiptView ? waLink(receiptView.member.phone, `Receipt ${receiptView.payment.receiptNo}: ${formatINR(receiptView.payment.amount)} received at ${branch.name}. Valid till ${fmtDate(receiptView.payment.validTill || receiptView.member.validTill)}.`) : '#'}
              target="_blank"
              rel="noreferrer"
            >
              <Send size={14} /> WhatsApp
            </a>
            <Button icon={<Printer size={15} />} onClick={() => window.print()}>Print receipt</Button>
          </div>
        }
      >
        {receiptView && <Receipt payment={receiptView.payment} member={receiptView.member} branch={branch} />}
      </Modal>

      {/* Reminder modal */}
      <Modal
        open={!!remind}
        onClose={() => setRemind(null)}
        title="WhatsApp fee reminder"
        subtitle={remind ? `${remind.name} · ${formatINR(remind.monthlyFee)} · valid till ${fmtDate(remind.validTill)}` : ''}
        footer={
          <div className="row-actions end">
            <CopyButton text={reminderText} label="Copy message" />
            <a className="btn btn-green" href={remind ? waLink(remind.phone, reminderText) : '#'} target="_blank" rel="noreferrer">
              <MessageCircle size={15} /> Open WhatsApp
            </a>
          </div>
        }
      >
        <Segmented
          value={lang}
          onChange={setLang}
          options={[{ value: 'hi', label: 'Hinglish' }, { value: 'en', label: 'English' }]}
          className="mb"
        />
        <Field label="Message preview (editable)">
          <Textarea value={reminderText} readOnly rows={8} className="message-preview" />
        </Field>
        <div className="upi-strip">
          <span>UPI</span>
          <strong className="mono">{branch.upiId}</strong>
          <span className="muted-sm">Payment link is included in the message</span>
        </div>
      </Modal>

      {/* History modal */}
      <Modal
        open={!!history}
        onClose={() => setHistory(null)}
        title="Payment history"
        subtitle={history ? `${history.name} · ${history.memberId}` : ''}
        size="md"
      >
        {history && (
          <div className="history-list">
            {state.payments
              .filter((p) => p.memberId === history.id)
              .sort((a, b) => (a.date < b.date ? 1 : -1))
              .map((p) => (
                <button key={p.id} className="history-row" onClick={() => { setHistory(null); setReceiptView({ payment: p, member: history }); }}>
                  <span className="history-icon"><ReceiptIcon size={16} /></span>
                  <div>
                    <strong className="mono">{p.receiptNo}</strong>
                    <span>{fmtDate(p.date)} · {p.months} month(s) · {p.mode}</span>
                  </div>
                  <strong className="mono">{formatINR(p.amount)}</strong>
                  <ArrowRight size={14} />
                </button>
              ))}
            {!state.payments.some((p) => p.memberId === history.id) && (
              <EmptyDeskArt height={120} />
            )}
          </div>
        )}
      </Modal>
    </>
  );
}