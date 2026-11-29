export default function SearchBar({ value, onChange, placeholder = 'Search by name' }) {
  return (
    <div className="input-group">
      <span className="input-group-text bg-white"><i className="bi bi-search" aria-hidden="true" /></span>
      <input
        type="search"
        className="form-control"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search by name"
      />
    </div>
  );
}
