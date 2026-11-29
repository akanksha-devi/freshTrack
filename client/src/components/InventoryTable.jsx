import { Link } from 'react-router-dom';
import ExpiryBadge from './ExpiryBadge.jsx';
import { label } from '../utils/constants.js';
import { dayText, formatDate, formatQty } from '../utils/format.js';

export default function InventoryTable({ items }) {
  return (
    <div className="panel table-responsive">
      <table className="table table-ft align-middle mb-0">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col">Quantity</th>
            <th scope="col">Location</th>
            <th scope="col">Expiry date</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <Link to={`/app/pantry/${item.id}`} className="fw-semibold text-decoration-none">{item.name}</Link>
                <div className="small text-stone">{label(item.category)}</div>
              </td>
              <td>{formatQty(item.quantity, item.unit)}</td>
              <td>{label(item.location)}</td>
              <td>
                {formatDate(item.expiryDate)}
                <div className="small text-stone">{dayText(item.expiryStatus, item.daysUntilExpiry)}</div>
              </td>
              <td><ExpiryBadge status={item.expiryStatus} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
