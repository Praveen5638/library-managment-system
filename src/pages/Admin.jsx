import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Crown,
  IndianRupee,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Users,
  Wallet
} from 'lucide-react';
import { useApp } from '../lib/store';
import { SHIFT_MAP } from '../lib/constants';
import {
  feeState,
  formatINR,
  monthKeyOf,
  shiftOccupancy,
  todayKey
} from '../lib/utils';
import { Badge, Button, Field, Input, Modal, PageHead, Progress, Switch, useToast } from '../components/ui';
import { BuildingArt } from '../components/illustrations';

const EMPTY_FORM = {
  name: '',
  city: '',
  address: '',
  phone: '',
  upiId: '',
  gstin: '',
  gstEnabled: true
};

export default function Admin() {
  const { state, dispatch } = useApp();
  const toast = useToast();
  const [editing, setEditing] = useState(null); // null | 'new' | branch
  const [form, setForm] = useState(EMPTY_FORM);

  const monthKey = monthKeyOf();
  const today = todayKey();

  const rows = useMemo(() => {
    return state.branches.map((b) => {
      const members = state.members.filter((m) => m.branchId === b.id);
      const payments = state.payments.filter((p) => p.branchId === b.id && p.date.slice(0, 7) === monthKey);
      const expenses = state.expenses.filter((e) => e.branchId === b.id && e.date.slice(0, 7) === monthKey);
      const revenue = payments.reduce((s, p) => s + p.amount, 0);
      const spend = expenses.reduce((s, e) => s + e.amount, 0);
      const shiftKeys = Object.keys(SHIFT_MAP);
      const occupancy = Math.round(shiftKeys.reduce((s, k) => s + shiftOccupancy(members, k).pct, 0) / shiftKeys.length);
      const dues = members.filter((m) => ['overdue', 'pending', 'expiring'].includes(feeState(m))).length;
      const inside = state.attendance.filter((a) => a.branchId === b.id && a.date === today && !a.outAt).length;
      return { branch: b, members, revenue, spend, net: revenue - spend, occupancy, dues, inside, payments: payments.length };
    });
  }, [state, monthKey, today]);

  const totals = rows.reduce(
    (acc, r) => ({
      members: acc.members + r.members.length,
      revenue: acc.revenue + r.revenue,
      net: acc.net + r.net,
      dues: acc.dues + r.dues,
      inside: acc.inside + r.inside
    }),
    { members: 0, revenue: 0, net: 0, dues: 0, inside: 0 }
  );
  const maxRevenue = Math.max(1, ...rows.map((r) => r.revenue));

  const openNew = () => {
    if (state.branches.length >= 5) {
      toast('Demo plan supports up to 5 branches. Remove or merge one first.', 'error');
      return;
    }
    setForm(EMPTY_FORM);
    setEditing('new');
  };

  const openEdit = (branch) => {
    setForm({
      name: branch.name,
      city: branch.city || '',
      address: branch.address || '',
      phone: branch.phone || '',
      upiId: branch.upiId || '',
      gstin: branch.gstin || '',
      gstEnabled: branch.gstEnabled !== false
    });
    setEditing(branch);
  };

  const save = () => {
    if (!form.name.trim() || !form.city.trim()) {
      toast('Branch name and city are required.', 'error');
      return;
    }
    if (editing === 'new') {
      const id = `br_${Date.now()}`;
      dispatch({ type: 'ADD_BRANCH', branch: { id, ...form, name: form.name.trim(), city: form.city.trim() } });
      toast(`${form.name.trim()} added — it is now the active branch`);
    } else if (editing) {
      dispatch({ type: 'UPDATE_BRANCH', id: editing.id, patch: form });
      toast('Branch profile updated');
    }
    setEditing(null);
  };

  const openBranch = (branch) => {
    dispatch({ type: 'SET_BRANCH', branchId: branch.id });
    toast(`${branch.name} is now the active branch`);
  };

  return (
    <div className="page">
      <PageHead
        eyebrow="Super Admin"
        title="Branch command centre"
        subtitle="One login, every reading room. Compare collection, occupancy and dues before they become a problem."
        actions={
          <Button icon={<Plus size={15} />} onClick={openNew}>Add branch</Button>
        }
      />

      <div className="admin-stats">
        <div className="card admin-stat">
          <span className="stat-ico tone-indigo"><Building2 size={17} /></span>
          <div><span>Branches live</span><strong>{state.branches.length}<small>/ 5 branches on this plan</small></strong></div>
        </div>
        <div className="card admin-stat">
          <span className="stat-ico tone-green"><Users size={17} /></span>
          <div><span>Members across network</span><strong>{totals.members}<small>{totals.inside} inside right now</small></strong></div>
        </div>
        <div className="card admin-stat">
          <span className="stat-ico tone-amber"><IndianRupee size={17} /></span>
          <div><span>Collection this month</span><strong>{formatINR(totals.revenue)}<small>{formatINR(totals.net)} net profit</small></strong></div>
        </div>
        <div className="card admin-stat">
          <span className="stat-ico tone-coral"><Wallet size={17} /></span>
          <div><span>Fees needing action</span><strong>{totals.dues}<small>overdue, due or expiring</small></strong></div>
        </div>
      </div>

      <div className="branch-grid">
        {rows.map(({ branch, members, revenue, net, occupancy, dues, inside }) => (
          <article key={branch.id} className={`branch-card card${branch.id === state.activeBranchId ? ' is-active' : ''}`}>
            <div className="branch-banner">
              <span className="branch-banner-ico"><Building2 size={20} /></span>
              <div>
                <h3>{branch.name}</h3>
                <span><MapPin size={12} /> {branch.city}{branch.id === state.activeBranchId ? ' · active branch' : ''}</span>
              </div>
              <button className="icon-btn ghost" title="Edit branch" onClick={() => openEdit(branch)}><Pencil size={15} /></button>
            </div>

            <div className="branch-quick">
              <span><Users size={13} /> {members.length} members</span>
              <span><Crown size={13} /> {occupancy}% avg occupancy</span>
              <span className={dues ? 'warn' : ''}><Wallet size={13} /> {dues} fees due</span>
            </div>

            <div className="branch-money">
              <div><span>Month collection</span><strong>{formatINR(revenue)}</strong><Progress value={(revenue / maxRevenue) * 100} tone="indigo" /></div>
              <div><span>Net after expenses</span><strong className={net >= 0 ? 'green-text' : 'coral-text'}>{formatINR(net)}</strong><Progress value={Math.min(100, Math.abs(net / Math.max(1, revenue)) * 100)} tone={net >= 0 ? 'green' : 'coral'} /></div>
            </div>

            <div className="branch-live">
              <span className={`live-pill${inside ? ' on' : ''}`}><i className="live-dot" /> {inside} studying now</span>
              <Badge tone={branch.gstEnabled ? 'green' : 'slate'}>{branch.gstEnabled ? 'GST invoices on' : 'No GST'}</Badge>
            </div>

            <div className="branch-contact mono">
              <span><Phone size={12} /> {branch.phone || '—'}</span>
              <span>{branch.upiId || 'UPI not set'}</span>
            </div>

            <div className="branch-actions">
              <Button variant="outline" size="sm" onClick={() => openBranch(branch)} disabled={branch.id === state.activeBranchId}>
                {branch.id === state.activeBranchId ? 'Currently open' : 'Open branch'}
              </Button>
              <button className="link-btn" onClick={() => openEdit(branch)}>Edit profile <ArrowUpRight size={12} /></button>
            </div>
          </article>
        ))}

        {state.branches.length < 5 && (
          <button className="branch-add card" onClick={openNew}>
            <span className="branch-add-ico"><Plus size={22} /></span>
            <strong>Add a new branch</strong>
            <span>Rates, GSTIN, UPI and staff stay sandboxed per branch.</span>
          </button>
        )}
      </div>

      <div className="admin-lower">
        <section className="card">
          <div className="card-head">
            <div><h3>Branch scoreboard</h3><p>{new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} — collection vs net.</p></div>
            <Badge tone="indigo"><Crown size={12} /> Ranked by net</Badge>
          </div>
          <div className="table-wrap">
            <table className="data-table admin-table">
              <thead>
                <tr>
                  <th>Branch</th>
                  <th>Members</th>
                  <th>Occupancy</th>
                  <th>Collected</th>
                  <th>Expenses</th>
                  <th>Net</th>
                </tr>
              </thead>
              <tbody>
                {[...rows].sort((a, b) => b.net - a.net).map((r) => (
                  <tr key={r.branch.id}>
                    <td>
                      <div className="cell-main">
                        <strong>{r.branch.name}</strong>
                        <span>{r.branch.city}</span>
                      </div>
                    </td>
                    <td className="mono">{r.members.length}</td>
                    <td>
                      <div className="inline-progress">
                        <span className="mono">{r.occupancy}%</span>
                        <Progress value={r.occupancy} tone={r.occupancy > 85 ? 'coral' : 'indigo'} />
                      </div>
                    </td>
                    <td className="mono">{formatINR(r.revenue)}</td>
                    <td className="mono muted">{formatINR(r.spend)}</td>
                    <td className={`mono ${r.net >= 0 ? 'green-text' : 'coral-text'}`}>{formatINR(r.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card admin-notes">
          <div className="card-head"><div><h3>Super Admin powers</h3><p>Built for 2–5 branch operators.</p></div></div>
          <ul className="perm-list">
            <li><ShieldCheck size={15} /> Switch any branch from the top-left picker — data stays separated.</li>
            <li><ShieldCheck size={15} /> GST invoice toggle and GSTIN are stored per branch for compliant receipts.</li>
            <li><ShieldCheck size={15} /> Collection, expenses and net profit roll up across the network.</li>
            <li><ShieldCheck size={15} /> Add a branch and start admitting members in under a minute.</li>
          </ul>
          <div className="admin-tip">
            <BuildingArt size={96} />
            <p>This demo keeps all branches on one device. In production, each branch would sync to its own encrypted tenant.</p>
          </div>
          <button className="link-btn" onClick={() => openBranch(rows[0]?.branch)} disabled={!rows[0]}>
            Jump to {rows[0]?.branch.city} <ArrowRight size={12} />
          </button>
        </section>
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add a branch' : `Edit ${editing?.name || 'branch'}`}
        subtitle="Details print on receipts and WhatsApp reminders."
        width={560}
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save}>{editing === 'new' ? 'Create branch' : 'Save changes'}</Button>
          </>
        }
      >
        <div className="modal-form">
          <div className="form-row">
            <Field label="Branch name">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Civil Lines Scholars" />
            </Field>
            <Field label="City">
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Prayagraj" />
            </Field>
          </div>
          <Field label="Full address">
            <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Floor, street, pin code" />
          </Field>
          <div className="form-row">
            <Field label="Phone">
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="mono" placeholder="98XXXXXXXX" />
            </Field>
            <Field label="UPI ID">
              <Input value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} className="mono" placeholder="branch@okaxis" />
            </Field>
          </div>
          <div className="form-row">
            <Field label="GSTIN" hint="Printed on receipts when GST is on.">
              <Input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="mono" placeholder="09ABCDE1234F1Z5" />
            </Field>
            <div className="field">
              <label>GST invoices</label>
              <div className="switch-row">
                <Switch checked={form.gstEnabled} onChange={(v) => setForm({ ...form, gstEnabled: v })} />
                <span>{form.gstEnabled ? '18% GST breakup on receipts' : 'Simple receipts, no GST lines'}</span>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}