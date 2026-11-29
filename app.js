const params = new URLSearchParams(window.location.search);
const customLib = params.get("name");
if (customLib && customLib.trim()) {
  document.querySelectorAll("[data-lib-name]").forEach((el) => (el.textContent = customLib.trim()));
}

const TOTAL_SEATS = 24;
const SHIFTS = [
  { name: "Morning", label: "Morning (6AM–12PM)", rate: 800 },
  { name: "Afternoon", label: "Afternoon (12PM–6PM)", rate: 800 },
  { name: "Evening", label: "Evening (6PM–12AM)", rate: 750 },
  { name: "Full Day", label: "Full Day (6AM–10PM)", rate: 1400 }
];
const SHIFT_RATES = { Morning: 800, Afternoon: 800, Evening: 750, "Full Day": 1400 };
const STORAGE_KEY = "studydesk_pro_v2";

const DEFAULT_STUDENTS = [
  { id: 1, name: "Ankit Mishra", phone: "9839100001", exam: "UPSC CSE", shift: "Morning", seat: 1, fee: 800, payMode: "UPI", status: "paid", validTill: "2026-12-18", presentToday: true, checkIn: "06:15 AM", checkOut: "-", daysMonth: 19, locker: "L-01" },
  { id: 2, name: "Priya Srivastava", phone: "9839100002", exam: "UPPSC / PCS", shift: "Morning", seat: 2, fee: 800, payMode: "UPI", status: "due", validTill: "2026-11-28", presentToday: true, checkIn: "06:30 AM", checkOut: "-", daysMonth: 24, locker: "L-02" },
  { id: 3, name: "Rohit Yadav", phone: "9839100003", exam: "SSC CGL", shift: "Morning", seat: 4, fee: 700, payMode: "Cash", status: "paid", validTill: "2026-12-10", presentToday: false, checkIn: "-", checkOut: "-", daysMonth: 15, locker: "" },
  { id: 4, name: "Neha Verma", phone: "9839100004", exam: "Judiciary", shift: "Afternoon", seat: 1, fee: 800, payMode: "UPI", status: "paid", validTill: "2026-12-22", presentToday: true, checkIn: "12:05 PM", checkOut: "-", daysMonth: 21, locker: "L-04" },
  { id: 5, name: "Saurabh Pandey", phone: "9839100005", exam: "NEET / JEE", shift: "Full Day", seat: 3, fee: 1400, payMode: "Cash", status: "due", validTill: "2026-11-27", presentToday: false, checkIn: "-", checkOut: "-", daysMonth: 26, locker: "L-05" },
  { id: 6, name: "Kajal Singh", phone: "9839100006", exam: "UPPSC / PCS", shift: "Evening", seat: 2, fee: 750, payMode: "UPI", status: "paid", validTill: "2026-12-15", presentToday: false, checkIn: "-", checkOut: "-", daysMonth: 17, locker: "" }
];

const DEFAULT_EXPENSES = [
  { title: "Electricity & AC Bill", amount: 6500 },
  { title: "High-Speed Fiber Wi-Fi", amount: 1499 },
  { title: "RO Water & Newspapers", amount: 1200 }
];

let saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
let students = saved?.students || structuredClone(DEFAULT_STUDENTS);
let expenses = saved?.expenses || structuredClone(DEFAULT_EXPENSES);
let activeShift = "Morning";
let feeFilter = "all";

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ students, expenses }));
}

// Smart Shift-Overlap Detection (Full Day locks Morning, Afternoon & Evening)
function findOccupant(shiftName, seatNum) {
  return students.find((s) => {
    if (s.seat !== seatNum) return false;
    if (s.shift === shiftName) return true;
    if (s.shift === "Full Day" && shiftName !== "Full Day") return true;
    if (shiftName === "Full Day" && s.shift !== "Full Day") return true;
    return false;
  });
}

const TAB_TITLES = {
  overviewTab: "Seat Map & Shift-Wise Vacant Sheet",
  onboardingTab: "Member Onboarding & Digital ID",
  attendanceTab: "QR Attendance System",
  feesTab: "Fee Collection, Receipts & Dues",
  opsTab: "Lockers, Expenses & Profit"
};

