# StudyDesk Pro — Redesign Baseline Audit (PASS 1)

## 1. Runtime & Build Environment
- **Framework:** React 18.3.1 + React Router DOM 6.28.0 + Vite 6.0.7
- **Start Command:** `npm run dev -- --port 5173`
- **Build Command:** `npm run build` (outputs to `dist/`)
- **State & Persistence:** Client-side React Context (`src/lib/store.jsx`) with `localStorage` persistence and seeded multi-branch demo data (`src/lib/seed.js`).

## 2. Route Inventory
| Route | Component | Audience | Core Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `Dashboard` | Manager / Owner | Monthly collection, occupancy, attendance feed, dues summary |
| `/seats` | `SeatMap` | Reception / Manager | Shift-wise zone seat matrix, vacant sheet, seat drawer, transfer, vacate |
| `/onboarding` | `Onboarding` | Reception / Manager | 3-step student admission wizard + live QR ID Card preview |
| `/attendance` | `Attendance` | Reception / Desk | Camera QR scanner, RFID/Member ID check-in/out, session history |
| `/fees` | `Fees` | Manager / Accounts | Fee collection, GST receipts, WhatsApp reminders, payment history |
| `/operations` | `Operations` | Manager | Locker grid (`L-01`–`L-24`), expense ledger, net profit |
| `/waitlist` | `Waitlist` | Reception | Waitlist queue & token-to-admission conversion |
| `/admin` | `Admin` | Owner | Multi-branch comparison & branch creation |
| `/settings` | `Settings` | Owner | Branch rates, UPI ID, API integration settings |
| `/portal` | `Portal` | Student (Public/Member) | Self-service attendance streak, pass validity, study hours, tickets |

## 3. Baseline UX & Visual Gaps Identified
1. **Color & Surface Hierarchy:** While `:root` tokens were updated in `src/styles.css`, several components (`SeatMap`, `Onboarding`, `Dashboard`, `FloorMap`) still rely on generic card styling without clear visual separation between primary operational surfaces (`--surface-1`) and secondary/muted containers (`--surface-2`).
2. **Seat Card & Conflict Clarity:** In `FloorMap.jsx`, `.seat` tiles show seat number, first name, and shift, but lack an explicit hover/focus action cue (`View / Allocate`), clear conflict reason indicator when Full-Day locks a seat, and crisp `seatBookRipple` / `seatConflictNudge` feedback.
3. **Onboarding Sticky 3D Pass & Stepper:** `Onboarding.jsx` has a 3-step wizard and `IDCard`, but the preview card does not yet use the `.id-card-tilt` 3D hover class or show a clear "Preview Pass (QR activates on confirm)" state before submission.
4. **QR Attendance Feedback:** `Attendance.jsx` sets a `feedback` state on scan, but the feedback banner needs distinct semantic styling (emerald pulse ring for Check-In, info/indigo for Check-Out, coral border + retry for invalid/cross-branch scans).
5. **Print & Vacant Sheet Polish:** `SeatMap.jsx` vacant sheet and `Fees.jsx` receipt need crisp `@media print` rules so sidebar/topbar/buttons are hidden cleanly when printing.

## 4. Business Logic & Data Integrity Risks to Preserve
- Multi-branch scoping (`branch.id` filtering across members, payments, expenses, attendance).
- `seatConflict` and `occupantForShift` Full-Day vs Morning/Afternoon/Evening/Night overlap rules.
- Fee state computation (`paid`, `expiring`, `overdue`, `pending`), `gstBreakup`, and WhatsApp `waLink` generation.
- Existing `localStorage` store actions (`CHECK_ATTENDANCE`, `ONBOARD_MEMBER`, `COLLECT_FEE`, `TRANSFER_SEAT`, etc.).
