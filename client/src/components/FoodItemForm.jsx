import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, LOCATIONS, UNITS, label } from '../utils/constants.js';
import { EMPTY_VALUES, buildPayload, validateItem } from '../utils/itemForm.js';

function Field({ id, labelText, error, hint, children, className = 'col-md-6' }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="form-label fw-semibold">{labelText}</label>
      {children}
      {error ? <div className="invalid-feedback d-block">{error}</div> : hint && <div className="form-text">{hint}</div>}
    </div>
  );
}

export default function FoodItemForm({ mode = 'create', initialValues, onSubmit, submitting = false, serverErrors = {}, cancelTo }) {
  const [values, setValues] = useState(initialValues || EMPTY_VALUES);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validateItem(values, mode);
    setErrors(found);
    if (Object.keys(found).length === 0) onSubmit(buildPayload(values));
  };

  const err = (name) => errors[name] || serverErrors[name];
  const cls = (name) => `form-control${err(name) ? ' is-invalid' : ''}`;
  const selCls = (name) => `form-select${err(name) ? ' is-invalid' : ''}`;

  return (
    <form onSubmit={handleSubmit} noValidate className="panel p-3 p-md-4">
      <div className="row g-3">
        <Field id="name" labelText="Item name" error={err('name')} className="col-12">
          <input id="name" name="name" className={cls('name')} value={values.name} onChange={handleChange} maxLength={100} autoComplete="off" />
        </Field>

        <Field id="category" labelText="Category" error={err('category')}>
          <select id="category" name="category" className={selCls('category')} value={values.category} onChange={handleChange}>
            <option value="">Select category</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </Field>

        <Field id="location" labelText="Stored in" error={err('location')}>
          <select id="location" name="location" className={selCls('location')} value={values.location} onChange={handleChange}>
            {LOCATIONS.map((l) => <option key={l} value={l}>{label(l)}</option>)}
          </select>
        </Field>

        <Field id="quantity" labelText="Quantity" error={err('quantity')} hint={mode === 'edit' ? 'Set to 0 for an item that is used up.' : undefined}>
          <input id="quantity" name="quantity" type="number" inputMode="decimal" step="any" min="0" className={cls('quantity')} value={values.quantity} onChange={handleChange} />
        </Field>

        <Field id="unit" labelText="Unit" error={err('unit')}>
          <select id="unit" name="unit" className={selCls('unit')} value={values.unit} onChange={handleChange}>
            <option value="">Select unit</option>
            {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
          </select>
        </Field>

        <Field id="purchaseDate" labelText="Purchase date" error={err('purchaseDate')} hint="Optional">
          <input id="purchaseDate" name="purchaseDate" type="date" className={cls('purchaseDate')} value={values.purchaseDate} onChange={handleChange} />
        </Field>

        <Field id="expiryDate" labelText="Best-before or expiry date" error={err('expiryDate')} hint="Copy the date printed on the pack. Leave empty if there is none.">
          <input id="expiryDate" name="expiryDate" type="date" className={cls('expiryDate')} value={values.expiryDate} onChange={handleChange} />
        </Field>

        <Field id="unitCost" labelText="Cost per unit (₹)" error={err('unitCost')} hint="Optional. Used later to estimate the cost of waste.">
          <input id="unitCost" name="unitCost" type="number" inputMode="decimal" step="any" min="0" className={cls('unitCost')} value={values.unitCost} onChange={handleChange} />
        </Field>

        <Field id="lowStockThreshold" labelText="Low-stock level" error={err('lowStockThreshold')} hint="Optional. You are warned when the quantity falls to this level or below.">
          <input id="lowStockThreshold" name="lowStockThreshold" type="number" inputMode="decimal" step="any" min="0" className={cls('lowStockThreshold')} value={values.lowStockThreshold} onChange={handleChange} />
        </Field>
      </div>

      <div className="d-flex gap-2 mt-4">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : mode === 'create' ? 'Add item' : 'Save changes'}
        </button>
        {cancelTo && <Link to={cancelTo} className="btn btn-outline-secondary">Cancel</Link>}
      </div>
    </form>
  );
}