function switchTab(tabId) {
  document.querySelectorAll(".side-link").forEach((b) => b.classList.toggle("active", b.dataset.tab === tabId));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === tabId));
  document.getElementById("pageTitle").textContent = TAB_TITLES[tabId] || "Library Manager";
  document.getElementById("sidebar").classList.remove("open");
  renderAll();
}

document.querySelectorAll(".side-link").forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.tab)));
document.getElementById("mobileMenuBtn").addEventListener("click", () => document.getElementById("sidebar").classList.toggle("open"));

document.querySelectorAll(".shift-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".shift-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    activeShift = pill.dataset.shift;
    renderSeats();
    renderKPIs();
  });
});

document.querySelectorAll(".filter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    document.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    feeFilter = pill.dataset.fee;
    renderFees();
  });
});

function getVacantSeatsForShift(shiftName) {
  const vacant = [];
  for (let i = 1; i <= TOTAL_SEATS; i++) {
    if (!findOccupant(shiftName, i)) vacant.push(i);
  }
  return vacant;
}

function renderKPIs() {
  const collected = students.filter((s) => s.status === "paid").reduce((sum, s) => sum + s.fee, 0);
  const exp = expenses.reduce((sum, e) => sum + e.amount, 0);
  const present = students.filter((s) => s.presentToday).length;
  const vacantCount = getVacantSeatsForShift(activeShift).length;
  const dueCount = students.filter((s) => s.status === "due").length;

  document.getElementById("kpiCollection").textContent = `₹${collected.toLocaleString("en-IN")}`;
  document.getElementById("kpiNetProfit").textContent = `₹${(collected - exp).toLocaleString("en-IN")}`;
  document.getElementById("kpiAttendance").textContent = `${present} / ${students.length}`;
  document.getElementById("kpiShiftName").textContent = activeShift;
  document.getElementById("kpiVacant").textContent = `${vacantCount} / ${TOTAL_SEATS}`;
  document.getElementById("kpiDue").textContent = `${dueCount} Students`;
  document.getElementById("dueBadge").textContent = dueCount;
}

function quickBookSeat(shiftName, seatNum) {
  document.getElementById("obShift").value = shiftName;
  populateAvailableSeats();
  document.getElementById("obSeat").value = seatNum;
  updateOnboardingPreview();
  switchTab("onboardingTab");
}

function renderVacantSheet() {
  document.getElementById("vacantSheetBody").innerHTML = SHIFTS.map((sh) => {
    const vacant = getVacantSeatsForShift(sh.name);
    const occupied = TOTAL_SEATS - vacant.length;
    const chips = vacant.map((num) => `<button class="vacant-chip" onclick="quickBookSeat('${sh.name}', ${num})">#${String(num).padStart(2, "0")}</button>`).join("");
    return `
      <tr>
        <td><strong>${sh.label}</strong></td>
        <td>${occupied} / ${TOTAL_SEATS}</td>
        <td><span class="badge paid">${vacant.length}</span></td>
        <td><div class="vacant-chips">${chips || "Full"}</div></td>
      </tr>`;
  }).join("");

  document.getElementById("occBars").innerHTML = SHIFTS.map((sh) => {
    const occupied = TOTAL_SEATS - getVacantSeatsForShift(sh.name).length;
    const pct = Math.round((occupied / TOTAL_SEATS) * 100);
    return `
      <div class="occ-row">
        <div class="occ-head"><span>${sh.name}</span><span>${occupied}/${TOTAL_SEATS} (${pct}%)</span></div>
        <div class="occ-track"><div class="occ-fill" style="width:${pct}%"></div></div>
      </div>`;
  }).join("");
}

document.getElementById("copyVacantBtn").addEventListener("click", () => {
  const libName = document.querySelector("[data-lib-name]").textContent;
  const lines = SHIFTS.map((sh) => {
    const vacant = getVacantSeatsForShift(sh.name);
    return `• ${sh.label}: ${vacant.length} vacant (${vacant.map((n) => "#" + n).join(", ")})`;
  });
  navigator.clipboard.writeText(`${libName} — Today's Vacant Seats:\n${lines.join("\n")}`).then(() => {
    const toast = document.getElementById("copyToast");
    toast.textContent = "Vacant seat sheet copied! Paste directly in WhatsApp.";
    setTimeout(() => (toast.textContent = ""), 3500);
  });
});

