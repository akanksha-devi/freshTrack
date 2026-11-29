import { NavLink, Link } from 'react-router-dom';
import Brand from '../components/Brand.jsx';

const NAV = [
  { to: '/app/dashboard', icon: 'bi-grid', label: 'Dashboard' },
  { to: '/app/pantry', icon: 'bi-basket', label: 'Pantry' },
  { to: '/app/recipes', icon: 'bi-journal-text', label: 'Recipes', soon: true },
  { to: '/app/shopping-list', icon: 'bi-cart3', label: 'Shopping list', soon: true },
  { to: '/app/waste', icon: 'bi-trash3', label: 'Waste', soon: true },
  { to: '/app/analytics', icon: 'bi-bar-chart', label: 'Analytics', soon: true },
  { to: '/app/households', icon: 'bi-people', label: 'Households', soon: true },
  { to: '/app/settings', icon: 'bi-gear', label: 'Settings', soon: true },
];

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar${open ? ' open' : ''}`} aria-label="Main navigation">
        <Link to="/app/dashboard" className="text-decoration-none px-2 mb-4"><Brand /></Link>
        <nav className="d-flex flex-column gap-1">
          {NAV.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-link-ft${isActive ? ' active' : ''}`}>
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              <span className="flex-grow-1">{item.label}</span>
              {item.soon && <span className="soon-tag">Soon</span>}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
}
