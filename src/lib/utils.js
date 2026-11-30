import { LOCKER_RATE, SHIFT_MAP, ZONE_DEFS } from './constants';

/* ————— basic ————— */
export const pad2 = (n) => String(n).padStart(2, '0');
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const uid = (prefix = 'id') =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const sum = (arr, fn = (x) => x) => arr.reduce((t, x) => t + (Number(fn(x)) || 0), 0);
export const initials = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'SD';

export function formatINR(n, withDecimals = false) {
  const num = Number(n) || 0;
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0
  })}`;
}

export function formatCompactINR(n) {
  const num = Number(n) || 0;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${num}`;
}

/* ————— dates ————— */
export function dateKey(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
}
export const todayKey = () => dateKey(new Date());

export function parseKey(key) {
  const [y, m, d] = String(key).split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysToKey(key, days) {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function addMonthsToKey(key, months) {
  const d = parseKey(key);
  d.setMonth(d.getMonth() + months);
  return dateKey(d);
}

export const daysUntil = (key, from = todayKey()) =>
  Math.round((parseKey(key) - parseKey(from)) / 86400000);

export function fmtDate(key, opts = { day: '2-digit', month: 'short', year: 'numeric' }) {
  if (!key) return '—';
  return parseKey(key).toLocaleDateString('en-IN', opts);
}

export function fmtDateLong(key) {
  if (!key) return '—';
  return parseKey(key).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
}

export function fmtTime(iso) {
  if (!iso) return '—';
  return new Date(iso)
    .toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    .toUpperCase();
}

export function fmtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return `${fmtDate(dateKey(d))} · ${fmtTime(iso)}`;
}

export function monthKeyOf(key = todayKey()) {
  return String(key).slice(0, 7);
}
export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
}
export function lastMonths(n, from = new Date()) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(from.getFullYear(), from.getMonth() - i, 1);
    out.push(`${d.getFullYear()}-${pad2(d.getMonth() + 1)}`);
  }
  return out;
}
export function relDay(key) {
  const diff = daysUntil(key);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return fmtDate(key);
}

export function isoAt(key, hour, minute = 0) {
  const d = parseKey(key);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/* ————— shifts & conflict engine ————— */
export function shiftsOverlap(a, b) {
  const A = SHIFT_MAP[a];
  const B = SHIFT_MAP[b];
  if (!A || !B) return false;
  return A.start < B.end && B.start < A.end;
}

export function rangesOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart <= bEnd && bStart <= aEnd;
}

export function seatConflict(members, { seat, shift, startKey, endKey, ignoreId }) {
  return (
    members.find(
      (m) =>
        m.seat === Number(seat) &&
        m.id !== ignoreId &&
        shiftsOverlap(m.shift, shift) &&
        rangesOverlap(m.startedAt || '2000-01-01', m.validTill, startKey, endKey)
    ) || null
  );
}

export function occupantForShift(members, seat, shift) {
  return members.find((m) => m.seat === Number(seat) && shiftsOverlap(m.shift, shift)) || null;
}

export function vacantSeatIds(members, shift, branch = null) {
  return branchSeats(branch)
    .filter((s) => !s.maintenance && !occupantForShift(members, s.id, shift))
    .map((s) => s.id);
}

export function shiftOccupancy(members, shift, branch = null) {
  const seats = branchSeats(branch);
  const total = seats.length;
  const maintenance = seats.filter((s) => s.maintenance).length;
  const occupied = seats.filter((s) => !s.maintenance && occupantForShift(members, s.id, shift)).length;
  const vacant = Math.max(0, total - occupied - maintenance);
  return { total, occupied, maintenance, vacant, pct: total ? Math.round((occupied / total) * 100) : 0 };
}

/* ————— seats & zones ————— */
export function buildSeats() {
  const seats = [];
  let n = 0;
  ZONE_DEFS.forEach((z) => {
    const prefix = z.id === 'silent' ? 'SZ' : z.id === 'ac' ? 'AC' : 'DZ';
    for (let r = 0; r < z.rows; r++) {
      for (let c = 0; c < z.cols; c++) {
        n += 1;
        seats.push({ id: n, label: pad2(n), code: `${prefix}-${pad2(r * z.cols + c + 1)}`, zoneId: z.id, row: r, col: c, maintenance: false });
      }
    }
  });
  return seats;
}
export const SEATS = buildSeats();
export function branchZones(branch) {
  return Array.isArray(branch?.zones) && branch.zones.length ? branch.zones : ZONE_DEFS;
}
export function branchSeats(branch) {
  return Array.isArray(branch?.seats) ? branch.seats.filter((s) => !s.archived) : SEATS;
}
export const seatById = (id, branch = null) => branchSeats(branch).find((s) => s.id === Number(id));
export const zoneSeats = (zoneId, branch = null) => branchSeats(branch).filter((s) => s.zoneId === zoneId);
export const zoneDef = (zoneId, branch = null) => {
  const zones = branchZones(branch);
  return zones.find((z) => z.id === zoneId) || zones[0];
};
export const seatLabel = (id, branch = null) => {
  const s = seatById(id, branch);
  return s?.code ? s.code : `Seat ${pad2(id)}`;
};