function renderSeats() {
  let html = "";
  for (let i = 1; i <= TOTAL_SEATS; i++) {
    const occupant = findOccupant(activeShift, i);
    const stateClass = !occupant ? "vacant" : occupant.status === "due" ? "due" : "occupied";
    html += `
      <button class="seat-box ${stateClass}" onclick="handleSeatClick(${i})">
        <div class="seat-num">
          <span>Seat ${String(i).padStart(2, "0")}</span>
          <span>${!occupant ? "+" : occupant.presentToday ? "&#10003;" : ""}</span>
        </div>
        <div class="seat-name">${occupant ? occupant.name : "Vacant"}</div>
        <div class="seat-meta">${occupant ? `${occupant.shift === "Full Day" ? "Full Day" : occupant.exam} • ${occupant.status.toUpperCase()}` : "Click to Onboard"}</div>
      </button>`;
  }
  document.getElementById("seatsGrid").innerHTML = html;
}

function vacateSeat(id) {
  students = students.filter((s) => s.id !== id);
  persist();
  closeSeatModal();
  renderAll();
}

function handleSeatClick(seatNum) {
  const occupant = findOccupant(activeShift, seatNum);
  if (!occupant) {
    quickBookSeat(activeShift, seatNum);
    return;
  }

  const libName = document.querySelector("[data-lib-name]").textContent;
  const waText = encodeURIComponent(
    `Namaste ${occupant.name}, ${libName} se reminder: aapki Seat #${occupant.seat} (${occupant.shift} shift) ki monthly fee ₹${occupant.fee} due hai. Kripya renew karwa lein.`
  );

  document.getElementById("seatModalBody").innerHTML = `
    <h3>Seat ${String(occupant.seat).padStart(2, "0")} — ${occupant.name}</h3>
    <p class="modal-sub">${occupant.exam} &bull; ${occupant.shift} Shift &bull; ${occupant.phone}</p>
    <p style="font-size:0.88rem;margin-bottom:14px;">
      Fee: <strong>${occupant.status.toUpperCase()} (&#8377;${occupant.fee})</strong> &bull; Valid Till: <strong>${occupant.validTill}</strong><br/>
      Attendance: <strong>${occupant.presentToday ? `In: ${occupant.checkIn} | Out: ${occupant.checkOut}` : "Not Checked In"}</strong> (${occupant.daysMonth || 1} days/mo)
    </p>
    <div style="display:grid;gap:8px;">
      <button class="btn btn-primary" onclick="toggleQrAttendance(${occupant.id}); closeSeatModal();">
        ${occupant.presentToday && occupant.checkOut === "-" ? "Mark Check-Out Now" : "Mark Check-In Now"}
      </button>
      ${occupant.status === "due" ? `<button class="btn btn-green" onclick="collectFee(${occupant.id}); closeSeatModal();">Collect &#8377;${occupant.fee} &amp; Mark Paid</button>` : `<button class="btn btn-outline" onclick="closeSeatModal(); openReceiptModal(${occupant.id});">View Fee Receipt</button>`}
      <button class="btn btn-outline" onclick="closeSeatModal(); openTransferModal(${occupant.id});">Transfer Seat / Change Shift</button>
      <a class="btn btn-outline" target="_blank" href="https://wa.me/91${occupant.phone}?text=${waText}">Send WhatsApp Fee Reminder</a>
      <button class="btn btn-danger btn-sm" onclick="vacateSeat(${occupant.id})">Vacate / Remove Student</button>
    </div>`;
  document.getElementById("seatModal").classList.add("open");
}

function closeSeatModal() { document.getElementById("seatModal").classList.remove("open"); }

function toggleQrAttendance(id) {
  const st = students.find((s) => s.id === id);
  if (!st) return "";
  const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (!st.presentToday) {
    st.presentToday = true;
    st.checkIn = now;
    st.checkOut = "-";
    st.daysMonth = (st.daysMonth || 0) + 1;
    persist();
    renderAll();
    return `${st.name} (Seat #${st.seat}) Checked IN at ${now}`;
  } else if (st.checkOut === "-") {
    st.checkOut = now;
    persist();
    renderAll();
    return `${st.name} (Seat #${st.seat}) Checked OUT at ${now}`;
  } else {
    st.checkIn = now;
    st.checkOut = "-";
    persist();
    renderAll();
    return `${st.name} (Seat #${st.seat}) Re-Checked IN at ${now}`;
  }
}

