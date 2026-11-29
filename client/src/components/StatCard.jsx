import { Link } from 'react-router-dom';

// One cell of the dashboard "ledger" strip. Renders as a link when `to` is given.
export default function StatCard({ label, value, hint, tone = '', to }) {
  const body = (
    <>
      <div className={`ledger-value ${tone}`}>{value}</div>
      <div className="fw-semibold mt-1">{label}</div>
      {hint && <div className="small text-stone">{hint}</div>}
    </>
  );
  return to ? (
    <Link to={to} className="ledger-item">{body}</Link>
  ) : (
    <div className="ledger-item">{body}</div>
  );
}
