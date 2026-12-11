import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as rescueService from '../services/rescueService.js';
import ErrorMessage from './ErrorMessage.jsx';
import LoadingSpinner from './LoadingSpinner.jsx';
import { dayText, formatDate, formatQty, percent } from '../utils/format.js';

const PRESETS = {
  balanced: { label: 'Balanced (default weights)', params: {} },
  expiry: { label: 'Expiry first', params: { wExpiry: 0.8, wQuantity: 0.1, wUsefulness: 0.1 } },
};
const LEVEL = {
  high: { cls: 'stamp-level-high', text: 'Use first' },
  medium: { cls: 'stamp-fresh', text: 'Use soon' },
  low: { cls: 'stamp-unknown', text: 'No rush' },
};

function Part({ label, value }) {
  return (
    <div className="part">
      <span className="part-label">{label}</span>
      <span className="mini-bar" role="img" aria-label={`${label}: ${value} out of 100`}><span style={{ width: `${value}%` }} /></span>
      <span className="part-value">{Math.round(value)}</span>
    </div>
  );
}

// The list, the expired notice and the explanation. Takes plain data so it can be rendered and tested without a server.
export function RescueBody({ data }) {
  return (
    <>
      {data && data.items.length === 0 && (
        <p className="text-stone p-3 mb-0">Nothing to rank yet. Add items with expiry dates and they will appear here.</p>
      )}

      {data && data.items.length > 0 && (
        <ul className="list-unstyled mb-0">
          {data.items.map((item) => {
            const level = LEVEL[item.level];
            return (
              <li key={item.id} className="rescue-row">
                <div className="rescue-score" aria-label={`Priority score ${item.priorityScore}`}>{item.priorityScore}</div>
                <div className="flex-grow-1 min-w-0">
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <Link to={`/app/pantry/${item.id}`} className="fw-semibold text-decoration-none">{item.name}</Link>
                    <span className={`stamp ${level.cls}`}>{level.text}</span>
                  </div>
                  <div className="small text-stone">
                    {formatQty(item.quantity, item.unit)}, {item.expiryDate ? `date ${formatDate(item.expiryDate)} (${dayText(item.expiryStatus, item.daysUntilExpiry)})` : 'no date'}
                  </div>
                  <div className="parts mt-2">
                    <Part label="Expiry" value={item.components.expiryUrgency} />
                    <Part label="Quantity" value={item.components.quantityPriority} />
                    <Part label="Recipes" value={item.components.recipeUsefulness} />
                  </div>
                  {item.suggestedActions.length > 0 && (
                    <ul className="small mt-2 mb-0 ps-3">
                      {item.suggestedActions.slice(0, 3).map((a) => <li key={a}>{a}</li>)}
                    </ul>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.expired.length > 0 && (
        <details className="px-3 py-2 border-top">
          <summary className="small">Past the printed date ({data.expired.length})</summary>
          <ul className="small mt-2 mb-1 ps-3">
            {data.expired.map((e) => (
              <li key={e.id}><Link to={`/app/pantry/${e.id}`}>{e.name}</Link>, {e.daysAgo} {e.daysAgo === 1 ? 'day' : 'days'} ago</li>
            ))}
          </ul>
          <p className="small text-stone mb-0">{data.expired[0].note} These items are not scored or used in recipe suggestions.</p>
        </details>
      )}

      {data && (
        <details className="px-3 py-2 border-top">
          <summary className="small">How the score works</summary>
          <div className="small mt-2">
            <p className="mb-2">
              Priority score = {percent(data.weights.expiry)} x Expiry + {percent(data.weights.quantity)} x Quantity + {percent(data.weights.usefulness)} x Recipes.
              Each part is scored from 0 to 100.
            </p>
            <ul className="ps-3 mb-2">
              <li><strong>Expiry:</strong> 100 when the date is today, falling to 0 at {data.horizonDays} days away.</li>
              <li><strong>Quantity:</strong> more left means more could be wasted. A normal stock level scores 50 and double scores 100.</li>
              <li><strong>Recipes:</strong> how many of the built-in recipes you could mostly make with it. Three good matches score 100.</li>
            </ul>
            <p className="mb-0 text-stone">{data.disclaimer}</p>
          </div>
        </details>
      )}
    </>
  );
}

export default function FoodRescueSection() {
  const [preset, setPreset] = useState('balanced');
  const { data, loading, error, reload } = useFetch(() => rescueService.get({ limit: 5, ...PRESETS[preset].params }), [preset]);

  return (
    <section className="panel mb-4" aria-labelledby="rescue-title">
      <div className="panel-head flex-wrap gap-2">
        <div>
          <h2 className="h5 mb-0" id="rescue-title">Food Rescue</h2>
          <div className="small text-stone">What to use first, ranked by a priority score</div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="rescue-preset" className="small text-stone mb-0">Weighting</label>
          <select id="rescue-preset" className="form-select form-select-sm" style={{ width: 'auto' }} value={preset} onChange={(e) => setPreset(e.target.value)}>
            {Object.entries(PRESETS).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}
          </select>
        </div>
      </div>

      {loading && !data && <LoadingSpinner label="Scoring your pantry" />}
      <div className="px-3">{error && <ErrorMessage message={error} onRetry={reload} />}</div>

      {data && <RescueBody data={data} />}
    </section>
  );
}