function collectFee(id) {
  const st = students.find((s) => s.id === id);
  if (st) {
    st.status = "paid";
    st.payMode = "UPI";
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    st.validTill = nextMonth.toISOString().split("T")[0];
    persist();
    renderAll();
  }
}

function openReceiptModal(id) {
  const st = students.find((s) => s.id === id);
  if (!st) return;
  const libName = document.querySelector("[data-lib-name]").textContent;
  document.getElementById("receiptBody").innerHTML = `
    <span class="eyebrow">Official Fee Receipt</span>
    <h3 style="margin-bottom:12px;">${libName}</h3>
    <div class="receipt-box">
      <div class="receipt-row"><span>Receipt No.</span><strong>#SD-${1000 + (st.id % 9000)}</strong></div>
      <div class="receipt-row"><span>Student Name</span><strong>${st.name}</strong></div>
      <div class="receipt-row"><span>Seat &amp; Shift</span><strong>#${String(st.seat).padStart(2, "0")} (${st.shift})</strong></div>
      <div class="receipt-row"><span>Exam Target</span><strong>${st.exam}</strong></div>
      <div class="receipt-row"><span>Valid Till</span><strong>${st.validTill}</strong></div>
      <div class="receipt-row"><span>Payment Mode</span><strong>${st.payMode}</strong></div>
      <hr style="border:none;border-top:1px dashed #cbd5e1;" />
      <div class="receipt-row" style="font-size:1rem;"><strong>Total Paid</strong><strong>&#8377;${st.fee}</strong></div>
    </div>`;
  document.getElementById("receiptModal").classList.add("open");
}

function closeReceiptModal() { document.getElementById("receiptModal").classList.remove("open"); }

// Seat / Shift Transfer
let transferStudentId = null;
const trShift = document.getElementById("trShift");
const trSeat = document.getElementById("trSeat");

function populateTransferSeats(ignoreId) {
  const shift = trShift.value;
  const opts = [];
  for (let i = 1; i <= TOTAL_SEATS; i++) {
    const occ = findOccupant(shift, i);
    if (!occ || occ.id === ignoreId) opts.push(`<option value="${i}">Seat ${String(i).padStart(2, "0")} (Available)</option>`);
  }
  trSeat.innerHTML = opts.length ? opts.join("") : `<option value="">No Vacant Seats</option>`;
}

function openTransferModal(id) {
  const st = students.find((s) => s.id === id);
  if (!st) return;
  transferStudentId = id;
  document.getElementById("transferStudentName").textContent = `${st.name} — Current: Seat #${String(st.seat).padStart(2, "0")} (${st.shift})`;
  trShift.value = st.shift;
  populateTransferSeats(id);
  trSeat.value = st.seat;
  document.getElementById("transferModal").classList.add("open");
}

function closeTransferModal() {
  document.getElementById("transferModal").classList.remove("open");
  transferStudentId = null;
}

trShift.addEventListener("change", () => populateTransferSeats(transferStudentId));

document.getElementById("transferForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const st = students.find((s) => s.id === transferStudentId);
  const newSeat = Number(trSeat.value);
  if (!st || !newSeat) return;
  st.shift = trShift.value;
  st.seat = newSeat;
  persist();
  closeTransferModal();
  populateAvailableSeats();
  renderAll();
});

// Onboarding
const obShift = document.getElementById("obShift");
const obSeat = document.getElementById("obSeat");
const obPlan = document.getElementById("obPlan");
const obLocker = document.getElementById("obLocker");

function populateAvailableSeats() {
  const vacant = getVacantSeatsForShift(obShift.value);
  obSeat.innerHTML = vacant.length
    ? vacant.map((i) => `<option value="${i}">Seat ${String(i).padStart(2, "0")} (Available)</option>`).join("")
    : `<option value="1">All Full</option>`;
}

function populateAvailableLockers() {
  let opts = `<option value="">No Locker</option>`;
  for (let i = 1; i <= 12; i++) {
    const code = `L-${String(i).padStart(2, "0")}`;
    if (!students.some((s) => s.locker === code)) opts += `<option value="${code}">Assign ${code}</option>`;
  }
  obLocker.innerHTML = opts;
}

