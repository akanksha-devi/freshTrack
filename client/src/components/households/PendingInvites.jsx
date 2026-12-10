import { label } from '../../utils/constants.js';
import { formatDate } from '../../utils/format.js';

export default function PendingInvites({ invitations, busy, onRevoke }) {
  if (invitations.length === 0) return <p className="text-stone mb-0">No pending invitations.</p>;
  return (
    <ul className="list-unstyled mb-0">
      {invitations.map((inv) => (
        <li key={inv.id} className="attention-row">
          <div className="flex-grow-1 min-w-0">
            <div className="fw-semibold text-truncate">{inv.email}</div>
            <div className="small text-stone">{label(inv.role)}, expires {formatDate(inv.expiresAt)}</div>
          </div>
          <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => onRevoke(inv)}>Revoke</button>
        </li>
      ))}
    </ul>
  );
}
