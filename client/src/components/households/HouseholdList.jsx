import { label } from '../../utils/constants.js';

export default function HouseholdList({ households, selectedId, activeId, onSelect }) {
  return (
    <ul className="list-unstyled mb-0">
      {households.map((h) => (
        <li key={h.id}>
          <button
            type="button"
            className={`household-item${h.id === selectedId ? ' selected' : ''}`}
            onClick={() => onSelect(h.id)}
            aria-current={h.id === selectedId ? 'true' : undefined}
          >
            <span className="d-flex flex-column text-start">
              <span className="fw-semibold">{h.name}</span>
              <span className="small text-stone">
                {label(h.myRole)}, {h.memberCount} {h.memberCount === 1 ? 'member' : 'members'}
              </span>
            </span>
            {h.id === activeId && <span className="stamp stamp-fresh ms-auto">In use</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