export function zoneOccupancy(members, shift, branch = null) {
  return branchZones(branch).map((z) => {
    const seats = zoneSeats(z.id, branch);
    const maintenance = seats.filter((s) => s.maintenance).length;
    const occupied = seats.filter((s) => !s.maintenance && occupantForShift(members, s.id, shift)).length;
    const vacant = Math.max(0, seats.length - occupied - maintenance);
    return { ...z, total: seats.length, occupied, maintenance, vacant, pct: seats.length ? Math.round((occupied / seats.length) * 100) : 0 };
  });
}

export function vacantByShift(members, branch = null) {
  return Object.keys(SHIFT_MAP).map((shift) => ({
    shift,
    ...shiftOccupancy(members, shift, branch),
    seats: vacantSeatIds(members, shift, branch)
  }));
}

/* ————— fees ————— */
export function feeState(member) {
  if (!member) return 'paid';
  const left = daysUntil(member.validTill);
  if (member.status === 'due') return left < 0 ? 'overdue' : 'pending';
  if (left < 0) return 'overdue';
  if (left <= 3) return 'expiring';
  return 'paid';
}

export function feeStateLabel(state) {
  return { paid: 'Paid', expiring: 'Expiring soon', overdue: 'Overdue', pending: 'Pending' }[state] || state;
}

export function planPrice({ monthly, months, locker, discount }) {
  const base = Math.round(monthly * months);
  const discountAmt = Math.round(base * (discount || 0));
  const lockerFee = locker ? LOCKER_RATE * months : 0;
  const total = base - discountAmt + lockerFee;
  return { base, discountAmt, lockerFee, total, perMonth: Math.round(total / Math.max(1, months)) };
}

export function gstBreakup(amount, enabled, rate = 0.18) {
  const total = Number(amount) || 0;
  if (!enabled) return { enabled: false, base: total, cgst: 0, sgst: 0, total, rate: 0 };
  const base = Math.round(total / (1 + rate));
  const tax = total - base;
  const cgst = Math.round(tax / 2);
  return { enabled: true, base, cgst, sgst: tax - cgst, total, rate };
}

/* ————— attendance ————— */
export function sessionMinutes(session, now = Date.now()) {
  if (!session?.inAt) return 0;
  const end = session.outAt ? new Date(session.outAt).getTime() : now;
  return Math.max(0, Math.round((end - new Date(session.inAt).getTime()) / 60000));
}
export function fmtDuration(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
}

export function sessionsFor(memberId, attendance, key = todayKey()) {
  return attendance.filter((a) => a.memberId === memberId && a.date === key);
}

export function attendanceStats(member, attendance) {
  const today = todayKey();
  const todaySessions = sessionsFor(member.id, attendance, today);
  const open = todaySessions.find((s) => !s.outAt) || null;
  const todayMins = sum(todaySessions, (s) => sessionMinutes(s));
  const prefix = monthKeyOf(today);
  const monthSessions = attendance.filter((a) => a.memberId === member.id && a.date.startsWith(prefix));
  const daySet = new Set(monthSessions.map((s) => s.date));
  const monthMins = sum(monthSessions, (s) => sessionMinutes(s));
  const dayOfMonth = parseKey(today).getDate();
  const pct = Math.min(100, Math.round((daySet.size / Math.max(1, dayOfMonth)) * 100));

  let streak = 0;
  const cursor = parseKey(today);
  if (!daySet.has(today)) cursor.setDate(cursor.getDate() - 1);
  while (daySet.has(dateKey(cursor)) && streak < 400) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const attendedDays = [...daySet].sort();
  return { todaySessions, open, todayMins, monthDays: daySet.size, monthMins, pct, streak, attendedDays };
}

export function leaderboard(members, attendance, limit = 8) {
  const prefix = monthKeyOf();
  const rows = members.map((m) => {
    const mins = sum(
      attendance.filter((a) => a.memberId === m.id && a.date.startsWith(prefix)),
      (s) => sessionMinutes(s)
    );
    return { member: m, minutes: mins };
  });
  rows.sort((a, b) => b.minutes - a.minutes);
  return rows.slice(0, limit);
}

