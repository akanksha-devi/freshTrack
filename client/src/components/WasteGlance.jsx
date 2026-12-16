import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as wasteService from '../services/wasteService.js';
import ErrorMessage from './ErrorMessage.jsx';
import { formatMoney } from '../utils/format.js';

// Dashboard summary of the last 30 days of waste. Full detail lives on the Waste and Analytics pages.
export default function WasteGlance() {
  const { data, loading, error, reload } = useFetch(() => wasteService.summary({}), []);
  return (
    <section className="panel mb-4" aria-labelledby="waste-glance-title">
      <div className="panel-head">
        <h2 className="h5 mb-0" id="waste-glance-title">Waste, last 30 days</h2>
        <Link to="/app/waste" className="small">Record or review</Link>
      </div>
      <div className="px-3">{error && <ErrorMessage message={error} onRetry={reload} />}</div>
      {loading && !data && <p className="text-stone p-3 mb-0">Loading…</p>}
      {data && data.entries === 0 && <p className="text-stone p-3 mb-0">Nothing wasted in the last 30 days. That is a good sign.</p>}
      {data && data.entries > 0 && (
        <div className="p-3">
          <div className="d-flex flex-wrap gap-4 mb-2">
            <div><div className="ledger-value">{data.entries}</div><div className="small text-stone">entries</div></div>
            <div><div className="ledger-value tone-expired">{formatMoney(data.totalCost)}</div><div className="small text-stone">estimated cost</div></div>
          </div>
          {data.topItems.length > 0 && <p className="small mb-1"><strong>Most often wasted:</strong> {data.topItems.map((t) => `${t.name} (${t.count})`).join(', ')}</p>}
          <p className="small text-stone mb-0">{data.entriesWithoutCost > 0 ? `${data.entriesWithoutCost} ${data.entriesWithoutCost === 1 ? 'entry has' : 'entries have'} no cost and ${data.entriesWithoutCost === 1 ? 'is' : 'are'} not in the total.` : 'Every entry has a cost.'}</p>
        </div>
      )}
    </section>
  );
}