function calculateOnboardingFee() {
  const base = SHIFT_RATES[obShift.value] || 800;
  const months = Number(obPlan.value);
  const discount = months === 3 ? 0.9 : months === 6 ? 0.85 : 1;
  const locker = obLocker.value ? 150 * months : 0;
  return Math.round(base * months * discount + locker);
}

function updateOnboardingPreview() {
  const name = document.getElementById("obName").value.trim() || "Student Name";
  const exam = document.getElementById("obExam").value;
  const shift = obShift.value;
  const seat = obSeat.value || "1";
  const months = Number(obPlan.value);
  const total = calculateOnboardingFee();

  const valid = new Date();
  valid.setMonth(valid.getMonth() + months);
  const validStr = valid.toISOString().split("T")[0];

  document.getElementById("obTotalDisplay").textContent = `₹${total.toLocaleString("en-IN")}`;
  document.getElementById("cardName").textContent = name;
  document.getElementById("cardExam").textContent = exam;
  document.getElementById("cardShift").textContent = shift;
  document.getElementById("cardSeat").textContent = `#${String(seat).padStart(2, "0")}`;
  document.getElementById("cardValid").textContent = validStr;

  const qrPayload = encodeURIComponent(`STUDYDESK|${name}|SEAT-${seat}|${shift}|VALID-${validStr}`);
  document.getElementById("cardQrImg").src = `https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${qrPayload}`;
}

["obName", "obExam", "obShift", "obSeat", "obPlan", "obLocker"].forEach((id) => {
  document.getElementById(id).addEventListener("input", () => {
    if (id === "obShift") populateAvailableSeats();
    updateOnboardingPreview();
  });
});

document.getElementById("onboardForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("obName").value.trim();
  const phone = document.getElementById("obPhone").value.trim();
  const exam = document.getElementById("obExam").value;
  const shift = obShift.value;
  const seat = Number(obSeat.value);
  const locker = obLocker.value;
  const mode = document.getElementById("obPayMode").value;
  const total = calculateOnboardingFee();
  const validStr = document.getElementById("cardValid").textContent;
  const libName = document.querySelector("[data-lib-name]").textContent;

  students.unshift({
    id: Date.now(),
    name,
    phone,
    exam,
    shift,
    seat,
    fee: total,
    payMode: mode,
    status: mode === "Due" ? "due" : "paid",
    validTill: validStr,
    presentToday: true,
    checkIn: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    checkOut: "-",
    daysMonth: 1,
    locker
  });

  persist();
  const waWelcome = encodeURIComponent(
    `Welcome to ${libName}, ${name}!\nSeat: #${String(seat).padStart(2, "0")} (${shift} Shift)\nExam: ${exam}\nValid Till: ${validStr}\nTotal Paid: ₹${total} (${mode}).`
  );
  document.getElementById("sendWelcomeWa").href = `https://wa.me/91${phone}?text=${waWelcome}`;
  document.getElementById("idSuccessActions").style.display = "block";

  populateAvailableSeats();
  populateAvailableLockers();
  renderAll();
});

// QR Attendance Tab
document.getElementById("attSearch").addEventListener("input", renderAttendance);
document.getElementById("qrScanActionBtn").addEventListener("click", () => {
  const id = Number(document.getElementById("qrStudentSelect").value);
  const msg = toggleQrAttendance(id);
  const fb = document.getElementById("scanFeedback");
  fb.textContent = msg;
  setTimeout(() => (fb.textContent = ""), 4000);
});

function renderAttendance() {
  document.getElementById("qrStudentSelect").innerHTML = students
    .map((s) => `<option value="${s.id}">${s.name} — Seat #${String(s.seat).padStart(2, "0")} (${s.shift})</option>`)
    .join("");

  const q = document.getElementById("attSearch").value.trim().toLowerCase();
  const filtered = students.filter((s) => !q || s.name.toLowerCase().includes(q) || s.exam.toLowerCase().includes(q) || String(s.seat).includes(q));
  document.getElementById("attendanceTableBody").innerHTML = filtered
    .map(
      (s) => `
      <tr>
        <td><strong>#${String(s.seat).padStart(2, "0")}</strong></td>
        <td>${s.name}</td>
        <td>${s.shift}</td>
        <td>${s.checkIn}</td>
        <td>${s.checkOut}</td>
        <td>${s.daysMonth || 1}d</td>
        <td>
          <button class="btn ${s.presentToday && s.checkOut === "-" ? "btn-outline" : "btn-primary"} btn-sm" onclick="toggleQrAttendance(${s.id})">
            ${!s.presentToday ? "Check-In" : s.checkOut === "-" ? "Check-Out" : "Re-Enter"}
          </button>
        </td>
      </tr>`
    )
    .join("");
}

