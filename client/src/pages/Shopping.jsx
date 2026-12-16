import { useState } from 'react';
import useFetch from '../hooks/useFetch.js';
import useHousehold from '../hooks/useHousehold.js';
import * as shoppingService from '../services/shoppingService.js';
import { getErrorMessage } from '../services/api.js';
import ShoppingRow from '../components/ShoppingRow.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { UNITS } from '../utils/constants.js';
import { formatDate, formatQty } from '../utils/format.js';

export default function Shopping() {
  const { canWrite } = useHousehold();
  const list = useFetch(() => shoppingService.list(), []);
  const suggestions = useFetch(() => shoppingService.suggestions(), []);

  const [form, setForm] = useState({ name: '', quantity: '', unit: 'pcs' });
  const [formError, setFormError] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [toRemove, setToRemove] = useState(null);

  const reloadAll = () => { list.reload(); suggestions.reload(); };

  // Runs one action, reports success or failure, and refreshes the lists.
  const run = async (action, successMessage) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const out = await action();
      if (successMessage) setNotice(successMessage);
      reloadAll();
      return { ok: true, out };
    } catch (err) {
      setError(getErrorMessage(err));
      return { ok: false };
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const qty = Number(form.quantity);
    if (!form.name.trim()) return setFormError('Enter the item name');
    if (form.quantity === '' || Number.isNaN(qty) || qty <= 0) return setFormError('Enter a quantity greater than 0');
    setFormError('');
    const { ok } = await run(() => shoppingService.create({ name: form.name.trim(), quantity: qty, unit: form.unit }), 'Added to your list.');
    if (ok) setForm({ name: '', quantity: '', unit: form.unit });
  };

  const addSuggestion = (s) => run(() => shoppingService.create({ name: s.name, quantity: s.suggestedQuantity, unit: s.unit }), `${s.name} added to your list.`);
  const save = async (id, body, done) => { const { ok } = await run(() => shoppingService.update(id, body), 'Item updated.'); if (ok) done(); };
  const bought = (id) => run(() => shoppingService.purchase(id, {}), 'Marked as bought.');
  const boughtToPantry = (id, body) => run(() => shoppingService.purchase(id, body), 'Bought and added to your pantry.');
  const undo = (item) => run(() => shoppingService.update(item.id, { isPurchased: false }), 'Moved back to your list.');
  const confirmRemove = async () => { await run(() => shoppingService.remove(toRemove.id), 'Item removed.'); setToRemove(null); };

  const data = list.data;
  const sugg = suggestions.data || [];

  return (
    <>
      <h1 className="page-title">Shopping list</h1>
      <p className="text-stone" style={{ maxWidth: '46rem' }}>
        Keep track of what to buy. When you have bought something, you can add it to your pantry in one step. It is only ever added once.
      </p>

      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      <ErrorMessage message={error} />
      <ErrorMessage message={list.error} onRetry={list.reload} />

      {canWrite && (
        <form onSubmit={handleAdd} noValidate className="panel p-3 mb-3">
          <h2 className="h6">Add an item</h2>
          <div className="row g-2">
            <div className="col-12 col-md-5"><label className="visually-hidden" htmlFor="shop-name">Item name</label><input id="shop-name" className="form-control" placeholder="Item name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={100} /></div>
            <div className="col-6 col-md-3"><label className="visually-hidden" htmlFor="shop-qty">Quantity</label><input id="shop-qty" type="number" step="any" min="0" className="form-control" placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} /></div>
            <div className="col-6 col-md-2"><label className="visually-hidden" htmlFor="shop-unit">Unit</label><select id="shop-unit" className="form-select" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>{UNITS.map((u) => <option key={u} value={u}>{u}</option>)}</select></div>
            <div className="col-12 col-md-2 d-grid"><button type="submit" className="btn btn-primary" disabled={busy}>Add</button></div>
          </div>
          {formError && <div className="text-danger small mt-2" role="alert">{formError}</div>}
        </form>
      )}

      {canWrite && sugg.length > 0 && (
        <section className="panel mb-3" aria-labelledby="restock-title">
          <div className="panel-head"><h2 className="h6 mb-0" id="restock-title">Running low</h2></div>
          <p className="small text-stone px-3 pt-2 mb-0">Items at or below the low-stock level you set. The amount suggested gets you back to twice that level.</p>
          <ul className="list-unstyled mb-0">
            {sugg.map((s) => (
              <li key={s.pantryItemId} className="shop-row">
                <div className="flex-grow-1 min-w-0"><span className="fw-semibold">{s.name}</span><span className="text-stone">, have {formatQty(s.quantity, s.unit)}, low at {formatQty(s.lowStockThreshold, s.unit)}</span></div>
                <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => addSuggestion(s)}>Add {formatQty(s.suggestedQuantity, s.unit)}</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {list.loading && !data && <LoadingSpinner label="Loading your list" />}

      {data && (
        <>
          <section className="panel mb-3" aria-labelledby="pending-title">
            <div className="panel-head"><h2 className="h6 mb-0" id="pending-title">To buy ({data.pending.length})</h2></div>
            {data.pending.length === 0 ? (
              <p className="text-stone p-3 mb-0">Nothing to buy right now.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {data.pending.map((item) => (
                  <ShoppingRow key={item.id} item={item} canWrite={canWrite} busy={busy} onSave={save} onBought={bought} onBoughtToPantry={boughtToPantry} onRemove={setToRemove} />
                ))}
              </ul>
            )}
          </section>

          <section className="panel" aria-labelledby="done-title">
            <div className="panel-head"><h2 className="h6 mb-0" id="done-title">Bought ({data.completed.length})</h2></div>
            {data.completed.length === 0 ? (
              <p className="text-stone p-3 mb-0">Items you buy will show up here.</p>
            ) : (
              <ul className="list-unstyled mb-0">
                {data.completed.map((item) => (
                  <li key={item.id} className="shop-row flex-wrap">
                    <div className="flex-grow-1 min-w-0">
                      <span className="fw-semibold">{item.name}</span><span className="text-stone">, {formatQty(item.quantity, item.unit)}{item.purchasedAt ? `, ${formatDate(item.purchasedAt)}` : ''}</span>
                    </div>
                    <span className={`stamp ${item.addedToPantry ? 'stamp-fresh' : 'stamp-unknown'}`}>{item.addedToPantry ? 'In your pantry' : 'Bought'}</span>
                    {canWrite && (
                      <div className="d-flex gap-2">
                        {!item.addedToPantry && <button type="button" className="btn btn-sm btn-outline-secondary" disabled={busy} onClick={() => undo(item)}>Undo</button>}
                        <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => setToRemove(item)}>Remove</button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {data && data.pending.length === 0 && data.completed.length === 0 && sugg.length === 0 && (
        <div className="mt-3"><EmptyState icon="bi-cart3" title="Your list is empty" message="Add what you need above. Items that run low in your pantry will be suggested here." /></div>
      )}

      <ConfirmDialog show={Boolean(toRemove)} danger busy={busy} title={`Remove ${toRemove?.name ?? 'this item'}?`} message="It will be taken off your shopping list. Anything already added to your pantry stays there." confirmLabel="Remove" onConfirm={confirmRemove} onCancel={() => setToRemove(null)} />
    </>
  );
}
