import useFetch from '../hooks/useFetch.js';
import * as pantryService from '../services/pantryService.js';
import ErrorMessage from './ErrorMessage.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import { EVENT_LABELS } from '../utils/constants.js';
import { formatDateTime, formatQty } from '../utils/format.js';

export default function RecentActivity() {
  const { data, loading, error, reload } = useFetch(() => pantryService.history({ limit: 6 }), []);
  return (
    <section className="panel mb-4" aria-labelledby="activity-title">
      <div className="panel-head"><h2 className="h5 mb-0" id="activity-title">Recent activity</h2></div>
      {loading && !data && <LoadingSpinner />}
      <div className="px-3">{error && <ErrorMessage message={error} onRetry={reload} />}</div>
      {data && data.events.length === 0 && <p className="text-stone p-3 mb-0">Nothing has happened yet. Adding, using and wasting items will show up here.</p>}
      {data && data.events.length > 0 && (
        <ul className="list-unstyled mb-0">
          {data.events.map((e) => (
            <li key={e.id} className="activity-row">
              <span className={`activity-type activity-${e.eventType}`}>{EVENT_LABELS[e.eventType]}</span>
              <span className="flex-grow-1 min-w-0 text-truncate">
                <span className="fw-semibold">{e.itemName}</span>, {formatQty(e.quantity, e.unit)}
                {e.note ? <span className="text-stone">, {e.note}</span> : null}
              </span>
              <span className="small text-stone text-nowrap">{formatDateTime(e.createdAt)}, {e.performedBy}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