function renderFees() {
  const libName = document.querySelector("[data-lib-name]").textContent;
  const filtered = feeFilter === "all" ? students : students.filter((s) => s.status === feeFilter);
  document.getElementById("feesTableBody").innerHTML = filtered
    .map((s) => {
      const waText = encodeURIComponent(
        `Namaste ${s.name}, ${libName} se reminder: aapki Seat #${s.seat} ki monthly fee ₹${s.fee} due hai. Kripya renew karwa lein.`
      );
      return `
      <tr>
        <td><strong>${s.name}</strong><div style="font-size:0.75rem;color:#64748b;">${s.phone}</div></td>
        <td>Seat #${String(s.seat).padStart(2, "0")} (${s.shift})</td>
        <td>&#8377;${s.fee} (${s.payMode})</td>
        <td>${s.validTill}</td>
        <td><span class="badge ${s.status}">${s.status.toUpperCase()}</span></td>
        <td style="display:flex;gap:6px;flex-wrap:wrap;">
          ${s.status === "due" ? `<button class="btn btn-green btn-sm" onclick="collectFee(${s.id})">Collect</button>` : `<button class="btn btn-outline btn-sm" onclick="openReceiptModal(${s.id})">Receipt</button>`}
          <a class="btn btn-outline btn-sm" target="_blank" href="https://wa.me/91${s.phone}?text=${waText}">WhatsApp</a>
        </td>
      </tr>`;
    })
    .join("");
}

function renderOps() {
  let lHtml = "";
  for (let i = 1; i <= 12; i++) {
    const code = `L-${String(i).padStart(2, "0")}`;
    const owner = students.find((s) => s.locker === code);
    lHtml += `<div class="locker-item ${owner ? "taken" : ""}"><strong>${code}</strong><div>${owner ? owner.name.split(" ")[0] : "Free"}</div></div>`;
  }
  document.getElementById("lockerGrid").innerHTML = lHtml;

  document.getElementById("expList").innerHTML = expenses
    .map((e) => `<li><span>${e.title}</span><strong>&#8377;${e.amount}</strong></li>`)
    .join("");

  const totalFees = students.filter((s) => s.status === "paid").reduce((sum, s) => sum + s.fee, 0);
  const totalExp = expenses.reduce((sum, e) => sum + e.amount, 0);
  document.getElementById("sumFees").textContent = `₹${totalFees.toLocaleString("en-IN")}`;
  document.getElementById("sumExp").textContent = `₹${totalExp.toLocaleString("en-IN")}`;
  document.getElementById("sumNet").textContent = `₹${(totalFees - totalExp).toLocaleString("en-IN")}`;
}

document.getElementById("expenseForm").addEventListener("submit", (e) => {
  e.preventDefault();
  expenses.unshift({ title: document.getElementById("expTitle").value.trim(), amount: Number(document.getElementById("expAmount").value) });
  e.target.reset();
  persist();
  renderAll();
});

// CSV Export & Reset
document.getElementById("exportCsvBtn").addEventListener("click", () => {
  const rows = [["Name", "Phone", "Exam", "Shift", "Seat", "Fee", "Mode", "Status", "Valid Till", "Days Present"]];
  students.forEach((s) => rows.push([s.name, s.phone, s.exam, s.shift, s.seat, s.fee, s.payMode, s.status, s.validTill, s.daysMonth || 1]));
  const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "library-students-report.csv";
  a.click();
});

document.getElementById("resetDataBtn").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  students = structuredClone(DEFAULT_STUDENTS);
  expenses = structuredClone(DEFAULT_EXPENSES);
  populateAvailableSeats();
  populateAvailableLockers();
  renderAll();
});

function renderAll() {
  renderKPIs();
  renderVacantSheet();
  renderSeats();
  renderAttendance();
  renderFees();
  renderOps();
}

populateAvailableSeats();
populateAvailableLockers();
updateOnboardingPreview();
renderAll();
