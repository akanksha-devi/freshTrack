import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { label } from '../utils/constants.js';
import { formatMoney, periodLabel } from '../utils/format.js';

const COLORS = { leaf: '#2f7a43', amber: '#b7791f', red: '#a8322a', stone: '#8a948c', moss: '#9cc4a4' };
const STATUS_COLORS = { fresh: COLORS.leaf, expiring_soon: COLORS.amber, expired: COLORS.red, unknown: COLORS.stone };
const axis = { fontSize: 12, fill: '#5f6b62' };

function Figure({ title, summary, children }) {
  return (
    <figure className="chart-card">
      <figcaption>
        <span className="fw-semibold">{title}</span>
        {summary && <span className="small text-stone d-block">{summary}</span>}
      </figcaption>
      <div className="chart-area">{children}</div>
    </figure>
  );
}

export function WasteCostChart({ trend, unit }) {
  const data = trend.map((p) => ({ name: periodLabel(p.period, unit), cost: p.cost, entries: p.entries }));
  const total = trend.reduce((s, p) => s + p.cost, 0);
  return (
    <Figure title={`Waste cost per ${unit}`} summary={`${formatMoney(total)} in total. Only entries with a cost are counted.`}>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e6ece3" vertical={false} />
          <XAxis dataKey="name" tick={axis} interval="preserveStartEnd" />
          <YAxis tick={axis} width={48} allowDecimals={false} />
          <Tooltip formatter={(v, n) => (n === 'cost' ? [formatMoney(v), 'Cost'] : [v, 'Entries'])} />
          <Bar dataKey="cost" name="cost" fill={COLORS.red} radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Figure>
  );
}

export function WasteCategoryChart({ byCategory }) {
  const data = byCategory.map((c) => ({ name: label(c.category), entries: c.entries, cost: c.cost }));
  return (
    <Figure title="Waste by category" summary="Number of waste entries. Quantities are not added up because units differ.">
      <ResponsiveContainer width="100%" height={Math.max(180, data.length * 40 + 40)}>
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="#e6ece3" horizontal={false} />
          <XAxis type="number" tick={axis} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={axis} width={96} />
          <Tooltip formatter={(v, n) => (n === 'entries' ? [v, 'Entries'] : [formatMoney(v), 'Cost'])} />
          <Bar dataKey="entries" name="entries" fill={COLORS.amber} radius={[0, 3, 3, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Figure>
  );
}

export function UsageChart({ trend, unit, total }) {
  const data = trend.map((p) => ({ name: periodLabel(p.period, unit), uses: p.uses }));
  return (
    <Figure title={`Items used per ${unit}`} summary={`${total} use ${total === 1 ? 'event' : 'events'} recorded.`}>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e6ece3" vertical={false} />
          <XAxis dataKey="name" tick={axis} interval="preserveStartEnd" />
          <YAxis tick={axis} width={36} allowDecimals={false} />
          <Tooltip formatter={(v) => [v, 'Uses']} />
          <Line type="monotone" dataKey="uses" stroke={COLORS.leaf} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </Figure>
  );
}

export function ActivityChart({ activity, unit }) {
  const data = activity.map((p) => ({ name: periodLabel(p.period, unit), Added: p.added, Used: p.consumed, Adjusted: p.adjusted, Wasted: p.discarded }));
  return (
    <Figure title={`Inventory changes per ${unit}`} summary="How often items were added, used, adjusted or wasted.">
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e6ece3" vertical={false} />
          <XAxis dataKey="name" tick={axis} interval="preserveStartEnd" />
          <YAxis tick={axis} width={36} allowDecimals={false} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="Added" stackId="a" fill={COLORS.leaf} />
          <Bar dataKey="Used" stackId="a" fill={COLORS.moss} />
          <Bar dataKey="Adjusted" stackId="a" fill={COLORS.stone} />
          <Bar dataKey="Wasted" stackId="a" fill={COLORS.red} />
        </BarChart>
      </ResponsiveContainer>
    </Figure>
  );
}

export function ExpiryChart({ distribution, total, alertWindowDays }) {
  return (
    <Figure title="Expiry status of your pantry now" summary={`${total} items in stock. Expiring soon means within ${alertWindowDays} days.`}>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={distribution} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#e6ece3" vertical={false} />
          <XAxis dataKey="label" tick={axis} />
          <YAxis tick={axis} width={36} allowDecimals={false} />
          <Tooltip formatter={(v) => [v, 'Items']} />
          <Bar dataKey="count" radius={[3, 3, 0, 0]}>
            {distribution.map((d) => <Cell key={d.status} fill={STATUS_COLORS[d.status]} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </Figure>
  );
}
