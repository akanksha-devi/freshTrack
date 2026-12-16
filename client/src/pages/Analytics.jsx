import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import * as analyticsService from '../services/analyticsService.js';
import { ActivityChart, ExpiryChart, UsageChart, WasteCategoryChart, WasteCostChart } from '../components/AnalyticsCharts.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { formatMoney, periodLabel } from '../utils/format.js';

const PRESETS = [
  { key: '30', label: 'Last 30 days', days: 30 },
  { key: '90', label: 'Last 90 days', days: 90 },
  { key: '180', label: 'Last 6 months', days: 180 },
  { key: '365', label: 'Last year', days: 365 },
];
const isoDay = (d) => d.toISOString().slice(0, 10);

export default function Analytics() {
  // The date range and grouping live in the URL, so a view can be bookmarked.
  const [params, setParams] = useSearchParams();
  const unit = params.get('unit') === 'month' ? 'month' : 'week';
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const preset = params.get('range') || '90';
  const custom = Boolean(from || to);

  const query = useMemo(() => {
    if (custom) return { unit, ...(from && { from }), ...(to && { to }) };
    const days = PRESETS.find((p) => p.key === preset)?.days ?? 90;
    return { unit, from: isoDay(new Date(Date.now() - days * 24 * 60 * 60 * 1000)) };
  }, [unit, from, to, preset, custom]);

  const key = JSON.stringify(query);
  const waste = useFetch(() => analyticsService.wasteTrends(query), [key]);
  const use = useFetch(() => analyticsService.consumption(query), [key]);
  const expiry = useFetch(() => analyticsService.expiry(), []);

  const set = (changes) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
      return next;
    });
  const choosePreset = (k) => { setParams((prev) => { const next = new URLSearchParams(prev); next.delete('from'); next.delete('to'); next.set('range', k); return next; }); };

  const w = waste.data;
  const u = use.data;
  const e = expiry.data;
  const expiredNow = e ? e.distribution.find((d) => d.status === 'expired').count : null;

  return (
    <>
      <h1 className="page-title">Analytics</h1>
      <p className="text-stone" style={{ maxWidth: '46rem' }}>Charts are built from your own records for the pantry you are viewing. Weeks start on Monday.</p>

      <div className="d-flex flex-wrap align-items-end gap-3 mb-3">
        <div className="btn-group" role="group" aria-label="Date range">
          {PRESETS.map((p) => (
            <button key={p.key} type="button" className={`btn btn-sm ${!custom && preset === p.key ? 'btn-primary' : 'btn-outline-secondary'}`} onClick={() => choosePreset(p.key)}>{p.label}</button>
          ))}
        </div>
        <div><label htmlFor="a-from" className="form-label small mb-1">From</label><input id="a-from" type="date" className="form-control form-control-sm" value={from} onChange={(ev) => set({ from: ev.target.value })} /></div>
        <div><label htmlFor="a-to" className="form-label small mb-1">To</label><input id="a-to" type="date" className="form-control form-control-sm" value={to} onChange={(ev) => set({ to: ev.target.value })} /></div>
        <div>
          <label htmlFor="a-unit" className="form-label small mb-1">Group by</label>
          <select id="a-unit" className="form-select form-select-sm" value={unit} onChange={(ev) => set({ unit: ev.target.value === 'week' ? '' : ev.target.value })}>
            <option value="week">Week</option>
            <option value="month">Month</option>
          </select>
        </div>
        {custom && <button type="button" className="btn btn-link btn-sm" onClick={() => setParams({})}>Clear dates</button>}
      </div>

      <ErrorMessage message={waste.error} onRetry={waste.reload} />
      <ErrorMessage message={use.error} onRetry={use.reload} />
      <ErrorMessage message={expiry.error} onRetry={expiry.reload} />
      {(waste.loading || use.loading) && !w && <LoadingSpinner label="Calculating" />}

      {w && u && (
        <>
          <section className="ledger mb-4" aria-label="Summary">
            <div className="ledger-item"><div className="ledger-value">{w.totals.entries}</div><div className="fw-semibold mt-1">Waste entries</div><div className="small text-stone">In this period</div></div>
            <div className="ledger-item"><div className="ledger-value tone-expired">{formatMoney(w.totals.cost)}</div><div className="fw-semibold mt-1">Estimated waste cost</div><div className="small text-stone">{w.totals.entriesWithoutCost} without a cost</div></div>
            <div className="ledger-item"><div className="ledger-value">{u.totalUses}</div><div className="fw-semibold mt-1">Uses recorded</div><div className="small text-stone">In this period</div></div>
            <div className="ledger-item"><div className="ledger-value tone-soon">{expiredNow ?? '-'}</div><div className="fw-semibold mt-1">Expired now</div><div className="small text-stone">Items in stock</div></div>
          </section>

          <div className="row g-3 mb-3">
            <div className="col-lg-7"><section className="panel p-3 h-100">
              {w.totals.entries === 0 ? <p className="text-stone mb-0">No waste recorded in this period. Record waste on the Waste page and it will appear here.</p> : <WasteCostChart trend={w.trend} unit={unit} />}
            </section></div>
            <div className="col-lg-5"><section className="panel p-3 h-100">
              {w.byCategory.length === 0 ? <p className="text-stone mb-0">No waste by category yet.</p> : <WasteCategoryChart byCategory={w.byCategory} />}
            </section></div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-lg-6"><section className="panel p-3 h-100">
              {u.totalUses === 0 ? <p className="text-stone mb-0">No uses recorded in this period. Use "Record use" on an item and it will appear here.</p> : <UsageChart trend={u.trend} unit={unit} total={u.totalUses} />}
            </section></div>
            <div className="col-lg-6"><section className="panel p-3 h-100"><ActivityChart activity={u.activity} unit={unit} /></section></div>
          </div>

          <div className="row g-3 mb-3">
            <div className="col-lg-6"><section className="panel p-3 h-100">{e && <ExpiryChart distribution={e.distribution} total={e.total} alertWindowDays={e.alertWindowDays} />}</section></div>
            <div className="col-lg-6">
              <section className="panel h-100">
                <div className="panel-head"><h2 className="h6 mb-0">Most often wasted</h2></div>
                {w.topItems.length === 0 ? <p className="text-stone p-3 mb-0">Nothing wasted in this period.</p> : (
                  <ul className="list-unstyled mb-0">
                    {w.topItems.map((t) => (
                      <li key={t.name} className="shop-row"><span className="flex-grow-1 fw-semibold">{t.name}</span><span className="text-stone">{t.entries} {t.entries === 1 ? 'time' : 'times'}, {formatMoney(t.cost)}</span></li>
                    ))}
                  </ul>
                )}
                <div className="panel-head border-top"><h2 className="h6 mb-0">Most often used</h2></div>
                {u.topItems.length === 0 ? <p className="text-stone p-3 mb-0">Nothing used in this period.</p> : (
                  <ul className="list-unstyled mb-0">
                    {u.topItems.map((t) => (
                      <li key={t.name} className="shop-row"><span className="flex-grow-1 fw-semibold">{t.name}</span><span className="text-stone">{t.uses} {t.uses === 1 ? 'time' : 'times'}</span></li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>

          {w.totals.entries > 0 && (
            <details className="panel p-3 mb-3">
              <summary className="small">Waste per {unit} as a table</summary>
              <div className="table-responsive mt-2">
                <table className="table table-ft mb-0">
                  <thead><tr><th scope="col">{unit === 'week' ? 'Week starting' : 'Month'}</th><th scope="col">Entries</th><th scope="col" className="text-end">Cost</th></tr></thead>
                  <tbody>{w.trend.map((p) => <tr key={p.period}><td>{periodLabel(p.period, unit)}</td><td>{p.entries}</td><td className="text-end">{formatMoney(p.cost)}</td></tr>)}</tbody>
                </table>
              </div>
            </details>
          )}
          <p className="small text-stone">{w.costNote}</p>
        </>
      )}
    </>
  );
}
