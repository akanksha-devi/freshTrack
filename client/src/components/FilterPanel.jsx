import { CATEGORIES, LOCATIONS, STATUS_OPTIONS, SORT_OPTIONS, label } from '../utils/constants.js';

// Controlled filter row. It only reports changes; the page decides how to store them (URL params).
export default function FilterPanel({ filters, onChange, onReset, canReset }) {
  const select = (name, value, placeholder, options) => (
    <select className="form-select" aria-label={placeholder} value={value} onChange={(e) => onChange({ [name]: e.target.value })}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? label(o)}</option>
      ))}
    </select>
  );

  return (
    <div className="row g-2 align-items-center">
      <div className="col-6 col-md-3 col-xl">{select('category', filters.category, 'All categories', CATEGORIES)}</div>
      <div className="col-6 col-md-3 col-xl">{select('location', filters.location, 'All locations', LOCATIONS)}</div>
      <div className="col-6 col-md-3 col-xl">{select('status', filters.status, 'Any expiry status', STATUS_OPTIONS)}</div>
      <div className="col-6 col-md-3 col-xl">
        <select className="form-select" aria-label="Sort by" value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })}>
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>Sort: {o.label}</option>
          ))}
        </select>
      </div>
      <div className="col-auto d-flex gap-2">
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => onChange({ order: filters.order === 'asc' ? 'desc' : 'asc' })}
          aria-label={`Sort order: ${filters.order === 'asc' ? 'ascending' : 'descending'}. Click to reverse.`}
          title={filters.order === 'asc' ? 'Ascending' : 'Descending'}
        >
          <i className={`bi ${filters.order === 'asc' ? 'bi-sort-up' : 'bi-sort-down'}`} aria-hidden="true" />
        </button>
        {canReset && (
          <button type="button" className="btn btn-link text-decoration-none" onClick={onReset}>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
