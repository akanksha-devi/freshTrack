import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import useFetch from '../hooks/useFetch.js';
import useHousehold from '../hooks/useHousehold.js';
import * as pantryService from '../services/pantryService.js';
import StatCard from '../components/StatCard.jsx';
import ExpiryAlert from '../components/ExpiryAlert.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import FoodRescueSection from '../components/FoodRescueSection.jsx';
import RecentActivity from '../components/RecentActivity.jsx';
import WasteGlance from '../components/WasteGlance.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const { canWrite } = useHousehold();
  const { data, loading, error, reload } = useFetch(
    () =>
      Promise.all([pantryService.summary(), pantryService.expiring({ includeExpired: 'true' })]).then(
        ([summary, attention]) => ({ summary, attention })
      ),
    []
  );

  const firstName = user.name.split(' ')[0];

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <h1 className="page-title mb-0">Hello, {firstName}</h1>
        {canWrite && (
          <Link to="/app/pantry/new" className="btn btn-primary"><i className="bi bi-plus-lg me-1" aria-hidden="true" />Add item</Link>
        )}
      </div>

      <nav className="d-flex flex-wrap gap-2 mb-4" aria-label="Quick actions">
        <Link to="/app/recipes" className="btn btn-outline-secondary btn-sm"><i className="bi bi-journal-text me-1" aria-hidden="true" />Find recipes</Link>
        <Link to="/app/shopping-list" className="btn btn-outline-secondary btn-sm"><i className="bi bi-cart3 me-1" aria-hidden="true" />Shopping list</Link>
        {canWrite && <Link to="/app/waste" className="btn btn-outline-secondary btn-sm"><i className="bi bi-trash3 me-1" aria-hidden="true" />Record waste</Link>}
      </nav>

      {loading && <LoadingSpinner label="Loading your pantry" />}
      <ErrorMessage message={error} onRetry={reload} />

      {data && data.summary.totalItems === 0 && data.summary.depleted === 0 && (
        <EmptyState
          icon="bi-basket"
          title="Your pantry is empty"
          message="Add the groceries you have at home, with the dates printed on the packs, and FreshTrack will start watching them."
          action={canWrite ? <Link to="/app/pantry/new" className="btn btn-primary">Add your first item</Link> : undefined}
        />
      )}

      {data && (data.summary.totalItems > 0 || data.summary.depleted > 0) && (
        <>
          <div className="ledger mb-4">
            <StatCard label="In your pantry" value={data.summary.totalItems} hint="Items you still have" to="/app/pantry" />
            <StatCard label="Expiring soon" value={data.summary.expiringSoon} hint={`Within ${data.summary.alertWindowDays} days`} tone="tone-soon" to="/app/pantry?status=expiring_soon" />
            <StatCard label="Expired" value={data.summary.expired} hint="Past the printed date" tone="tone-expired" to="/app/pantry?status=expired" />
            <StatCard label="Low stock" value={data.summary.lowStock} hint="At or below your level" to="/app/pantry" />
          </div>

          <section className="panel mb-4">
            <div className="panel-head">
              <h2 className="h5 mb-0">Needs attention</h2>
              <Link to="/app/pantry" className="small">See all items</Link>
            </div>
            {data.attention.length === 0 ? (
              <p className="text-stone p-3 mb-0">Nothing is expiring in the next {data.summary.alertWindowDays} days.</p>
            ) : (
              <ExpiryAlert items={data.attention} />
            )}
            <p className="small text-stone px-3 py-2 mb-0 border-top">
              Dates are the best-before or use-by labels on the pack. They help you decide what to use first. They don't tell you whether food is safe to eat.
            </p>
          </section>

          <FoodRescueSection />
          <WasteGlance />
          <RecentActivity />
        </>
      )}
    </>
  );
}
