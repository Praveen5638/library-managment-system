import { pad2, fmtDate, memberQrPayload, zoneDef } from '../lib/utils';
import { BrandMark } from './illustrations';
import { QrImage } from './QR';

export function IDCard({ member, branch, className = '', showQr = true }) {
  if (!member || !branch) return null;
  const zone = zoneDef(member.zoneId);
  const initials = member.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <article className={`id-card id-card-tilt ${className}`}>
      <div className="id-card-glow" aria-hidden="true" />
      <header className="id-card-top">
        <div className="id-brand">
          <BrandMark size={30} />
          <div>
            <strong>{branch.name}</strong>
            <span>{branch.city} · Member Pass</span>
          </div>
        </div>
        <span className={`id-status ${showQr ? '' : 'is-preview'}`}><i /> {showQr ? 'ACTIVE' : 'PREVIEW'}</span>
      </header>

      <div className="id-card-main">
        <div className="id-photo">
          {member.photo ? <img src={member.photo} alt={member.name} /> : <span>{initials}</span>}
        </div>
        <div className="id-info">
          <h3>{member.name}</h3>
          <p>{member.exam}</p>
          <div className="id-grid">
            <div><span>Seat</span><strong className="mono">{pad2(member.seat)}</strong></div>
            <div><span>Zone</span><strong>{zone.name}</strong></div>
            <div><span>Shift</span><strong>{member.shift}</strong></div>
            <div><span>Valid till</span><strong className="mono">{fmtDate(member.validTill, { day: '2-digit', month: '2-digit', year: 'numeric' })}</strong></div>
          </div>
        </div>
        {showQr && (
          <div className="id-qr">
            <QrImage value={memberQrPayload(member)} size={82} alt={`QR pass for ${member.name}`} />
          </div>
        )}
      </div>

      <footer className="id-card-foot">
        <span className="mono">{member.memberId}</span>
        <span>Scan at the entrance kiosk for entry / exit</span>
      </footer>
      <span className="id-notch left" aria-hidden="true" />
      <span className="id-notch right" aria-hidden="true" />
    </article>
  );
}