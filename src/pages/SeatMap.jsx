import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  MessageCircle,
  Printer,
  Rows3,
  Settings2,
  Trash2,
  UserPlus,
  Wrench
} from 'lucide-react';
import { useApp } from '../lib/store';
import { SHIFTS, SHIFT_MAP } from '../lib/constants';
import {
  attendanceStats,
  branchSeats,
  branchZones,
  daysUntil,
  feeState,
  fmtDate,
  fmtTime,
  formatINR,
  occupantForShift,
  pad2,
  seatConflict,
  shiftOccupancy,
  shiftsOverlap,
  todayKey,
  waLink,
  zoneDef
} from '../lib/utils';
import {
  Avatar,
  Badge,
  Button,
  CopyButton,
  EmptyState,
  Field,
  Input,
  Modal,
  SearchInput,
  Select,
  useToast
} from '../components/ui';
import { FloorMap } from '../components/FloorMap';
import { CapacityDrawer } from '../components/CapacityDrawer';
import { ChairIcon } from '../components/illustrations';

const STATUS_FILTERS = [
  { value: 'all', label: 'All statuses' },
  { value: 'vacant', label: 'Available' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'due', label: 'Fee due' },
  { value: 'maintenance', label: 'Maintenance' }
];

export default function SeatMap() {
  const { state, branch, branchMembers, dispatch } = useApp();
  const navigate = useNavigate();
  const toast = useToast();
  const searchRef = useRef(null);

  const [shift, setShift] = useState('Morning');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [layoutMode, setLayoutMode] = useState('grid');
  const [selectedSeatId, setSelectedSeatId] = useState(null);
  const [capacityOpen, setCapacityOpen] = useState(false);

  const [transfer, setTransfer] = useState(null);
  const [transferShift, setTransferShift] = useState('Morning');
  const [transferSeat, setTransferSeat] = useState(null);
  const [vacate, setVacate] = useState(null);

  const zones = useMemo(() => branchZones(branch), [branch]);
  const seats = useMemo(() => branchSeats(branch), [branch]);
  const occ = useMemo(() => shiftOccupancy(branchMembers, shift, branch), [branchMembers, shift, branch]);
  const dueCount = useMemo(
    () => seats.filter((s) => {
      if (s.maintenance) return false;
      const m = occupantForShift(branchMembers, s.id, shift);
      return m && feeState(m) !== 'paid';
    }).length,
    [seats, branchMembers, shift]
  );

  const zoneFilterOptions = useMemo(
    () => [{ value: 'all', label: 'All zones' }, ...zones.map((z) => ({ value: z.id, label: z.name }))],
    [zones]
  );

  // Keyboard shortcuts: / focuses search, A opens Manage Capacity, Esc clears selection
  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.querySelector('input')?.focus();
      } else if (e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setCapacityOpen(true);
      } else if (e.key === 'Escape') {
        setSelectedSeatId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const selectedSeat = useMemo(
    () => seats.find((s) => s.id === selectedSeatId) || seats[0] || null,
    [seats, selectedSeatId]
  );
  const selectedMember = selectedSeat && !selectedSeat.maintenance
    ? occupantForShift(branchMembers, selectedSeat.id, shift)
    : null;
  const selectedZone = selectedSeat ? zoneDef(selectedSeat.zoneId, branch) : null;
  const memberStats = selectedMember ? attendanceStats(selectedMember, state.attendance) : null;
  const memberFee = selectedMember ? feeState(selectedMember) : null;

  const shiftBreakdown = useMemo(() => {
    if (!selectedSeat) return [];
    return ['Morning', 'Afternoon', 'Evening', 'Night'].map((sId) => {
      const occMem = occupantForShift(branchMembers, selectedSeat.id, sId);
      const conflictsFullDay = Boolean(occMem && shiftsOverlap('Full Day', sId));
      return { shift: sId, member: occMem, conflictsFullDay };
    });
  }, [selectedSeat, branchMembers]);

  const fullDayConflictShift = shiftBreakdown.find((b) => b.member)?.shift || null;

  const startTransfer = (member) => {
    setTransfer(member);
    setTransferShift(member.shift);
    setTransferSeat(member.seat);
  };

  const transferOptions = useMemo(() => {
    if (!transfer) return [];
    return seats.filter(
      (s) =>
        !s.maintenance &&
        !seatConflict(branchMembers, {
          seat: s.id,
          shift: transferShift,
          startKey: transfer.startedAt,
          endKey: transfer.validTill,
          ignoreId: transfer.id
        })
    );
  }, [transfer, transferShift, branchMembers, seats]);

  const confirmTransfer = () => {
    if (!transfer || !transferSeat) return;
    const seatObj = seats.find((s) => s.id === Number(transferSeat));
    dispatch({
      type: 'TRANSFER_MEMBER',
      id: transfer.id,
      seat: Number(transferSeat),
      zoneId: seatObj?.zoneId || transfer.zoneId,
      shift: transferShift
    });
    toast(`${transfer.name} moved to ${seatObj?.code || `Seat #${pad2(transferSeat)}`} (${transferShift})`);
    setTransfer(null);
  };

  const copyVacantText = useMemo(() => {
    const vacant = seats.filter((s) => !s.maintenance && !occupantForShift(branchMembers, s.id, shift));
    const list = vacant.map((s) => s.code || `#${pad2(s.id)}`).join(', ');
    return `${branch.name} — ${shift} Vacant Seats (${fmtDate(todayKey())}): ${vacant.length}/${seats.length}\n${list || 'Housefull'}`;
  }, [seats, branchMembers, shift, branch.name]);

  return (
    <div className="sm-page">
      {/* Page Title Row */}
      <header className="sm-header">
        <div>
          <span className="sm-breadcrumb">Library / Seat Matrix</span>
          <h1 className="display-heading">Seat Matrix</h1>
          <p className="sm-subtitle">Manage capacity, shifts and seat availability across {branch.name}.</p>
        </div>
        <div className="sm-header-actions">
          <CopyButton text={copyVacantText} label="Copy Vacant" />
          <Button variant="outline" size="sm" icon={<Printer size={14} />} onClick={() => window.print()}>
            Print Vacant Sheet
          </Button>
          <Button size="sm" icon={<Settings2 size={15} />} onClick={() => setCapacityOpen(true)}>
            Manage Capacity
          </Button>
        </div>
      </header>

      {/* Compact Capacity Overview Strip */}
      <section className="sm-cap-strip" aria-label="Capacity summary">
        <div className="sm-cap-item">
          <span>Total Active Seats</span>
          <strong className="mono">{occ.total}</strong>
        </div>
        <div className="sm-cap-item is-green">
          <span>Available ({shift})</span>
          <strong className="mono">{occ.vacant}</strong>
        </div>
        <div className="sm-cap-item is-indigo">
          <span>Occupied</span>
          <strong className="mono">{occ.occupied}</strong>
        </div>
        <div className="sm-cap-item is-amber">
          <span>Fee Due</span>
          <strong className="mono">{dueCount}</strong>
        </div>
        <div className="sm-cap-item is-slate">
          <span>Maintenance</span>
          <strong className="mono">{occ.maintenance}</strong>
        </div>
      </section>

      {/* Shift Control & Filter Toolbar */}
      <section className="sm-toolbar">
        <div className="sm-shift-seg" role="tablist" aria-label="Shift selector">
          {SHIFTS.map((s) => {
            const sOcc = shiftOccupancy(branchMembers, s.id, branch);
            return (
              <button
                key={s.id}
                role="tab"
                aria-selected={shift === s.id}
                className={`sm-shift-btn ${shift === s.id ? 'active' : ''}`}
                onClick={() => setShift(s.id)}
              >
                <span>{s.label}</span>
                <small className="mono">{sOcc.vacant} free</small>
              </button>
            );
          })}
        </div>

        <div className="sm-filters" ref={searchRef}>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search seat or member… (/)"
          />
          <Select value={zoneFilter} onChange={setZoneFilter} options={zoneFilterOptions} aria-label="Filter by zone" />
          <Select value={statusFilter} onChange={setStatusFilter} options={STATUS_FILTERS} aria-label="Filter by status" />
          <div className="sm-view-toggle" role="group" aria-label="Layout mode">
            <button
              type="button"
              className={layoutMode === 'grid' ? 'active' : ''}
              onClick={() => setLayoutMode('grid')}
              title="Responsive Grid View"
            >
              <LayoutGrid size={14} /> Grid
            </button>
            <button
              type="button"
              className={layoutMode === 'floor' ? 'active' : ''}
              onClick={() => setLayoutMode('floor')}
              title="Floor Plan Rows"
            >
              <Rows3 size={14} /> Floor
            </button>
          </div>
          {(search || zoneFilter !== 'all' || statusFilter !== 'all') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearch('');
                setZoneFilter('all');
                setStatusFilter('all');
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </section>

      {/* Compact Legend */}
      <div className="sm-legend" aria-label="Seat status legend">
        <span><i className="leg-dot is-vacant" /> Available</span>
        <span><i className="leg-dot is-occupied" /> Occupied</span>
        <span><i className="leg-dot is-due" /> Fee Due</span>
        <span><i className="leg-dot is-maint" /> Maintenance</span>
        <span><i className="leg-dot is-locked" /> Full-Day Lock</span>
      </div>

      {/* Main Two-Column Workspace */}
      <div className="seat-workspace">
        <div className="seat-workspace__matrix">
          {seats.length === 0 ? (
            <EmptyState
              art={<ChairIcon size={48} />}
              title="Set up your library seats"
              desc="Add your total capacity and organise seats into zones. Your seat matrix will be created automatically."
              action={<Button onClick={() => setCapacityOpen(true)}>Configure Seats</Button>}
            />
          ) : (
            <FloorMap
              branch={branch}
              members={branchMembers}
              shift={shift}
              selectedSeatId={selectedSeat?.id}
              onSeatClick={(seat) => setSelectedSeatId(seat.id)}
              zoneFilter={zoneFilter}
              statusFilter={statusFilter}
              search={search}
              layoutMode={layoutMode}
            />
          )}
        </div>

        {/* Sticky Seat Inspector */}
        <aside className="seat-workspace__inspector" aria-label="Selected seat inspector">
          {selectedSeat ? (
            <div className="sm-inspector-card">
              <div className="sm-insp-head">
                <div>
                  <span className="sm-insp-zone">{selectedZone?.name}</span>
                  <h2 className="mono sm-insp-num">{selectedSeat.code || `Seat ${pad2(selectedSeat.id)}`}</h2>
                </div>
                <Badge
                  tone={
                    selectedSeat.maintenance
                      ? 'slate'
                      : !selectedMember
                      ? 'green'
                      : memberFee === 'paid'
                      ? 'indigo'
                      : 'amber'
                  }
                  dot
                >
                  {selectedSeat.maintenance ? 'Maintenance' : !selectedMember ? 'Available' : memberFee === 'paid' ? 'Occupied' : 'Fee due'}
                </Badge>
              </div>

              {/* 4-Shift Availability Timeline for Full-Day Clarity */}
              <div className="sm-shift-timeline">
                <span className="sm-insp-label">4-Shift Availability</span>
                <div className="sm-timeline-grid">
                  {shiftBreakdown.map((b) => (
                    <div
                      key={b.shift}
                      className={`sm-tl-cell ${selectedSeat.maintenance ? 'is-maint' : b.member ? 'is-busy' : 'is-free'}`}
                    >
                      <span>{b.shift.slice(0, 3)}</span>
                      <strong>{selectedSeat.maintenance ? 'Maint' : b.member ? 'Busy' : 'Free'}</strong>
                    </div>
                  ))}
                </div>
                {shift === 'Full Day' && fullDayConflictShift && !selectedSeat.maintenance && (
                  <p className="sm-conflict-msg">
                    <Lock size={12} /> Unavailable for Full Day — booked in {fullDayConflictShift}.
                  </p>
                )}
              </div>

              {selectedSeat.maintenance ? (
                <div className="sm-insp-body">
                  <p className="muted-sm">This seat is currently blocked for maintenance and cannot be allocated.</p>
                  <Button
                    className="home-full-btn"
                    icon={<CheckCircle2 size={15} />}
                    onClick={() => {
                      dispatch({ type: 'TOGGLE_SEAT_MAINTENANCE', branchId: branch.id, seatId: selectedSeat.id, maintenance: false });
                      toast(`${selectedSeat.code || `Seat ${pad2(selectedSeat.id)}`} marked Available`);
                    }}
                  >
                    Mark Available
                  </Button>
                </div>
              ) : selectedMember ? (
                <div className="sm-insp-body">
                  <div className="sm-insp-member">
                    <Avatar name={selectedMember.name} photo={selectedMember.photo} size={40} />
                    <div>
                      <strong>{selectedMember.name}</strong>
                      <span>{selectedMember.exam} · {selectedMember.shift}</span>
                    </div>
                  </div>

                  <div className="sm-insp-facts">
                    <div><span>Valid till</span><strong className="mono">{fmtDate(selectedMember.validTill)}</strong></div>
                    <div><span>Monthly fee</span><strong className="mono">{formatINR(selectedMember.monthlyFee)}</strong></div>
                    <div>
                      <span>Today</span>
                      <strong className="mono">
                        {memberStats?.open ? `In since ${fmtTime(memberStats.open.inAt)}` : 'Not inside'}
                      </strong>
                    </div>
                  </div>

                  <div className="sm-insp-actions">
                    <Button
                      variant="outline"
                      size="sm"
                      icon={memberStats?.open ? <LogOut size={14} /> : <LogIn size={14} />}
                      onClick={() => {
                        dispatch({ type: 'CHECK_ATTENDANCE', payload: { memberId: selectedMember.id, branchId: branch.id } });
                        toast(`${selectedMember.name} ${memberStats?.open ? 'checked out' : 'checked in'}`);
                      }}
                    >
                      {memberStats?.open ? 'Check Out' : 'Check In'}
                    </Button>
                    <Button variant="outline" size="sm" icon={<ArrowLeftRight size={14} />} onClick={() => startTransfer(selectedMember)}>
                      Transfer
                    </Button>
                    <a
                      className="btn btn-outline btn-sm"
                      href={waLink(selectedMember.phone, `Hello ${selectedMember.name}, update from ${branch.name} regarding Seat ${selectedSeat.code || pad2(selectedSeat.id)}.`)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </a>
                    <Button variant="danger" size="sm" icon={<Trash2 size={14} />} onClick={() => setVacate(selectedMember)}>
                      Release
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="sm-insp-body">
                  <p className="muted-sm">
                    Open for <strong>{shift}</strong> ({SHIFT_MAP[shift]?.time}). Allocate a new student directly to this desk.
                  </p>
                  <div className="sm-insp-stack">
                    <Button
                      className="home-full-btn"
                      icon={<UserPlus size={15} />}
                      onClick={() => navigate(`/onboarding?seat=${selectedSeat.id}&shift=${encodeURIComponent(shift)}`)}
                    >
                      Allocate Seat
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Wrench size={14} />}
                      onClick={() => {
                        dispatch({ type: 'TOGGLE_SEAT_MAINTENANCE', branchId: branch.id, seatId: selectedSeat.id, maintenance: true });
                        toast(`${selectedSeat.code || `Seat ${pad2(selectedSeat.id)}`} marked Maintenance`);
                      }}
                    >
                      Mark Maintenance
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </aside>
      </div>

      {/* Manage Capacity Drawer */}
      <CapacityDrawer
        open={capacityOpen}
        onClose={() => setCapacityOpen(false)}
        branch={branch}
        branchMembers={branchMembers}
        onSave={({ zones: nextZones, seats: nextSeats }) =>
          dispatch({ type: 'SAVE_BRANCH_CAPACITY', branchId: branch.id, zones: nextZones, seats: nextSeats })
        }
      />

      {/* Transfer Modal */}
      <Modal
        open={Boolean(transfer)}
        onClose={() => setTransfer(null)}
        title={`Transfer ${transfer?.name || ''}`}
        subtitle="Only conflict-free seats are listed for the selected shift."
        footer={
          <>
            <Button variant="ghost" onClick={() => setTransfer(null)}>Cancel</Button>
            <Button onClick={confirmTransfer} disabled={!transferSeat}>Confirm Transfer</Button>
          </>
        }
      >
        <div className="modal-form">
          <Field label="Target Shift">
            <Select
              value={transferShift}
              onChange={(v) => {
                setTransferShift(v);
                setTransferSeat(null);
              }}
              options={SHIFTS.map((s) => ({ value: s.id, label: `${s.label} (${s.time})` }))}
            />
          </Field>
          <Field label="Target Seat">
            <Select
              value={transferSeat || ''}
              onChange={(v) => setTransferSeat(Number(v))}
              options={[
                { value: '', label: 'Select available seat…' },
                ...transferOptions.map((s) => ({
                  value: s.id,
                  label: `${s.code || `Seat ${pad2(s.id)}`} · ${zoneDef(s.zoneId, branch).name}`
                }))
              ]}
            />
          </Field>
        </div>
      </Modal>

      {/* Release / Vacate Confirm */}
      <Modal
        open={Boolean(vacate)}
        onClose={() => setVacate(null)}
        title="Release Seat?"
        subtitle={`This will remove ${vacate?.name} from Seat ${pad2(vacate?.seat)} and mark the seat available.`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setVacate(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                dispatch({ type: 'DELETE_MEMBER', id: vacate.id });
                toast(`${vacate.name} released`);
                setVacate(null);
              }}
            >
              Release Seat
            </Button>
          </>
        }
      >
        <p className="muted-sm">Payment history and attendance records remain preserved in the branch ledger.</p>
      </Modal>
    </div>
  );
}
