import { Link } from 'react-router-dom';
import ExpiryBadge from './ExpiryBadge.jsx';
import { dayText, formatDate, formatQty } from '../utils/format.js';

// Rows for items that need attention. The coloured left edge repeats the status for quick scanning.
export default function ExpiryAlert({ items }) {
  return (
    <ul className="list-unstyled mb-0">
      {items.map((item) => (
        <li key={item.id} className={`attention-row ${item.expiryStatus === 'expired' ? 'expired' : 'soon'}`}>
          <div className="flex-grow-1 min-w-0">
            <Link to={`/app/pantry/${item.id}`} className="fw-semibold text-decoration-none">{item.name}</Link>
            <div className="small text-stone">
              {formatQty(item.quantity, item.unit)}, date {formatDate(item.expiryDate)} ({dayText(item.expiryStatus, item.daysUntilExpiry)})
            </div>
          </div>
          <ExpiryBadge status={item.expiryStatus} />
        </li>
      ))}
    </ul>
  );
}
