import { useState } from 'react';
import { CATEGORIES, UNITS, WASTE_REASONS, label } from '../utils/constants.js';
import { formatQty } from '../utils/format.js';

const EMPTY = { itemId: '', itemName: '', unit: '', category: '', quantity: '', reason: 'expired', estimatedCost: '', recordedAt: '' };

// items: pantry items still in stock. Choosing one reduces its stock; choosing "not in my pantry" only records the waste.
export default function WasteEntryForm({ items, onSubmit, submitting, serverErrors = {} }) {
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const chosen = items.find((i) => i.id === v.itemId);

  const change = (e) => {
    const { name, value } = e.target;
    setV((cur) => ({ ...cur, [name]: value }));
    setErrors((cur) => ({ ...cur, [name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = {};
    const qty = Number(v.quantity);
    if (v.quantity === '' || Number.isNaN(qty) || qty <= 0) found.quantity = 'Enter a quantity greater than 0';
    else if (chosen && qty > chosen.quantity) found.quantity = `You only have ${formatQty(chosen.quantity, chosen.unit)}`;
    if (!chosen) {
      if (!v.itemName.trim()) found.itemName = 'Choose an item or enter a name';
      if (!v.unit) found.unit = 'Choose a unit';
    }
    if (v.estimatedCost !== '' && (Number.isNaN(Number(v.estimatedCost)) || Number(v.estimatedCost) < 0)) found.estimatedCost = 'Enter 0 or more';
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = { quantity: qty, reason: v.reason };
    if (chosen) payload.pantryItemId = chosen.id;
    else Object.assign(payload, { itemName: v.itemName.trim(), unit: v.unit, ...(v.category && { category: v.category }) });
    if (v.estimatedCost !== '') payload.estimatedCost = Number(v.estimatedCost);
    if (v.recordedAt) payload.recordedAt = v.recordedAt;
    onSubmit(payload, () => setV(EMPTY));
  };

  const err = (n) => errors[n] || serverErrors[n];
  const cls = (n, base = 'form-control') => `${base}${err(n) ? ' is-invalid' : ''}`;
  const unit = chosen ? chosen.unit : v.unit;

  return (
    <form onSubmit={handleSubmit} noValidate className="panel p-3 p-md-4">
      <h2 className="h5">Record wasted food</h2>
      <div className="row g-3">
        <div className="col-12">
          <label htmlFor="itemId" className="form-label fw-semibold">Item</label>
          <select id="itemId" name="itemId" className="form-select" value={v.itemId} onChange={change}>
            <option value="">Not in my pantry (type a name)</option>
            {items.map((i) => <option key={i.id} value={i.id}>{i.name}, {formatQty(i.quantity, i.unit)} left</option>)}
          </select>
          <div className="form-text">{chosen ? 'The amount you record is taken out of this item.' : 'Nothing is removed from your pantry.'}</div>
        </div>

        {!chosen && (
          <>
            <div className="col-md-6">
              <label htmlFor="itemName" className="form-label fw-semibold">Name</label>
              <input id="itemName" name="itemName" className={cls('itemName')} value={v.itemName} onChange={change} maxLength={100} />
              {err('itemName') && <div className="invalid-feedback d-block">{err('itemName')}</div>}
            </div>
            <div className="col-md-6">
              <label htmlFor="category" className="form-label fw-semibold">Category</label>
              <select id="category" name="category" className="form-select" value={v.category} onChange={change}>
                <option value="">Optional</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
              </select>
            </div>
          </>
        )}

        <div className="col-md-6">
          <label htmlFor="quantity" className="form-label fw-semibold">Quantity{unit ? ` (${unit})` : ''}</label>
          <input id="quantity" name="quantity" type="number" inputMode="decimal" step="any" min="0" className={cls('quantity')} value={v.quantity} onChange={change} />
          {err('quantity') && <div className="invalid-feedback d-block">{err('quantity')}</div>}
        </div>

        {!chosen && (
          <div className="col-md-6">
            <label htmlFor="unit" className="form-label fw-semibold">Unit</label>
            <select id="unit" name="unit" className={cls('unit', 'form-select')} value={v.unit} onChange={change}>
              <option value="">Select unit</option>
              {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
            </select>
            {err('unit') && <div className="invalid-feedback d-block">{err('unit')}</div>}
          </div>
        )}

        <div className="col-md-6">
          <label htmlFor="reason" className="form-label fw-semibold">Reason</label>
          <select id="reason" name="reason" className="form-select" value={v.reason} onChange={change}>
            {WASTE_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>

        <div className="col-md-6">
          <label htmlFor="estimatedCost" className="form-label fw-semibold">Estimated cost (₹)</label>
          <input id="estimatedCost" name="estimatedCost" type="number" inputMode="decimal" step="any" min="0" className={cls('estimatedCost')} value={v.estimatedCost} onChange={change} />
          {err('estimatedCost') ? <div className="invalid-feedback d-block">{err('estimatedCost')}</div>
            : <div className="form-text">Optional. If the item has a cost per unit saved, it is worked out for you.</div>}
        </div>

        <div className="col-md-6">
          <label htmlFor="recordedAt" className="form-label fw-semibold">Date</label>
          <input id="recordedAt" name="recordedAt" type="date" className={cls('recordedAt')} value={v.recordedAt} onChange={change} />
          {err('recordedAt') ? <div className="invalid-feedback d-block">{err('recordedAt')}</div> : <div className="form-text">Leave empty for now.</div>}
        </div>
      </div>
      <button type="submit" className="btn btn-primary mt-3" disabled={submitting}>{submitting ? 'Saving…' : 'Record waste'}</button>
    </form>
  );
}
