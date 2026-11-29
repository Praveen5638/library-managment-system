import { fmtDate, formatINR, gstBreakup, pad2, zoneDef } from '../lib/utils';
import { BrandMark } from './illustrations';

export function Receipt({ payment, member, branch }) {
  if (!payment || !member || !branch) return null;
  const gst = gstBreakup(payment.amount, branch.gstEnabled);
  const lineAmount = gst.enabled ? gst.base : payment.amount;

  return (
    <article className="receipt-sheet printable">
      <header className="receipt-head">
        <BrandMark size={42} />
        <div className="receipt-lib">
          <strong>{branch.name}</strong>
          <span>{branch.address}</span>
          <span>{branch.phone} {branch.gstin ? `· GSTIN ${branch.gstin}` : ''}</span>
        </div>
        <div className="receipt-title">
          <span>FEE RECEIPT</span>
          <strong className="mono">{payment.receiptNo}</strong>
        </div>
      </header>

      <div className="receipt-meta">
        <div>
          <span>Billed to</span>
          <strong>{member.name}</strong>
          <small>{member.phone} · {member.memberId}</small>
        </div>
        <div>
          <span>Receipt date</span>
          <strong className="mono">{fmtDate(payment.date)}</strong>
          <small>Mode: {payment.mode}</small>
        </div>
      </div>

      <table className="receipt-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Period</th>
            <th className="right">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              Study room fee — Seat #{pad2(member.seat)} · {zoneDef(member.zoneId).name}
              <small className="block">{member.shift} shift {member.locker ? `· Locker ${member.locker}` : ''}</small>
            </td>
            <td className="mono">{payment.months} month{payment.months > 1 ? 's' : ''}</td>
            <td className="right mono">{formatINR(lineAmount)}</td>
          </tr>
          {gst.enabled && (
            <>
              <tr>
                <td>CGST @ 9%</td>
                <td />
                <td className="right mono">{formatINR(gst.cgst)}</td>
              </tr>
              <tr>
                <td>SGST @ 9%</td>
                <td />
                <td className="right mono">{formatINR(gst.sgst)}</td>
              </tr>
            </>
          )}
        </tbody>
      </table>

      <div className="receipt-total">
        <span>Total {gst.enabled ? '(incl. GST)' : ''}</span>
        <strong className="mono">{formatINR(payment.amount)}</strong>
      </div>

      <div className="receipt-notes">
        <span>Valid till <strong className="mono">{fmtDate(payment.validTill || member.validTill)}</strong></span>
        <span>UPI: <strong className="mono">{branch.upiId}</strong></span>
      </div>

      <footer className="receipt-foot">
        <div>
          <strong>PAID VIA {String(payment.mode).toUpperCase()}</strong>
          <span>Thank you for studying with us.</span>
        </div>
        <div className="receipt-sign">
          <span>Authorised signatory</span>
          <strong>{branch.name}</strong>
        </div>
      </footer>
      <p className="receipt-fine">Computer-generated receipt · {payment.receiptNo} · StudyDesk Pro</p>
    </article>
  );
}