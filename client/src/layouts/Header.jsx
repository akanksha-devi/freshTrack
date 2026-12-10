import HouseholdSelector from './HouseholdSelector.jsx';
import useHousehold from '../hooks/useHousehold.js';

export default function Header({ user, onMenu, onLogout }) {
  const { role } = useHousehold();
  return (
    <header className="topbar">
      <button type="button" className="btn btn-outline-secondary d-lg-none" onClick={onMenu} aria-label="Open navigation menu">
        <i className="bi bi-list" aria-hidden="true" />
      </button>
      <HouseholdSelector />
      {role === 'viewer' && <span className="stamp stamp-unknown">View only</span>}
      <div className="ms-auto d-flex align-items-center gap-3">
        <span className="d-none d-sm-inline text-stone">{user.name}</span>
        <span className="avatar" aria-hidden="true">{user.name.charAt(0).toUpperCase()}</span>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={onLogout}>
          <i className="bi bi-box-arrow-right me-1" aria-hidden="true" />
          Log out
        </button>
      </div>
    </header>
  );
}
