import { useLocation, useNavigate } from 'react-router-dom';
import useHousehold from '../hooks/useHousehold.js';

// Items from one pantry don't exist in another, so item-level pages return to the list on switch.
const ITEM_PAGE = /^\/app\/pantry\/(?!new(\/|$))[^/]+/;

export default function HouseholdSelector() {
  const { households, activeId, setActive } = useHousehold();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const handleChange = (e) => {
    setActive(e.target.value || null);
    if (ITEM_PAGE.test(pathname)) navigate('/app/pantry');
  };

  return (
    <div>
      <label htmlFor="active-pantry" className="visually-hidden">Active pantry</label>
      <select id="active-pantry" className="form-select form-select-sm scope-select" value={households.some((h) => h.id === activeId) ? activeId : ''} onChange={handleChange}>
        <option value="">Personal pantry</option>
        {households.map((h) => (
          <option key={h.id} value={h.id}>{h.name}</option>
        ))}
      </select>
    </div>
  );
}
