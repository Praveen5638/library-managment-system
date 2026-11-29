import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  ClipboardCopy,
  Database,
  Download,
  Fingerprint,
  KeyRound,
  Radio,
  RefreshCw,
  Save,
  Store,
  Upload,
  Wifi
} from 'lucide-react';
import { useApp } from '../lib/store';
import {
  csvRowsForMembers,
  downloadCSV,
  downloadJSON,
  fmtDateTime,
  fmtTime,
  todayKey
} from '../lib/utils';
import {
  Badge,
  Button,
  CopyButton,
  Field,
  Input,
  Modal,
  PageHead,
  Select,
  Switch,
  useToast
} from '../components/ui';

export default function Settings() {
  const { state, dispatch, branch, branchMembers } = useApp();
  const toast = useToast();
  const importRef = useRef(null);
  const [profile, setProfile] = useState({
    name: '', city: '', address: '', phone: '', upiId: '', gstin: '', gstEnabled: true
  });
  const [rfid, setRfid] = useState({ enabled: false, endpoint: '', apiKey: '', lastEventAt: null });
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setProfile({
      name: branch.name || '',
      city: branch.city || '',
      address: branch.address || '',
      phone: branch.phone || '',
      upiId: branch.upiId || '',
      gstin: branch.gstin || '',
      gstEnabled: branch.gstEnabled !== false
    });
  }, [branch]);

  useEffect(() => {
    setRfid(state.settings.rfid || { enabled: false, endpoint: '', apiKey: '', lastEventAt: null });
  }, [state.settings.rfid]);

  const saveProfile = () => {
    if (!profile.name.trim() || !profile.city.trim()) {
      toast('Branch name and city cannot be empty.', 'error');
      return;
    }
    dispatch({ type: 'UPDATE_BRANCH', id: branch.id, patch: profile });
    toast('Branch profile saved');
  };

  const setSetting = (patch) => dispatch({ type: 'UPDATE_SETTINGS', patch });
  const setRfidField = (patch) => {
    const next = { ...rfid, ...patch };
    setRfid(next);
    setSetting({ rfid: next });
  };

  const testHook = () => {
    if (!rfid.endpoint.trim()) {
      toast('Add a webhook endpoint before testing.', 'error');
      return;
    }
    setRfidField({ lastEventAt: new Date().toISOString() });
    toast(`Handshake acknowledged by ${rfid.endpoint.replace(/^https?:\/\//, '').split('/')[0]} (simulated)`);
  };

  const generateKey = () => {
    const key = `sd_live_${Math.random().toString(36).slice(2, 10)}${Math.random().toString(36).slice(2, 8)}`;
    setRfidField({ apiKey: key });
    toast('New API key generated — copy it into your door controller');
  };

  const exportJson = () => {
    downloadJSON(`studydesk-backup-${todayKey()}.json`, state);
    toast('Full backup downloaded');
  };

  const exportStudents = () => {
    downloadCSV(
      `students-${branch.city.toLowerCase()}-${todayKey()}.csv`,
      ['Member ID', 'Name', 'Father', 'Phone', 'Exam', 'ID Type', 'ID Last 4', 'Branch', 'Seat', 'Zone', 'Shift', 'Fee', 'Plan (months)', 'Locker', 'Status', 'Joined', 'Valid till'],
      csvRowsForMembers(branchMembers, state.branches)
    );
    toast('Student list exported');
  };

  const exportAttendance = () => {
    const memberMap = new Map(state.members.map((m) => [m.id, m]));
    const rows = state.attendance
      .filter((a) => a.branchId === branch.id)
      .sort((a, b) => (a.inAt < b.inAt ? 1 : -1))
      .map((a) => {
        const m = memberMap.get(a.memberId);
        const mins = a.outAt ? Math.round((new Date(a.outAt) - new Date(a.inAt)) / 60000) : '';
        return [a.date, m?.memberId || a.memberId, m?.name || '', m?.shift || '', fmtTime(a.inAt), a.outAt ? fmtTime(a.outAt) : '', mins];
      });
    downloadCSV(
      `attendance-${branch.city.toLowerCase()}-${todayKey()}.csv`,
      ['Date', 'Member ID', 'Name', 'Shift', 'Check-in', 'Check-out', 'Minutes'],
      rows
    );
    toast('Attendance register exported');
  };

  const importJson = async (file) => {
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!Array.isArray(data.branches) || !Array.isArray(data.members)) {
        throw new Error('Missing branches or members array');
      }
      dispatch({ type: 'IMPORT_DATA', data: { ...data, version: 3 } });
      toast(`Backup restored — ${data.members.length} members, ${data.branches.length} branches`);
    } catch (err) {
      toast(`Could not import: ${err.message}`, 'error');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  };

  const doReset = () => {
    dispatch({ type: 'RESET_DATA' });
    setConfirmReset(false);
    toast('Demo workspace reset to seeded data');
  };

  const hookPayload = `POST ${rfid.endpoint || 'https://your-controller/api/events'}
Authorization: Bearer ${rfid.apiKey ? `${rfid.apiKey.slice(0, 8)}…` : 'YOUR_API_KEY'}

{
  "event": "door.access",
  "branchId": "${branch.id}",
  "tag": "RFID-0A1B2C",
  "direction": "in",
  "timestamp": "${new Date().toISOString()}"
}`;

  return (
    <div className="page">
      <PageHead
        eyebrow="Workspace"
        title="Settings & integrations"
        subtitle="Branch identity, reminder automation, door hardware hooks and local-first backups."
        actions={<Badge tone="green" dot>Local-first · {branch.name}</Badge>}
      />

      <div className="settings-grid">
        <section className="card settings-card">
          <div className="card-head">
            <div><h3><Store size={16} /> Branch profile</h3><p>Appears on receipts, passes and WhatsApp messages.</p></div>
          </div>
          <div className="form-row">
            <Field label="Branch name">
              <Input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </Field>
            <Field label="City">
              <Input value={profile.city} onChange={(e) => setProfile({ ...profile, city: e.target.value })} />
            </Field>
          </div>
          <Field label="Address">
            <Input value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
          </Field>
          <div className="form-row">
            <Field label="Phone">
              <Input value={profile.phone} className="mono" onChange={(e) => setProfile({ ...profile, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
            </Field>
            <Field label="UPI ID">
              <Input value={profile.upiId} className="mono" onChange={(e) => setProfile({ ...profile, upiId: e.target.value })} />
            </Field>
          </div>
          <div className="form-row">
            <Field label="GSTIN">
              <Input value={profile.gstin} className="mono" onChange={(e) => setProfile({ ...profile, gstin: e.target.value.toUpperCase() })} />
            </Field>
            <div className="field">
              <label>GST invoices</label>
              <div className="switch-row">
                <Switch checked={profile.gstEnabled} onChange={(v) => setProfile({ ...profile, gstEnabled: v })} />
                <span>{profile.gstEnabled ? 'Receipts show 18% GST breakup' : 'Simple non-GST receipts'}</span>
              </div>
            </div>
          </div>
          <Button icon={<Save size={15} />} onClick={saveProfile}>Save profile</Button>
        </section>

        <section className="card settings-card">
          <div className="card-head">
            <div><h3><BellRing size={16} /> Reminders & alerts</h3><p>Fees first, parents second — never both by accident.</p></div>
          </div>

          <div className="setting-row">
            <div><strong>Fee expiry reminders</strong><span>WhatsApp nudge before validity ends.</span></div>
            <Switch checked={state.settings.autoReminder} onChange={(v) => setSetting({ autoReminder: v })} />
          </div>
          <div className="setting-row">
            <div><strong>Reminder lead time</strong><span>How many days before expiry to send.</span></div>
            <Select
              value={String(state.settings.reminderDays)}
              onChange={(e) => setSetting({ reminderDays: Number(e.target.value) })}
              className="mini-select"
            >
              {[1, 2, 3, 5, 7].map((d) => <option key={d} value={d}>{d} day{d > 1 ? 's' : ''} before</option>)}
            </Select>
          </div>
          <div className="setting-row">
            <div><strong>Parent absent alerts</strong><span>Optional WhatsApp to guardian after 3 missed days.</span></div>
            <Switch checked={state.settings.parentAlerts} onChange={(v) => setSetting({ parentAlerts: v })} />
          </div>

          <div className="reminder-preview">
            <span className="mini-label">Preview · Hinglish</span>
            <p>
              Namaste <strong>Rahul ji</strong>, aapki seat #14 ki fee <strong>3 din</strong> me renew karni hai.
              UPI: <span className="mono">{branch.upiId || 'branch@upi'}</span>. Dhanyavaad — {branch.name}.
            </p>
            <Badge tone="indigo">Delivered via WhatsApp Cloud API in production</Badge>
          </div>

          <div className="setting-row">
            <div><strong>Reminders sent this month</strong><span>Simulated in demo mode.</span></div>
            <strong className="mono">{[18, 24, 31][state.branches.findIndex((b) => b.id === branch.id) % 3]}</strong>
          </div>
        </section>

        <section className="card settings-card wide">
          <div className="card-head">
            <div><h3><Fingerprint size={16} /> Biometric / RFID door hook</h3><p>Push door events into attendance automatically — camera QR stays as fallback.</p></div>
            <Badge tone={rfid.enabled ? 'green' : 'slate'} dot>{rfid.enabled ? 'Hook live' : 'Hook off'}</Badge>
          </div>

          <div className="setting-row">
            <div><strong>Enable hardware webhook</strong><span>Accept check-in / check-out events from any controller.</span></div>
            <Switch checked={rfid.enabled} onChange={(v) => setRfidField({ enabled: v })} />
          </div>

          <div className="form-row">
            <Field label="Webhook endpoint" hint="POST from your access controller or middleware.">
              <Input value={rfid.endpoint} className="mono" onChange={(e) => setRfidField({ endpoint: e.target.value })} placeholder="https://api.studydesk.pro/v1/door-events" />
            </Field>
            <Field label="Bearer API key">
              <div className="input-inline">
                <Input value={rfid.apiKey} className="mono" type="text" onChange={(e) => setRfidField({ apiKey: e.target.value })} placeholder="sd_live_…" />
                <button className="icon-btn" title="Generate key" onClick={generateKey}><RefreshCw size={15} /></button>
              </div>
            </Field>
          </div>

          <div className="hook-grid">
            <div className="hook-code">
              <div className="hook-code-head">
                <span><Radio size={12} /> Event contract</span>
                <CopyButton text={hookPayload} />
              </div>
              <pre className="mono">{hookPayload}</pre>
            </div>
            <div className="hook-side">
              <div className="hook-stat">
                <KeyRound size={15} />
                <div><span>Last event</span><strong>{rfid.lastEventAt ? fmtDateTime(rfid.lastEventAt) : 'No events yet'}</strong></div>
              </div>
              <div className="hook-stat">
                <Wifi size={15} />
                <div><span>Tag format</span><strong className="mono">STUDYDESK|TAG|…|{branch.id}</strong></div>
              </div>
              <Button variant="outline" icon={<Radio size={15} />} onClick={testHook}>Send test event</Button>
              <p className="side-note">The demo records the handshake locally. A real deployment maps tag → member before writing attendance.</p>
            </div>
          </div>
        </section>

        <section className="card settings-card">
          <div className="card-head"><div><h3><Database size={16} /> Data & backup</h3><p>Everything lives in this browser's localStorage.</p></div></div>
          <div className="data-stats">
            <div><span>Members</span><strong className="mono">{state.members.length}</strong></div>
            <div><span>Attendance rows</span><strong className="mono">{state.attendance.length}</strong></div>
            <div><span>Payments</span><strong className="mono">{state.payments.length}</strong></div>
            <div><span>Expenses</span><strong className="mono">{state.expenses.length}</strong></div>
          </div>
          <div className="data-actions">
            <Button variant="outline" icon={<Download size={15} />} onClick={exportJson}>Full JSON backup</Button>
            <Button variant="outline" icon={<Download size={15} />} onClick={exportStudents}>Students CSV</Button>
            <Button variant="outline" icon={<Download size={15} />} onClick={exportAttendance}>Attendance CSV</Button>
            <button className="btn btn-outline" onClick={() => importRef.current?.click()}>
              <Upload size={15} /> Import JSON
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => importJson(e.target.files?.[0])}
            />
          </div>
          <p className="side-note">Importing replaces the whole workspace. Export a backup first if you are testing.</p>
        </section>

        <section className="card settings-card danger-zone">
          <div className="card-head"><div><h3><AlertTriangle size={16} /> Danger zone</h3><p>Reset returns to the seeded 3-branch demo.</p></div></div>
          <div className="danger-row">
            <div>
              <strong>Reset demo data</strong>
              <span>All members, fees, attendance and expenses are replaced.</span>
            </div>
            <Button variant="danger" icon={<RefreshCw size={15} />} onClick={() => setConfirmReset(true)}>Reset</Button>
          </div>
          <div className="danger-row">
            <div>
              <strong>Privacy</strong>
              <span>No data leaves this device. Camera frames are decoded locally for QR scans.</span>
            </div>
            <Badge tone="green"><CheckCircle2 size={12} /> Local only</Badge>
          </div>
        </section>
      </div>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset the demo workspace?"
        subtitle="This cannot be undone — export a backup first if needed."
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmReset(false)}>Keep my data</Button>
            <Button variant="danger" onClick={doReset}>Yes, reset everything</Button>
          </>
        }
      >
        <p className="muted-sm">
          Members, fee records, attendance, lockers, expenses, waitlist and tickets for all branches will be replaced
          with fresh seeded demo data. Your theme preference stays.
        </p>
      </Modal>

      <p className="settings-foot mono">Storage key studydesk_pro_v3 · schema v3 · {branch.id}</p>
    </div>
  );
}