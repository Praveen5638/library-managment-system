# StudyDesk Pro — Deep Redesign & Implementation Plan (PASS 2)

## 1. Design Principles
- **Reception Speed First:** Operators at Prayagraj/Kota/Delhi study libraries work with queues; high-frequency actions (check-in, fee collection, vacant seat lookup) must be visible above the fold with zero guesswork.
- **Semantic Clarity:** Color is always paired with text/icon (`Available`, `Occupied`, `Fee Due`, `Conflict`).
- **Tabular Precision:** All `₹` amounts, seat numbers, timestamps, and durations use `tabular-nums lining-nums`.
- **Purposeful Motion:** Animations (`seatBookRipple`, `seatConflictNudge`, `id-card-tilt`, modal/drawer transitions) clarify state changes and respect `prefers-reduced-motion`.

## 2. Page-by-Page Redesign Decisions
1. **App Shell (`src/components/layout.jsx`, `src/styles.css`):**
   - Refine sidebar active indicator (3px indigo left accent + soft indigo tint), topbar hairline, and responsive off-canvas mobile drawer.
2. **Shared UI (`src/components/ui.jsx`):**
   - Ensure `Stat` KPI cards use `tabular-nums`, crisp period/helper hierarchy, and clickable drill-down where appropriate.
   - Ensure `Modal` and `Drawer` use smooth enter/exit transitions (`220ms cubic-bezier(0.2, 0.7, 0.2, 1)`).
3. **Seat Map & Floor Plan (`src/components/FloorMap.jsx`, `src/pages/SeatMap.jsx`):**
   - Enhance `.seat` anatomy with explicit hover/focus action label (`View` / `Allocate`), accessible `aria-label`, Full-Day conflict badge/explanation, and `seat-just-booked` ripple feedback.
   - Add clean `@media print` rules for the Vacant Seat Sheet.
4. **Member Onboarding (`src/pages/Onboarding.jsx`):**
   - Apply `.id-card-tilt` to the sticky Digital Member Pass preview, add clear "Preview Mode" badge before confirmation, and ensure 3-step stepper clarity.
5. **QR Attendance (`src/pages/Attendance.jsx`):**
   - Upgrade scan feedback banner with animated pulse ring on Check-In/Out and clear error/retry state on invalid or cross-branch QR codes.
6. **Fees, Operations & Student Portal (`src/pages/Fees.jsx`, `Operations.jsx`, `Portal.jsx`):**
   - Ensure consistent table alignment, tabular numbers on all ₹ columns, clean empty states (`ZeroDuesArt`, `EmptyDeskArt`), and mobile responsiveness at `390px`.

## 3. Acceptance Criteria
- Zero horizontal overflow at `1440×900` and `390×844`.
- All existing workflows (Onboard, Transfer, Vacate, QR Check-In/Out, Collect Fee, Print Receipt, Export CSV, Dark/Light Theme toggle) continue working without errors.
- `npm run build` succeeds cleanly.
