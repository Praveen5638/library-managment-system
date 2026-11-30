# Seat Matrix — Implementation Checklist

1. **Global Google Fonts (SaaS-wide):**
   - [x] Load `Inter`, `Manrope`, and `JetBrains Mono` in `index.html` (`preconnect` + `display=swap`).
   - [ ] Define `--font-ui`, `--font-display`, and `--font-mono` in `src/styles.css` and apply to body, headings (`h1, h2, h3, .display-heading`), and numeric/seat identifiers (`tabular-nums lining-nums`).
2. **Manager-Configurable Seat Inventory & Zones:**
   - [ ] Extend `src/lib/utils.js` (`branchZones`, `branchSeats`, `shiftOccupancy`, `zoneOccupancy`, `vacantByShift`) to read dynamic per-branch `zones` & `seats` with safe fallback to default 48-seat layout.
   - [ ] Add `SAVE_BRANCH_CAPACITY` and `TOGGLE_SEAT_MAINTENANCE` actions to `src/lib/store.jsx` (persisted in `localStorage`, preserving existing seat IDs and protecting allocated seats from deletion).
3. **Seat Matrix Page Redesign (`src/pages/SeatMap.jsx` & `src/components/FloorMap.jsx`):**
   - [ ] Title row (`Library / Seat Matrix`, `Print Vacant Sheet`, `Manage Capacity`).
   - [ ] Compact 5-metric Capacity Overview Strip (Total Active, Available, Occupied, Due/Reserved, Maintenance).
   - [ ] Accessible Shift Control (`Morning`, `Afternoon`, `Evening`, `Night`, `Full Day`) + Search (`/`), Zone filter, Status filter, Clear filters, and `Grid View` / `Floor Plan` toggle.
   - [ ] Two-column `.seat-workspace` (`minmax(0, 1fr)` matrix + `320px` sticky Seat Inspector on desktop; bottom sheet on mobile).
   - [ ] Full-Day 4-shift conflict breakdown (`Morning | Afternoon | Evening | Night`) in Seat Inspector.
   - [ ] **Manage Capacity Drawer** (Total seats input/stepper/`+5`/`+10`/`+20`, dynamic zone distribution with live sum validation, prefix & seat ID preview before save, safe increase/reduce/add-zone flows).
   - [ ] Print-friendly Vacant Seat Sheet (`@media print`).
4. **Browser QA (`1440×900`, `1280×800`, `768×1024`, `390×844`):**
   - [ ] Verify Google Fonts loaded, capacity 50/zone split persists across refresh, Full-Day conflict & Maintenance work, zero console errors, zero overflow.
