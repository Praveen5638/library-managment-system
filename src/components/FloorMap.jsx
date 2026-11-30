import { Fragment, useState } from 'react';
import { ChevronDown, Lock, Wrench } from 'lucide-react';
import { branchSeats, branchZones, feeState, occupantForShift, pad2 } from '../lib/utils';
import { ChatIcon, LampIcon, LockerIcon, SnowIcon } from './illustrations';

const ZONE_ICON = { silent: LampIcon, ac: SnowIcon, discussion: ChatIcon };

export function FloorMap({
  branch,
  members,
  shift,
  selectedSeatId,
  onSeatClick,
  zoneFilter = 'all',
  statusFilter = 'all',
  search = '',
  layoutMode = 'grid'
}) {
  const allZones = branchZones(branch);
  const allSeats = branchSeats(branch);
  const zones = zoneFilter === 'all' ? allZones : allZones.filter((z) => z.id === zoneFilter);
  const [collapsed, setCollapsed] = useState({});
  const q = search.trim().toLowerCase();

  const matchesFilters = (seat, member, state) => {
    if (statusFilter !== 'all' && state !== statusFilter) return false;
    if (!q) return true;
    const codeMatch = (seat.code || `Seat ${pad2(seat.id)}`).toLowerCase().includes(q) || String(seat.id).includes(q);
    const memberMatch = member && (member.name.toLowerCase().includes(q) || member.exam.toLowerCase().includes(q));
    return codeMatch || memberMatch;
  };

  return (
    <div className="floor-map">
      {zones.map((zone) => {
        const zSeats = allSeats.filter((s) => s.zoneId === zone.id);
        const maintenanceCount = zSeats.filter((s) => s.maintenance).length;
        const occupied = zSeats.filter((s) => !s.maintenance && occupantForShift(members, s.id, shift)).length;
        const vacant = Math.max(0, zSeats.length - occupied - maintenanceCount);
        const pct = zSeats.length ? Math.round((occupied / zSeats.length) * 100) : 0;
        const ZoneIcon = ZONE_ICON[zone.id] || LampIcon;
        const isCollapsed = !!collapsed[zone.id];

        const filteredSeats = zSeats.filter((seat) => {
          const member = occupantForShift(members, seat.id, shift);
          const state = seat.maintenance ? 'maintenance' : !member ? 'vacant' : feeState(member) === 'paid' ? 'occupied' : 'due';
          return matchesFilters(seat, member, state);
        });

        if ((q || statusFilter !== 'all') && filteredSeats.length === 0) return null;

        const renderSeatBtn = (seat) => {
          const member = occupantForShift(members, seat.id, shift);
          const state = seat.maintenance ? 'maintenance' : !member ? 'vacant' : feeState(member) === 'paid' ? 'occupied' : 'due';
          const fullDayLock = Boolean(!seat.maintenance && member && member.shift === 'Full Day' && shift !== 'Full Day');
          const isSelected = selectedSeatId === seat.id;
          const displayCode = seat.code || pad2(seat.id);
          const ariaText = seat.maintenance
            ? `Seat ${displayCode}, Maintenance, ${zone.name}`
            : member
            ? `Seat ${displayCode}, ${state === 'due' ? 'Fee due' : 'Occupied'}, ${member.name}, ${member.shift}`
            : `Seat ${displayCode}, Available, ${zone.name}`;

          return (
            <button
              key={seat.id}
              type="button"
              className={`seat is-${state}${fullDayLock ? ' is-fullday-lock' : ''}${isSelected ? ' is-selected' : ''}`}
              onClick={() => onSeatClick?.(seat, member)}
              aria-pressed={isSelected}
              aria-label={ariaText}
              title={ariaText}
            >
              <span className="seat-top">
                <span className="seat-num mono">{displayCode}</span>
                <span className="seat-badges">
                  {seat.maintenance && <Wrench size={10} className="seat-maint-icon" />}
                  {fullDayLock && <Lock size={10} className="seat-fullday-icon" />}
                  {member?.locker ? <LockerIcon size={11} className="seat-lock" /> : null}
                </span>
              </span>
              <span className="seat-owner">
                {seat.maintenance ? 'Maint.' : member ? member.name.split(' ')[0] : 'Available'}
              </span>
              <span className="seat-meta">
                {seat.maintenance ? 'Blocked' : member ? member.shift : zone.name.split(' ')[0]}
              </span>
              <span className="seat-hover-cue" aria-hidden="true">
                {seat.maintenance ? 'Edit' : member ? 'View' : 'Select'}
              </span>
              <i className="seat-state" />
            </button>
          );
        };

        return (
          <section key={zone.id} className={`zone zone-${zone.tone || 'indigo'}`}>
            <header className="zone-head">
              <div className="zone-title">
                <span className="zone-icon"><ZoneIcon size={18} /></span>
                <div>
                  <h4>{zone.name}</h4>
                  <p>{zone.floor} · {zone.desc}</p>
                </div>
              </div>
              <div className="zone-stats">
                <div className="zone-stat">
                  <strong className="mono">{pad2(vacant)}</strong>
                  <span>vacant</span>
                </div>
                <div className="zone-stat">
                  <strong className="mono">{pad2(occupied)}/{pad2(zSeats.length)}</strong>
                  <span>occupied</span>
                </div>
                <div className="zone-bar" title={`${pct}% filled`}>
                  <i style={{ width: `${pct}%` }} />
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => setCollapsed((c) => ({ ...c, [zone.id]: !c[zone.id] }))}
                  aria-label={isCollapsed ? `Expand ${zone.name}` : `Collapse ${zone.name}`}
                >
                  <ChevronDown size={15} className={isCollapsed ? 'rot' : ''} />
                </button>
              </div>
            </header>

            {!isCollapsed && (
              layoutMode === 'floor' && !q && statusFilter === 'all' ? (
                <div className="seat-plan">
                  {Array.from({ length: Math.max(1, Math.ceil(zSeats.length / (zone.cols || 6))) }).map((_, r) => {
                    const cols = zone.cols || 6;
                    const rowSeats = zSeats.slice(r * cols, (r + 1) * cols);
                    return (
                      <div className="seat-row" key={r}>
                        <span className="row-tag mono">{String.fromCharCode(65 + r)}</span>
                        {rowSeats.map((seat, i) => (
                          <Fragment key={seat.id}>
                            {i === Math.ceil(cols / 2) && <span className="seat-aisle" aria-hidden="true" />}
                            {renderSeatBtn(seat)}
                          </Fragment>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="seat-grid">
                  {filteredSeats.map((seat) => renderSeatBtn(seat))}
                </div>
              )
            )}
          </section>
        );
      })}
    </div>
  );
}
