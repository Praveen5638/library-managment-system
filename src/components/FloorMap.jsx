import { Fragment } from 'react';
import { Lock } from 'lucide-react';
import { ZONE_DEFS } from '../lib/constants';
import { feeState, occupantForShift, pad2, zoneSeats } from '../lib/utils';
import { ChatIcon, LampIcon, LockerIcon, SnowIcon } from './illustrations';

const ZONE_ICON = { silent: LampIcon, ac: SnowIcon, discussion: ChatIcon };

export function FloorMap({ members, shift, onSeatClick, zoneFilter = 'all' }) {
  const zones = zoneFilter === 'all' ? ZONE_DEFS : ZONE_DEFS.filter((z) => z.id === zoneFilter);

  return (
    <div className="floor-map">
      {zones.map((zone) => {
        const seats = zoneSeats(zone.id);
        const occupied = seats.filter((s) => occupantForShift(members, s.id, shift)).length;
        const pct = Math.round((occupied / seats.length) * 100);
        const ZoneIcon = ZONE_ICON[zone.id] || LampIcon;
        return (
          <section key={zone.id} className={`zone zone-${zone.tone}`}>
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
                  <strong className="mono">{pad2(occupied)}</strong>
                  <span>occupied</span>
                </div>
                <div className="zone-stat">
                  <strong className="mono">{pad2(seats.length - occupied)}</strong>
                  <span>vacant</span>
                </div>
                <div className="zone-bar" title={`${pct}% filled`}>
                  <i style={{ width: `${pct}%` }} />
                </div>
              </div>
            </header>

            <div className="seat-plan">
              {Array.from({ length: zone.rows }).map((_, r) => {
                const rowSeats = seats.filter((s) => s.row === r);
                return (
                  <div className="seat-row" key={r}>
                    <span className="row-tag mono">{String.fromCharCode(65 + r)}</span>
                    {rowSeats.map((seat, i) => {
                      const member = occupantForShift(members, seat.id, shift);
                      const state = !member ? 'vacant' : feeState(member) === 'paid' ? 'occupied' : 'due';
                      const fullDayLock = Boolean(member && member.shift === 'Full Day' && shift !== 'Full Day');
                      const ariaText = member
                        ? `Seat ${pad2(seat.id)} — ${state === 'due' ? 'Fee due' : 'Occupied'} by ${member.name} (${member.shift})`
                        : `Seat ${pad2(seat.id)} — Available for ${shift}`;
                      return (
                        <Fragment key={seat.id}>
                          {i === Math.ceil(zone.cols / 2) && <span className="seat-aisle" aria-hidden="true" />}
                          <button
                            type="button"
                            className={`seat is-${state}${fullDayLock ? ' is-fullday-lock' : ''}`}
                            onClick={() => onSeatClick?.(seat, member)}
                            aria-label={ariaText}
                            title={member ? `${member.name} · ${member.shift} shift · ${member.exam}` : `Seat ${pad2(seat.id)} is vacant for ${shift}`}
                          >
                            <span className="seat-top">
                              <span className="seat-num mono">{pad2(seat.id)}</span>
                              <span className="seat-badges">
                                {fullDayLock && <Lock size={10} className="seat-fullday-icon" title="Locked by Full Day booking" />}
                                {member?.locker ? <LockerIcon size={11} className="seat-lock" /> : null}
                              </span>
                            </span>
                            <span className="seat-owner">{member ? member.name.split(' ')[0] : 'Vacant'}</span>
                            <span className="seat-meta">{member ? member.shift : 'Open desk'}</span>
                            <span className="seat-hover-cue" aria-hidden="true">{member ? 'View' : 'Book'}</span>
                            <i className="seat-state" />
                          </button>
                        </Fragment>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}