import { useState } from 'react';
import { CATEGORIES, LOCATIONS, UNITS, label } from '../utils/constants.js';
import { formatQty } from '../utils/format.js';

// One pending shopping item. Can be edited, marked bought, or bought and added straight to the pantry.
export default function ShoppingRow({ item, canWrite, busy, onSave, onBought, onBoughtToPantry, onRemove }) {
  const [mode, setMode] = useState('view'); // view | edit | pantry
  const [edit, setEdit] = useState({ name: item.name, quantity: String(item.quantity), unit: item.unit });
  const [buy, setBuy] = useState({ category: '', location: 'pantry', expiryDate: '', unitCost: '' });
  const [error, setError] = useState('');

  const saveEdit = (e) => {
    e.preventDefault();
    const qty = Number(edit.quantity);
    if (!edit.name.trim()) return setError('Enter a name');
    if (edit.quantity === '' || Number.isNaN(qty) || qty <= 0) return setError('Enter a quantity greater than 0');
    setError('');
    onSave(item.id, { name: edit.name.trim(), quantity: qty, unit: edit.unit }, () => setMode('view'));
  };

  const confirmBuy = (e) => {
    e.preventDefault();
    if (!buy.category) return setError('Choose a category to add it to your pantry');
    setError('');
    onBoughtToPantry(item.id, {
      addToPantry: true, category: buy.category, location: buy.location,
      expiryDate: buy.expiryDate || null, unitCost: buy.unitCost === '' ? null : Number(buy.unitCost),
    });
  };

  if (mode === 'edit') {
    return (
      <li className="shop-row">
        <form onSubmit={saveEdit} noValidate className="row g-2 flex-grow-1">
          <div className="col-12 col-md-5"><label className="visually-hidden" htmlFor={`n-${item.id}`}>Name</label><input id={`n-${item.id}`} className="form-control" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={100} /></div>
          <div className="col-6 col-md-3"><label className="visually-hidden" htmlFor={`q-${item.id}`}>Quantity</label><input id={`q-${item.id}`} type="number" step="any" min="0" className="form-control" value={edit.quantity} onChange={(e) => setEdit({ ...edit, quantity: e.target.value })} /></div>
          <div className="col-6 col-md-2"><label className="visually-hidden" htmlFor={`u-${item.id}`}>Unit</label><select id={`u-${item.id}`} className="form-select" value={edit.unit} onChange={(e) => setEdit({ ...edit, unit: e.target.value })}>{UNITS.map((u) => <option key={u} value={u}>{u}</option>)}</select></div>
          <div className="col-12 col-md-2 d-flex gap-2"><button type="submit" className="btn btn-primary" disabled={busy}>Save</button><button type="button" className="btn btn-outline-secondary" onClick={() => { setMode('view'); setError(''); }}>Cancel</button></div>
          {error && <div className="col-12 text-danger small" role="alert">{error}</div>}
        </form>
      </li>
    );
  }

  return (
    <li className="shop-row flex-wrap">
      <div className="flex-grow-1 min-w-0">
        <span className="fw-semibold">{item.name}</span>
        <span className="text-stone">, {formatQty(item.quantity, item.unit)}</span>
      </div>
      {canWrite && mode === 'view' && (
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-sm btn-primary" disabled={busy} onClick={() => onBought(item.id)}>Bought</button>
          <button type="button" className="btn btn-sm btn-outline-primary" disabled={busy} onClick={() => setMode('pantry')}>Bought, add to pantry</button>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setMode('edit')}>Edit</button>
          <button type="button" className="btn btn-sm btn-outline-danger" disabled={busy} onClick={() => onRemove(item)}>Remove</button>
        </div>
      )}
      {mode === 'pantry' && (
        <form onSubmit={confirmBuy} noValidate className="w-100 row g-2 mt-1">
          <div className="col-6 col-md-3">
            <label className="form-label small mb-1" htmlFor={`c-${item.id}`}>Category</label>
            <select id={`c-${item.id}`} className="form-select form-select-sm" value={buy.category} onChange={(e) => setBuy({ ...buy, category: e.target.value })}>
              <option value="">Select</option>{CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3">
            <label className="form-label small mb-1" htmlFor={`l-${item.id}`}>Stored in</label>
            <select id={`l-${item.id}`} className="form-select form-select-sm" value={buy.location} onChange={(e) => setBuy({ ...buy, location: e.target.value })}>
              {LOCATIONS.map((l) => <option key={l} value={l}>{label(l)}</option>)}
            </select>
          </div>
          <div className="col-6 col-md-3"><label className="form-label small mb-1" htmlFor={`e-${item.id}`}>Expiry date</label><input id={`e-${item.id}`} type="date" className="form-control form-control-sm" value={buy.expiryDate} onChange={(e) => setBuy({ ...buy, expiryDate: e.target.value })} /></div>
          <div className="col-6 col-md-3"><label className="form-label small mb-1" htmlFor={`k-${item.id}`}>Cost per unit (₹)</label><input id={`k-${item.id}`} type="number" step="any" min="0" className="form-control form-control-sm" value={buy.unitCost} onChange={(e) => setBuy({ ...buy, unitCost: e.target.value })} /></div>
          {error && <div className="col-12 text-danger small" role="alert">{error}</div>}
          <div className="col-12 d-flex gap-2">
            <button type="submit" className="btn btn-sm btn-primary" disabled={busy}>Add to pantry</button>
            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => { setMode('view'); setError(''); }}>Cancel</button>
          </div>
        </form>
      )}
    </li>
  );
}
