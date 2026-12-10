import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch.js';
import useHousehold from '../hooks/useHousehold.js';
import * as pantryService from '../services/pantryService.js';
import { getErrorMessage } from '../services/api.js';
import ExpiryBadge from '../components/ExpiryBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { label } from '../utils/constants.js';
import { dayText, formatDate, formatMoney, formatQty } from '../utils/format.js';

export default function PantryDetail() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const { canWrite } = useHousehold();
  const { data: item, loading, error, reload } = useFetch(() => pantryService.get(itemId), [itemId]);

  const [useQty, setUseQty] = useState('');
  const [useNote, setUseNote] = useState('');
  const [useError, setUseError] = useState('');
  const [useBusy, setUseBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const handleConsume = async (e) => {
    e.preventDefault();
    const qty = Number(useQty);
    if (useQty === '' || Number.isNaN(qty) || qty <= 0) return setUseError('Enter an amount greater than 0');
    if (qty > item.quantity) return setUseError(`You only have ${formatQty(item.quantity, item.unit)}`);

    setUseBusy(true);
    setUseError('');
    setNotice('');
    try {
      await pantryService.consume(itemId, { quantity: qty, note: useNote.trim() || undefined });
      setUseQty('');
      setUseNote('');
      setNotice(`Recorded ${formatQty(qty, item.unit)} used.`);
      reload();
    } catch (err) {
      setUseError(getErrorMessage(err));
    } finally {
      setUseBusy(false);
    }
  };

  const handleDelete = async () => {
    setDeleteBusy(true);
    setDeleteError('');
    try {
      await pantryService.remove(itemId);
      navigate('/app/pantry', { replace: true });
    } catch (err) {
      setDeleteError(getErrorMessage(err));
      setDeleteBusy(false);
      setConfirmOpen(false);
    }
  };

  if (loading && !item) return <LoadingSpinner />;
  if (error) return (
    <>
      <ErrorMessage message={error} onRetry={reload} />
      <Link to="/app/pantry">Back to pantry</Link>
    </>
  );
  if (!item) return null;

  const rows = [
    ['Category', label(item.category)],
    ['Stored in', label(item.location)],
    ['Purchased', item.purchaseDate ? formatDate(item.purchaseDate) : 'Not recorded'],
    ['Expiry date', `${formatDate(item.expiryDate)}${item.expiryDate ? ` (${dayText(item.expiryStatus, item.daysUntilExpiry)})` : ''}`],
    ['Cost per unit', formatMoney(item.unitCost)],
    ['Low-stock level', item.lowStockThreshold == null ? 'Not set' : formatQty(item.lowStockThreshold, item.unit)],
  ];

  return (
    <>
      <Link to="/app/pantry" className="small text-decoration-none"><i className="bi bi-arrow-left me-1" aria-hidden="true" />Pantry</Link>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-2 mb-3">
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <h1 className="page-title mb-0">{item.name}</h1>
          <ExpiryBadge status={item.expiryStatus} large />
        </div>
        {canWrite && (
        <div className="d-flex gap-2">
          <Link to={`/app/pantry/${itemId}/edit`} className="btn btn-outline-secondary"><i className="bi bi-pencil me-1" aria-hidden="true" />Edit</Link>
          <button type="button" className="btn btn-outline-danger" onClick={() => setConfirmOpen(true)}><i className="bi bi-trash3 me-1" aria-hidden="true" />Delete</button>
        </div>
        )}
      </div>

      <ErrorMessage message={deleteError} />

      <div className="row g-3">
        <div className="col-lg-7">
          <section className="panel p-3 p-md-4 h-100">
            <p className="quantity-line mb-3">{formatQty(item.quantity, item.unit)} <span className="text-stone fs-6 fw-normal">remaining</span></p>
            <dl className="detail-list mb-0">
              {rows.map(([term, value]) => (
                <div key={term} className="detail-row">
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="col-lg-5">
          <section className="panel p-3 p-md-4 h-100">
            <h2 className="h5">Record use</h2>
            {!canWrite ? (
              <p className="text-stone mb-0">You have view-only access to this household.</p>
            ) : item.quantity === 0 ? (
              <p className="text-stone mb-0">This item is used up. Edit it to add new stock.</p>
            ) : (
              <form onSubmit={handleConsume} noValidate>
                <label htmlFor="useQty" className="form-label fw-semibold">Amount used ({item.unit})</label>
                <div className="input-group mb-2">
                  <input id="useQty" type="number" inputMode="decimal" step="any" min="0" className={`form-control${useError ? ' is-invalid' : ''}`} value={useQty} onChange={(e) => { setUseQty(e.target.value); setUseError(''); }} />
                  <button type="button" className="btn btn-outline-secondary" onClick={() => { setUseQty(String(item.quantity)); setUseError(''); }}>Use all</button>
                </div>
                {useError && <div className="invalid-feedback d-block mb-2">{useError}</div>}
                <label htmlFor="useNote" className="form-label fw-semibold">Note</label>
                <input id="useNote" className="form-control mb-3" value={useNote} onChange={(e) => setUseNote(e.target.value)} maxLength={300} placeholder="Optional, for example dinner" />
                <button type="submit" className="btn btn-primary" disabled={useBusy}>{useBusy ? 'Saving…' : 'Record use'}</button>
                {notice && <span className="ms-3 text-success" role="status">{notice}</span>}
              </form>
            )}
          </section>
        </div>
      </div>

      <ConfirmDialog
        show={confirmOpen}
        danger
        busy={deleteBusy}
        title={`Delete ${item.name}?`}
        message="The item will be removed from your pantry. Past usage records are kept for your reports."
        confirmLabel="Delete item"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
