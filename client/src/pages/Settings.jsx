import { useState } from 'react';
import useAuth from '../hooks/useAuth.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { getErrorMessage, getFieldErrors } from '../services/api.js';
import { DIETARY_OPTIONS } from '../utils/constants.js';

export default function Settings() {
  const { user, updateProfile } = useAuth();
  const prefs = user.preferences || {};
  const [name, setName] = useState(user.name);
  const [units, setUnits] = useState(prefs.units || 'metric');
  const [days, setDays] = useState(String(prefs.alertWindowDays ?? 3));
  const [diet, setDiet] = useState(prefs.dietaryPreferences || []);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const toggleDiet = (value) =>
    setDiet((cur) => (cur.includes(value) ? cur.filter((d) => d !== value) : [...cur, value]));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = {};
    if (name.trim().length < 2) found.name = 'Name must be at least 2 characters';
    const n = Number(days);
    if (days === '' || !Number.isInteger(n) || n < 1 || n > 14) found['preferences.alertWindowDays'] = 'Enter a whole number from 1 to 14';
    setErrors(found);
    setNotice('');
    if (Object.keys(found).length) return;

    setBusy(true);
    setServerError('');
    try {
      await updateProfile({ name: name.trim(), preferences: { units, alertWindowDays: n, dietaryPreferences: diet } });
      setNotice('Settings saved.');
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1 className="page-title">Settings</h1>
      <ErrorMessage message={serverError} />
      {notice && <div className="alert alert-success" role="status">{notice}</div>}

      <form onSubmit={handleSubmit} noValidate className="panel p-3 p-md-4" style={{ maxWidth: '40rem' }}>
        <div className="mb-3">
          <label htmlFor="name" className="form-label fw-semibold">Name</label>
          <input id="name" className={`form-control${errors.name ? ' is-invalid' : ''}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          {errors.name && <div className="invalid-feedback">{errors.name}</div>}
        </div>

        <div className="mb-3">
          <label className="form-label fw-semibold" htmlFor="alertDays">Expiry alert window (days)</label>
          <input id="alertDays" type="number" min="1" max="14" step="1" className={`form-control${errors['preferences.alertWindowDays'] ? ' is-invalid' : ''}`} value={days} onChange={(e) => setDays(e.target.value)} style={{ maxWidth: '8rem' }} />
          {errors['preferences.alertWindowDays'] ? (
            <div className="invalid-feedback">{errors['preferences.alertWindowDays']}</div>
          ) : (
            <div className="form-text">Items whose date falls within this many days are marked Expiring soon.</div>
          )}
        </div>

        <fieldset className="mb-3">
          <legend className="form-label fw-semibold fs-6">Units</legend>
          {['metric', 'imperial'].map((u) => (
            <div className="form-check form-check-inline" key={u}>
              <input className="form-check-input" type="radio" name="units" id={`units-${u}`} checked={units === u} onChange={() => setUnits(u)} />
              <label className="form-check-label" htmlFor={`units-${u}`}>{u === 'metric' ? 'Metric' : 'Imperial'}</label>
            </div>
          ))}
          <div className="form-text">Saved for the recipe features in a later phase. Quantities are not converted yet.</div>
        </fieldset>

        <fieldset className="mb-4">
          <legend className="form-label fw-semibold fs-6">Dietary preferences</legend>
          <div className="d-flex flex-wrap gap-3">
            {DIETARY_OPTIONS.map((o) => (
              <div className="form-check" key={o.value}>
                <input className="form-check-input" type="checkbox" id={`diet-${o.value}`} checked={diet.includes(o.value)} onChange={() => toggleDiet(o.value)} />
                <label className="form-check-label" htmlFor={`diet-${o.value}`}>{o.label}</label>
              </div>
            ))}
          </div>
          <div className="form-text">Used to filter recipe suggestions in a later phase.</div>
        </fieldset>

        <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </>
  );
}