export function liveCheckIns(attendance, branchId) {
  const today = todayKey();
  return attendance
    .filter((a) => a.date === today && a.branchId === branchId && !a.outAt)
    .sort((a, b) => new Date(b.inAt) - new Date(a.inAt));
}

/* ————— whatsapp / upi ————— */
export function waPhone(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) return d;
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) return `91${d}`;
  return d;
}
export function waLink(phone, text) {
  return `https://wa.me/${waPhone(phone)}?text=${encodeURIComponent(text)}`;
}
export function upiUri({ pa, pn, am, tn }) {
  const qs = new URLSearchParams({ pa, pn, am: String(Math.round(am)), cu: 'INR', tn });
  return `upi://pay?${qs.toString()}`;
}

export function reminderMessage({ member, branch, lang = 'hi', feeStateKey }) {
  const due = feeStateKey === 'overdue' ? 'overdue hai' : 'jaldi due hai';
  const upi = upiUri({
    pa: branch.upiId,
    pn: branch.name,
    am: member.monthlyFee,
    tn: `${member.memberId} seat ${pad2(member.seat)} fee`
  });
  if (lang === 'en') {
    return `Hello ${member.name},\n\nThis is a fee reminder from ${branch.name}. Your seat #${pad2(member.seat)} (${member.shift} shift) fee of ${formatINR(
      member.monthlyFee
    )} is ${feeStateKey === 'overdue' ? 'overdue' : 'due soon'}.\nValidity: ${fmtDate(member.validTill)}\n\nPay via UPI: ${upi}\nOr visit the desk.\n\n— ${branch.name}, ${branch.city}`;
  }
  return `Namaste ${member.name} ji,\n\n${branch.name} se fee reminder: Seat #${pad2(member.seat)} (${member.shift} shift) ki fee ${formatINR(
    member.monthlyFee
  )} ${due}.\nValid till: ${fmtDate(member.validTill)}\n\nUPI se pay karein: ${upi}\nYa desk par aakar renew karwa lein.\n\n— ${branch.name}, ${branch.city}`;
}

export function welcomeMessage({ member, branch, plan }) {
  return `Welcome to ${branch.name}, ${member.name}!\n\nYour seat #${pad2(member.seat)} is confirmed.\nZone: ${zoneDef(
    member.zoneId
  ).name} · Shift: ${member.shift} (${SHIFT_MAP[member.shift].time})\nPlan: ${plan} month(s) · Valid till: ${fmtDate(
    member.validTill
  )}\nMember ID: ${member.memberId}\n\nShow your QR pass at the entrance for entry/exit.\n\n— ${branch.name}, ${branch.city}`;
}

/* ————— misc ————— */
export function statusTone(state) {
  return { paid: 'green', expiring: 'amber', overdue: 'coral', pending: 'indigo' }[state] || 'slate';
}

export function downloadCSV(filename, header, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = `\uFEFF${[header, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

export function downloadJSON(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

export function readImageFile(file, maxSize = 320) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type?.startsWith('image/')) {
      reject(new Error('Please choose an image file (JPG/PNG).'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not read that image.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.readAsDataURL(file);
  });
}

export function memberQrPayload(member) {
  return `STUDYDESK|MEMBER|${member.memberId}|${member.branchId}`;
}
export function kioskQrPayload(branchId) {
  return `STUDYDESK|KIOSK|${branchId}`;
}
export function tagQrPayload(tag, branchId) {
  return `STUDYDESK|TAG|${tag}|${branchId}`;
}

export function parseQr(text) {
  if (!text) return null;
  const parts = String(text).trim().split('|');
  if (parts[0] === 'STUDYDESK') {
    if (parts[1] === 'MEMBER') return { type: 'member', memberId: parts[2], branchId: parts[3] };
    if (parts[1] === 'KIOSK') return { type: 'kiosk', branchId: parts[2] };
    if (parts[1] === 'TAG') return { type: 'tag', tag: parts[2], branchId: parts[3] };
  }
  return { type: 'text', raw: text };
}

export function nextSeq(settings, key) {
  const n = Number(settings?.[key]) || 1001;
  return n;
}

export function csvRowsForMembers(members, branches) {
  return members.map((m) => [
    m.memberId,
    m.name,
    m.fatherName,
    m.phone,
    m.exam,
    m.idType,
    m.idLast4,
    branches.find((b) => b.id === m.branchId)?.name || m.branchId,
    `#${pad2(m.seat)}`,
    zoneDef(m.zoneId).name,
    m.shift,
    m.monthlyFee,
    m.planMonths,
    m.locker || '',
    m.status,
    m.startedAt,
    m.validTill
  ]);
}