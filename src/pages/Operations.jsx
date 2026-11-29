import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Download,
  IndianRupee,
  Lock,
  Plus,
  TrendingUp,
  Trash2,
  Wallet,
  Zap
} from 'lucide-react';
import { useApp } from '../lib/store';
import { EXPENSE_CATEGORIES, LOCKER_COUNT, LOCKER_RATE } from '../lib/constants';
import {
  dateKey,
  downloadCSV,
  fmtDate,
  formatINR,
  lastMonths,
  monthKeyOf,
  monthLabel,
  pad2,
  sum,
  todayKey
} from '../lib/utils';
import {
  Badge,
  Button,
  Field,
  Input,
  Modal,
  PageHead,
  Progress,
  Select,
  Stat,
  useToast
} from '../components/ui';
import { LockerIcon } from '../components/illustrations';

export default function Operations() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const toast = useToast();
  const [month, setMonth] = useState(monthKeyOf());
  const [lockerModal, setLockerModal] = useState(null);
  const [lockerMember, setLockerMember] = useState('');
  const [deleteExp, setDeleteExp] = useState(null);
  const [expForm, setExpForm] = useState({ title: '', category: EXPENSE_CATEGORIES[0], amount: '', date: todayKey() });

  const lockers = Array.from({ length: LOCKER_COUNT }, (_, i) => {
    const code = `L-${pad2(i + 1)}`;
    return { code, member: branchMembers.find((m) => m.locker === code) || null };
  });
  const taken = lockers.filter((l) => l.member).length;
  const lockerRevenue = taken * LOCKER_RATE;

  const monthExpenses = useMemo(
    () => state.expenses.filter((e) => e.branchId === branch.id && e.date.startsWith(month)).sort((a, b) => (a.date < b.date ? 1 : -1)),
    [state.expenses, branch.id, month]
  );
  const monthPayments = useMemo(
    () => state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(month)),
    [state.payments, branch.id, month]
  );
  const revenue = sum(monthPayments, (p) => p.amount);
  const expenseTotal = sum(monthExpenses, (e) => e.amount);
  const net = revenue - expenseTotal;
  const margin = revenue ? Math.round((net / revenue) * 100) : 0;

  const categoryTotals = useMemo(() => {
    const map = {};
    monthExpenses.forEach((e) => { map[e.category] = (map[e.category] || 0) + e.amount; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [monthExpenses]);

  const plRows = useMemo(
    () =>
      lastMonths(6).map((key) => {
        const rev = sum(state.payments.filter((p) => p.branchId === branch.id && p.date.startsWith(key)), (p) => p.amount);
        const exp = sum(state.expenses.filter((e) => e.branchId === branch.id && e.date.startsWith(key)), (e) => e.amount);
        return { key, rev, exp, net: rev - exp };
      }),
    [state.payments, state.expenses, branch.id]
  );

  const openLocker = (locker) => {
    setLockerModal(locker);
    setLockerMember(locker.member?.id || branchMembers.find((m) => !m.locker)?.id || '');
  };

  const assignLocker = () => {
    if (!lockerModal || !lockerMember) {
      toast('Choose a member first.', 'error');
      return;
    }
    dispatch({ type: 'ASSIGN_LOCKER', payload: { memberId: lockerMember, code: lockerModal.code } });
    const m = branchMembers.find((x) => x.id === lockerMember);
    toast(`${lockerModal.code} assigned to ${m?.name || 'member'}`);
    setLockerModal(null);
  };

  const releaseLocker = () => {
    if (!lockerModal?.member) return;
    dispatch({ type: 'ASSIGN_LOCKER', payload: { memberId: lockerModal.member.id, code: null } });
    toast(`${lockerModal.code} released`);
    setLockerModal(null);
  };

  const addExpense = (e) => {
    e.preventDefault();
    const amount = Number(expForm.amount);
    if (!expForm.title.trim() || !amount) {
      toast('Add a title and amount for the expense.', 'error');
      return;
    }
    dispatch({
      type: 'ADD_EXPENSE',
      expense: {
        id: `exp_${Date.now()}`,
        branchId: branch.id,
        title: expForm.title.trim(),
        category: expForm.category,
        amount,
        date: expForm.date || todayKey(),
        createdAt: new Date().toISOString()
      }
    });
    setMonth((expForm.date || todayKey()).slice(0, 7));
    toast(`${formatINR(amount)} added to ${expForm.category}`);
    setExpForm({ title: '', category: EXPENSE_CATEGORIES[0], amount: '', date: todayKey() });
  };

  const doDelete = () => {
    if (!deleteExp) return;
    dispatch({ type: 'DELETE_EXPENSE', id: deleteExp.id });
    toast('Expense removed');
    setDeleteExp(null);
  };

  const exportAccounts = () => {
    downloadCSV(
      `studydesk-accounts-${branch.id}-${month}.csv`,
      ['Type', 'Date', 'Category / Receipt', 'Description', 'Amount'],
      [
        ...monthPayments.map((p) => ['Income', p.date, p.receiptNo, state.members.find((m) => m.id === p.memberId)?.name || '', p.amount]),
        ...monthExpenses.map((e) => ['Expense', e.date, e.category, e.title, e.amount]),
        ['Summary', '', '', 'Total revenue', revenue],
        ['Summary', '', '', 'Total expenses', expenseTotal],
        ['Summary', '', '', 'Net profit', net]
      ]
    );
    toast('Monthly accounts exported');
  };

  const exportPL = () => {
    downloadCSV(
      `studydesk-pnl-${branch.id}.csv`,
      ['Month', 'Revenue', 'Expenses', 'Net'],
      plRows.map((r) => [monthLabel(r.key), r.rev, r.exp, r.net])
    );
    toast('P&L ledger exported');
  };

  const membersWithoutLocker = branchMembers.filter((m) => !m.locker);

  return (
    <>
      <PageHead
        title="Lockers, expenses & P&L"
        subtitle={`Locker grid L-01 to L-${pad2(LOCKER_COUNT)} plus a live profit-and-loss ledger for ${branch.name}.`}
        chip={<Badge tone="indigo">{monthLabel(month)}</Badge>}
        actions={
          <>
            <Select value={month} onChange={(e) => setMonth(e.target.value)} className="select-sm">
              {lastMonths(8).reverse().map((m) => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </Select>
            <Button variant="outline" size="sm" icon={<Download size={14} />} onClick={exportAccounts}>Export accounts</Button>
          </>
        }
      />

      <section className="stat-grid">
        <Stat label="Locker occupancy" value={taken} format={(n) => `${Math.round(n)} / ${LOCKER_COUNT}`} tone="indigo" delay={0} icon={<Lock size={17} />} sub={`${LOCKER_COUNT - taken} lockers free`} foot={<Progress value={(taken / LOCKER_COUNT) * 100} height={6} />} />
        <Stat label="Locker revenue" value={lockerRevenue} format={(n) => `${formatINR(n)}/mo`} tone="green" delay={90} icon={<Wallet size={17} />} sub={`₹${LOCKER_RATE} per locker`} />
        <Stat label="Revenue" value={revenue} format={(n) => formatINR(n)} tone="green" delay={180} icon={<ArrowUpRight size={17} />} sub={`${monthPayments.length} receipts in ${monthLabel(month)}`} />
        <Stat label="Net profit" value={net} format={(n) => formatINR(n)} tone={net >= 0 ? 'indigo' : 'coral'} delay={270} icon={net >= 0 ? <TrendingUp size={17} /> : <ArrowDownRight size={17} />} sub={`${margin}% margin · ${formatINR(expenseTotal)} expenses`} />
      </section>

      <div className="ops-grid">
        <div className="card locker-card">
          <div className="card-head">
            <div>
              <h3>Locker grid</h3>
              <p>Tap a free locker to allocate it, or an occupied one to release it.</p>
            </div>
            <Badge tone="green">{taken}/{LOCKER_COUNT} in use</Badge>
          </div>
          <div className="locker-grid">
            {lockers.map((l) => (
              <button key={l.code} className={`locker ${l.member ? 'taken' : 'free'}`} onClick={() => openLocker(l)}>
                <span className="locker-icon"><LockerIcon size={18} /></span>
                <strong className="mono">{l.code}</strong>
                <span className="locker-owner">{l.member ? l.member.name.split(' ')[0] : 'Free'}</span>
                {l.member ? <i className="locker-dot" /> : <Plus size={13} className="locker-plus" />}
              </button>
            ))}
          </div>
          <div className="locker-legend">
            <span><i className="legend-dot vacant" /> Free</span>
            <span><i className="legend-dot occupied" /> Allocated</span>
            <span className="muted-sm">Locker billing ₹{LOCKER_RATE}/month, collected with the seat fee.</span>
          </div>
        </div>

        <div className="card expense-card">
          <div className="card-head">
            <div>
              <h3>Add expense</h3>
              <p>Electricity, Wi-Fi, water, salary and rent — all feed the P&amp;L.</p>
            </div>
          </div>
          <form onSubmit={addExpense} className="expense-form">
            <Field label="Title">
              <Input value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="e.g. AC servicing" />
            </Field>
            <div className="form-row">
              <Field label="Category">
                <Select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
                  {EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>
              <Field label="Amount ₹">
                <Input type="number" min="0" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} placeholder="2500" className="mono" />
              </Field>
            </div>
            <div className="form-row">
              <Field label="Date">
                <Input type="date" value={expForm.date} onChange={(e) => setExpForm({ ...expForm, date: e.target.value })} />
              </Field>
              <div className="expense-submit">
                <Button type="submit" icon={<Plus size={15} />}>Add expense</Button>
              </div>
            </div>
          </form>

          <div className="category-bars">
            {categoryTotals.length ? (
              categoryTotals.map(([cat, amt]) => (
                <div key={cat} className="cat-row">
                  <div className="cat-head"><span>{cat}</span><span className="mono">{formatINR(amt)}</span></div>
                  <Progress value={expenseTotal ? (amt / expenseTotal) * 100 : 0} tone="coral" height={6} />
                </div>
              ))
            ) : (
              <p className="muted-sm">No expenses logged for {monthLabel(month)} yet.</p>
            )}
          </div>
        </div>

        <div className="card expense-list-card">
          <div className="card-head">
            <div>
              <h3>{monthLabel(month)} expenses</h3>
              <p>{monthExpenses.length} entries · {formatINR(expenseTotal)} total</p>
            </div>
            <Badge tone="coral">{formatINR(expenseTotal)}</Badge>
          </div>
          <ul className="expense-list">
            {monthExpenses.map((e) => (
              <li key={e.id}>
                <span className="exp-icon"><Zap size={15} /></span>
                <div className="exp-main">
                  <strong>{e.title}</strong>
                  <span>{e.category} · {fmtDate(e.date)}</span>
                </div>
                <strong className="mono">{formatINR(e.amount)}</strong>
                <button className="icon-btn danger" onClick={() => setDeleteExp(e)} title="Delete expense"><Trash2 size={15} /></button>
              </li>
            ))}
            {!monthExpenses.length && <li className="muted-sm">Nothing logged this month.</li>}
          </ul>
        </div>

        <div className="card pl-card">
          <div className="card-head">
            <div>
              <h3>Profit &amp; loss</h3>
              <p>Revenue minus operating expenses, month by month.</p>
            </div>
            <Button variant="ghost" size="sm" icon={<Download size={13} />} onClick={exportPL}>CSV</Button>
          </div>

          <div className="pl-summary">
            <div><span>Revenue</span><strong className="mono">{formatINR(revenue)}</strong></div>
            <div><span>Expenses</span><strong className="mono">{formatINR(expenseTotal)}</strong></div>
            <div className="net"><span>Net profit</span><strong className="mono">{formatINR(net)}</strong><small>{margin}% margin</small></div>
          </div>

          <div className="pl-rows">
            {plRows.map((r) => {
              const max = Math.max(1, ...plRows.map((x) => Math.max(x.rev, x.exp)));
              return (
                <div key={r.key} className={`pl-row${r.key === month ? ' active' : ''}`}>
                  <span className="pl-month">{monthLabel(r.key)}</span>
                  <div className="pl-bars">
                    <i className="rev" style={{ width: `${(r.rev / max) * 100}%` }} title={`Revenue ${formatINR(r.rev)}`} />
                    <i className="exp" style={{ width: `${(r.exp / max) * 100}%` }} title={`Expenses ${formatINR(r.exp)}`} />
                  </div>
                  <span className={`pl-net mono ${r.net >= 0 ? '' : 'neg'}`}>{formatINR(r.net)}</span>
                </div>
              );
            })}
          </div>
          <div className="pl-legend">
            <span><i className="dot rev" /> Revenue</span>
            <span><i className="dot exp" /> Expenses</span>
            <button className="link-btn" onClick={exportAccounts}><IndianRupee size={12} /> Monthly accounts</button>
          </div>
        </div>
      </div>

      <Modal
        open={!!lockerModal}
        onClose={() => setLockerModal(null)}
        title={lockerModal ? `Locker ${lockerModal.code}` : ''}
        subtitle={
          lockerModal?.member
            ? `Allocated to ${lockerModal.member.name} · ${lockerModal.member.memberId}`
            : 'This locker is free and ready to allocate.'
        }
        footer={
          lockerModal?.member ? (
            <div className="row-actions end">
              <Button variant="outline" onClick={() => setLockerModal(null)}>Close</Button>
              <Button variant="danger" onClick={releaseLocker}>Release locker</Button>
            </div>
          ) : (
            <div className="row-actions end">
              <Button variant="outline" onClick={() => setLockerModal(null)}>Cancel</Button>
              <Button onClick={assignLocker} disabled={!lockerMember}>Assign locker</Button>
            </div>
          )
        }
      >
        {lockerModal && (
          lockerModal.member ? (
            <div className="locker-detail">
              <div><span>Member</span><strong>{lockerModal.member.name}</strong></div>
              <div><span>Seat</span><strong className="mono">#{pad2(lockerModal.member.seat)} · {lockerModal.member.shift}</strong></div>
              <div><span>Billing</span><strong>{formatINR(LOCKER_RATE)}/month</strong></div>
              <div><span>Phone</span><strong className="mono">{lockerModal.member.phone}</strong></div>
              <p className="muted-sm">Releasing the locker frees it immediately for another member.</p>
            </div>
          ) : (
            <div>
              <Field label="Assign to member" hint={`${membersWithoutLocker.length} members currently without a locker.`}>
                <Select value={lockerMember} onChange={(e) => setLockerMember(e.target.value)}>
                  <option value="">Select member…</option>
                  {membersWithoutLocker.map((m) => <option key={m.id} value={m.id}>{m.name} · Seat {pad2(m.seat)} · {m.shift}</option>)}
                </Select>
              </Field>
              <div className="locker-price-note"><Lock size={15} /> Adds {formatINR(LOCKER_RATE)}/month to the member&apos;s billing.</div>
            </div>
          )
        )}
      </Modal>

      <Modal
        open={!!deleteExp}
        onClose={() => setDeleteExp(null)}
        title="Delete expense?"
        footer={<div className="row-actions end"><Button variant="outline" onClick={() => setDeleteExp(null)}>Cancel</Button><Button variant="danger" onClick={doDelete}>Delete</Button></div>}
      >
        {deleteExp && <p className="muted">{deleteExp.title} · {formatINR(deleteExp.amount)} on {fmtDate(deleteExp.date)}. This removes it from the P&amp;L.</p>}
      </Modal>
    </>
  );
}