import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import useHousehold from '../hooks/useHousehold.js';
import * as wasteService from '../services/wasteService.js';
import * as pantryService from '../services/pantryService.js';
import { getErrorMessage, getFieldErrors } from '../services/api.js';
import WasteEntryForm from '../components/WasteEntryForm.jsx';
import Pagination from '../components/Pagination.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { WASTE_REASONS, reasonLabel, label } from '../utils/constants.js';
import { formatDate, formatMoney, formatQty } from '../utils/format.js';

export default function Waste() {
  const { canWrite } = useHousehold();
  const [params, setParams] = useSearchParams();
  const from = params.get('from') || '';
  const to = params.get('to') || '';
  const reason = params.get('reason') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const range = {};
  if (from) range.from = from;
  if (to) range.to = to;

  const summary = useFetch(() => wasteService.summary(range), [from, to]);
  const list = useFetch(() => wasteService.list({ ...range, ...(reason && { reason }), page, limit: 8 }), [from, to, reason, page]);
  const items = useFetch(() => pantryService.list({ limit: 100, sort: 'name' }), []);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState('');

  const setParam = useCallback((changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, String(v)) : next.delete(k)));
      if (!('page' in changes)) next.delete('page');
      return next;
    });
  }, [setParams]);

  const handleSubmit = async (payload, reset) => {
    setSubmitting(true);
    setError('');
    setFieldErrors({});
    setNotice('');
    try {
      await wasteService.create(payload);
      reset();
      setNotice('Waste recorded.');
      summary.reload();
      list.reload();
      items.reload();
    } catch (err) {
      setError(getErrorMessage(err));
      setFieldErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  const s = summary.data;
  const inStock = (items.data?.items || []).filter((i) => i.quantity > 0);

  return (
    <>
      <h1 className="page-title">Waste</h1>
      <p className="text-stone" style={{ maxWidth: '46rem' }}>
        Record food you throw away and why. Recording against a pantry item takes the amount out of its stock.
      </p>

      <div className="row g-2 align-items-end mb-3">
        <div className="col-6 col-md-3"><label htmlFor="from" className="form-label small mb-1">From</label><input id="from" type="date" className="form-control" value={from} onChange={(e) => setParam({ from: e.target.value })} /></div>
        <div className="col-6 col-md-3"><label htmlFor="to" className="form-label small mb-1">To</label><input id="to" type="date" className="form-control" value={to} onChange={(e) => setParam({ to: e.target.value })} /></div>
        <div className="col-6 col-md-3">
          <label htmlFor="reason" className="form-label small mb-1">Reason</label>
          <select id="reason" className="form-select" value={reason} onChange={(e) => setParam({ reason: e.target.value })}>
            <option value="">All reasons</option>
            {WASTE_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>
        <div className="col-6 col-md-3">{(from || to || reason) && <button type="button" className="btn btn-link px-0" onClick={() => setParams({})}>Clear filters</button>}</div>
      </div>

      <ErrorMessage message={summary.error} onRetry={summary.reload} />
      {s && (
        <section className="ledger ledger-3 mb-2" aria-label="Waste summary">
          <div className="ledger-item"><div className="ledger-value">{s.entries}</div><div className="fw-semibold mt-1">Entries</div><div className="small text-stone">{from || to ? 'In the chosen dates' : 'Last 30 days'}</div></div>
          <div className="ledger-item"><div className="ledger-value tone-expired">{formatMoney(s.totalCost)}</div><div className="fw-semibold mt-1">Estimated cost</div><div className="small text-stone">Only entries with a cost</div></div>
          <div className="ledger-item"><div className="ledger-value">{s.entriesWithoutCost}</div><div className="fw-semibold mt-1">Without a cost</div><div className="small text-stone">Not in the total</div></div>
        </section>
      )}
      {s && <p className="small text-stone mb-4">{s.costNote}</p>}
      {s && s.byReason.length > 0 && (
        <p className="small mb-4">
          <strong>By reason:</strong> {s.byReason.map((r) => `${reasonLabel(r.reason)} ${r.count}`).join(', ')}.
          {s.topItems.length > 0 && <> <strong>Most often wasted:</strong> {s.topItems.map((t) => `${t.name} (${t.count})`).join(', ')}.</>}
        </p>
      )}

      <div className="row g-3">
        <div className="col-lg-5">
          {canWrite ? (
            <>
              {notice && <div className="alert alert-success" role="status">{notice}</div>}
              <ErrorMessage message={error} />
              <WasteEntryForm items={inStock} onSubmit={handleSubmit} submitting={submitting} serverErrors={fieldErrors} />
            </>
          ) : (
            <EmptyState icon="bi-eye" title="View-only access" message="Viewers can see waste records but can't add them." />
          )}
        </div>

        <div className="col-lg-7">
          <section className="panel">
            <div className="panel-head"><h2 className="h5 mb-0">Records</h2></div>
            {list.loading && !list.data && <LoadingSpinner />}
            <div className="px-3"><ErrorMessage message={list.error} onRetry={list.reload} /></div>
            {list.data && list.data.entries.length === 0 && <p className="text-stone p-3 mb-0">No waste recorded{from || to || reason ? ' for these filters' : ''}. That is a good sign.</p>}
            {list.data && list.data.entries.length > 0 && (
              <div className="table-responsive">
                <table className="table table-ft align-middle mb-0">
                  <thead><tr><th scope="col">Date</th><th scope="col">Item</th><th scope="col">Quantity</th><th scope="col">Reason</th><th scope="col" className="text-end">Cost</th></tr></thead>
                  <tbody>
                    {list.data.entries.map((e) => (
                      <tr key={e.id}>
                        <td className="text-nowrap">{formatDate(e.recordedAt)}</td>
                        <td><span className="fw-semibold">{e.itemName}</span>{e.category && <div className="small text-stone">{label(e.category)}</div>}</td>
                        <td className="text-nowrap">{formatQty(e.quantity, e.unit)}</td>
                        <td>{reasonLabel(e.reason)}</td>
                        <td className="text-end text-nowrap">{e.estimatedCost == null ? <span className="text-stone">Not recorded</span> : formatMoney(e.estimatedCost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {list.data && <div className="px-1"><Pagination meta={list.data.meta} onPage={(p) => setParam({ page: p > 1 ? p : '' })} /></div>}
        </div>
      </div>
    </>
  );
}
