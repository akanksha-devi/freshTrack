import { formatQty } from '../utils/format.js';

function Status({ line }) {
  if (line.status === 'missing') return <span className={`stamp ${line.optional ? 'stamp-unknown' : 'stamp-expired'}`}>{line.optional ? 'Not in pantry' : 'Missing'}</span>;
  if (line.status === 'partial') return <span className="stamp stamp-soon">Have some</span>;
  if (line.unitMismatch) return <span className="stamp stamp-unknown">Have it</span>;
  return <span className="stamp stamp-fresh">Have enough</span>;
}

function detail(line) {
  if (line.status === 'partial') return `You have ${formatQty(line.available.quantity, line.available.unit)} of ${formatQty(line.required.quantity, line.required.unit)}`;
  if (line.status === 'full' && line.unitMismatch) {
    const have = line.items.map((i) => formatQty(i.quantity, i.unit)).join(', ');
    return `You have ${have}. The amounts use different units, so they can't be compared.`;
  }
  if (line.items.length) return `From ${line.items.map((i) => i.name).join(', ')}`;
  return '';
}

export default function IngredientMatchList({ ingredients }) {
  return (
    <ul className="list-unstyled mb-0">
      {ingredients.map((line) => (
        <li key={line.name} className="ingredient-row">
          <div className="flex-grow-1 min-w-0">
            <div className="fw-semibold">
              {line.name}
              <span className="text-stone fw-normal">
                {line.required ? `, ${formatQty(line.required.quantity, line.required.unit)}` : ', to taste'}
                {line.optional && line.required ? ' (optional)' : ''}
              </span>
            </div>
            {detail(line) && <div className="small text-stone">{detail(line)}</div>}
          </div>
          <Status line={line} />
        </li>
      ))}
    </ul>
  );
}
