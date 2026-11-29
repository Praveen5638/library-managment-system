# StudyDesk Pro

A commercial-grade, local-first **Study Library & Reading Room OS** for Indian coaching hubs — shift-wise seat management, QR attendance, GST receipts, lockers, P&L and a student PWA.

Built with React 18 + Vite, no backend required: all data persists in `localStorage`, so the demo works offline and resets with one click.

## Quick start

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production bundle in dist/
npm run preview   # preview the production build
```

## What is inside

| Area | Highlights |
| --- | --- |
| **Dashboard** | Live collection, students inside, vacant seats for the running shift, fee follow-ups, zone rings, revenue trend, desk checklist |
| **Seat map** | Floor-plan layouts for Silent Zone, AC Hall and Discussion Zone (48 desks) · shift switch · conflict-aware booking · transfer modal · vacate · shift-wise vacant sheet with copy-for-WhatsApp |
| **Conflict engine** | Minute-range overlap. Full Day (06–22) locks Morning, Afternoon and Evening; Night (22–06) overlaps Evening's tail and Morning's start but not Full Day |
| **Onboarding** | 3-step wizard: KYC (father's name, WhatsApp, exam, ID last 4, parent number, photo) → zone/shift/seat/locker + 1/3/6/12-month plans with auto discount → UPI/Cash/Pending → printable QR member pass + numbered receipt + WhatsApp pass |
| **QR attendance** | Entrance kiosk QR, student QR pass, camera scanner (`jsqr`), USB keyboard-wedge input, RFID/bio tag simulation, manual fallback, study hours, monthly %, streaks |
| **Fees** | Filters (All / Paid / Expiring / Overdue / Pending), 1-click collect with plan + locker renewal, printable `#SD-XXXX` GST receipt, Hinglish/English WhatsApp reminders with UPI link, payment history |
| **Operations** | Lockers L-01…L-24, expense ledger (Electricity/AC, Wi-Fi, RO, Staff…), live P&L, month-by-month revenue vs expense, CSV exports |
| **Waitlist** | ₹200 token reservations, pipeline statuses, convert to admission with prefilled wizard, live vacancy side panel |
| **Super Admin** | 2–5 branches, add/edit branch (UPI, GSTIN, GST toggle), network-wide collection/dues/P&L scoreboard |
| **Settings** | Branch profile, reminder lead time, parent absent alerts, RFID/biometric webhook contract + API key + test event, JSON backup/import, reset |
| **Student PWA** | OTP login (simulated), streak, monthly calendar, study-hour leaderboard with rank, fee validity + UPI pay link, maintenance tickets, digital pass, install prompt |
| **Craft** | Indigo/slate/white identity, emerald = vacant & paid, coral = due, light/dark toggle, staggered KPI animation, pulsing live dots, animated bars/rings, seat hover elevation, drawer/modal slide-ins, confetti on admission & payment, print styles |

## Demo data

Three seeded branches — Prayagraj Scholars, Mukherjee Nagar Study Hub, Kota Aspire Library — with 64 members, 25 days of attendance, payments across six months, expenses, waitlist entries and tickets. Everything is deterministic and resets from **Settings → Danger zone** or the sidebar.

**Student portal demo login:** open `/portal`, tap one of the demo numbers (e.g. `9839100100` series), then use the OTP shown in the toast (demo mode only).

**Roles:** the topbar role switcher flips Manager → Super Admin → Student Portal.

## Data & privacy

- Persistence key: `studydesk_pro_v3` (localStorage), schema version 3.
- Export JSON backup from Settings; import replaces the workspace.
- Camera frames never leave the device — QR decoding runs in the browser.
- WhatsApp / UPI actions are deep links (`wa.me`, UPI intent); no credentials are stored.

## Project structure

```
src/
  lib/          constants, seeded demo data, reducer store, utils (conflicts, fees, QR, CSV)
  components/   UI kit, layout shell, floor map, ID card, receipt, camera scanner, QR, illustrations
  pages/        Dashboard, SeatMap, Onboarding, Attendance, Fees, Operations, Waitlist, Admin, Settings, Portal
  styles.css    design tokens, shell, every page, dark mode, animations, print
public/         icon.svg, manifest.webmanifest, sw.js (offline shell)
```

## Deploy

`vite.config.js` uses `base: './'`, so `dist/` works on GitHub Pages, Netlify or any static host. A GitHub Actions workflow (`.github/workflows/deploy.yml`) builds and publishes `dist/` to Pages on every push to `main`.

---

Built for the reality of Prayagraj, Mukherjee Nagar and Kota reading rooms — fees collected at the desk, WhatsApp as the CRM, and one QR pass that opens the door.