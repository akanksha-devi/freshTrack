/**
 * Analytics. All figures come from the user's own records for the active pantry (personal or household).
 * Periods are calendar weeks (Monday start) or months, in UTC. Empty periods are filled with zeros so a
 * quiet week shows as zero instead of disappearing from the chart.
 */
const PantryItem = require('../models/PantryItem');
const WasteEntry = require('../models/WasteEntry');
const InventoryEvent = require('../models/InventoryEvent');
const { statusFilter } = require('../utils/expiry');

const DAY_MS = 24 * 60 * 60 * 1000;
const round2 = (n) => Math.round(n * 100) / 100;

// ------------------------------------------------------------------ pure helpers (unit-tested)
function resolveRange({ from, to } = {}, now = new Date()) {
  const end = to ? new Date(to.getTime() + DAY_MS - 1) : now; // "to" is an inclusive day
  let start = from ? new Date(from) : new Date(end.getTime() - 90 * DAY_MS);
  const earliest = new Date(end.getTime() - 366 * DAY_MS);
  if (start < earliest) start = earliest;
  return { from: start, to: end };
}

function startOfPeriod(date, unit) {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  if (unit === 'week') d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // back to Monday
  else d.setUTCDate(1);
  return d;
}

function nextPeriod(date, unit) {
  const d = new Date(date);
  if (unit === 'week') d.setUTCDate(d.getUTCDate() + 7);
  else d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}

function periodsBetween(from, to, unit) {
  const out = [];
  for (let p = startOfPeriod(from, unit); p <= to; p = nextPeriod(p, unit)) out.push(p.toISOString());
  return out;
}

// rows: [{ period: ISO string, ...values }]. Returns one entry per period, zeros where nothing happened.
function fillPeriods(rows, range, unit, zero) {
  const byPeriod = new Map(rows.map((r) => [r.period, r]));
  return periodsBetween(range.from, range.to, unit).map((period) => ({ period, ...zero, ...(byPeriod.get(period) || {}) }));
}

function shapeWaste(facet, range, unit) {
  const t = facet.totals[0] || { entries: 0, cost: 0, withoutCost: 0 };
  return {
    unit,
    range,
    totals: { entries: t.entries, cost: round2(t.cost), entriesWithoutCost: t.withoutCost },
    trend: fillPeriods(facet.trend.map((r) => ({ period: new Date(r._id).toISOString(), entries: r.entries, cost: round2(r.cost) })), range, unit, { entries: 0, cost: 0 }),
    byCategory: facet.byCategory.map((r) => ({ category: r._id, entries: r.entries, cost: round2(r.cost) })),
    topItems: facet.topItems.map((r) => ({ name: r.name, entries: r.entries, cost: round2(r.cost) })),
    costNote: 'Cost = quantity wasted x the cost per unit saved on the item, or the amount you entered. Entries with no cost are counted separately and add nothing to the total.',
  };
}

const EVENT_TYPES = ['added', 'consumed', 'adjusted', 'discarded'];
function shapeConsumption(facet, range, unit) {
  const activityRows = new Map();
  for (const r of facet.activity) {
    const period = new Date(r._id.period).toISOString();
    if (!activityRows.has(period)) activityRows.set(period, { period });
    activityRows.get(period)[r._id.type] = r.events;
  }
  const zeros = Object.fromEntries(EVENT_TYPES.map((t) => [t, 0]));
  const activity = fillPeriods([...activityRows.values()], range, unit, zeros);
  return {
    unit,
    range,
    totalUses: facet.trend.reduce((s, r) => s + r.uses, 0),
    trend: fillPeriods(facet.trend.map((r) => ({ period: new Date(r._id).toISOString(), uses: r.uses })), range, unit, { uses: 0 }),
    activity,
    topItems: facet.topItems.map((r) => ({ name: r.name, uses: r.uses })),
  };
}

// ------------------------------------------------------------------ database queries
const bucket = (field, unit) => ({ $dateTrunc: { date: `$${field}`, unit, ...(unit === 'week' && { startOfWeek: 'monday' }) } });
const costSum = { $sum: { $ifNull: ['$estimatedCost', 0] } };

exports.wasteTrends = async (scope, query) => {
  const range = resolveRange(query);
  const [facet] = await WasteEntry.aggregate([
    { $match: { ...scope.filter, recordedAt: { $gte: range.from, $lte: range.to } } },
    {
      $facet: {
        totals: [{ $group: { _id: null, entries: { $sum: 1 }, cost: costSum, withoutCost: { $sum: { $cond: [{ $eq: [{ $type: '$estimatedCost' }, 'missing'] }, 1, 0] } } } }],
        trend: [{ $group: { _id: bucket('recordedAt', query.unit), entries: { $sum: 1 }, cost: costSum } }, { $sort: { _id: 1 } }],
        byCategory: [{ $group: { _id: { $ifNull: ['$category', 'uncategorised'] }, entries: { $sum: 1 }, cost: costSum } }, { $sort: { entries: -1 } }],
        topItems: [{ $group: { _id: { $toLower: '$itemName' }, name: { $first: '$itemName' }, entries: { $sum: 1 }, cost: costSum } }, { $sort: { entries: -1, cost: -1 } }, { $limit: 5 }],
      },
    },
  ]);
  return shapeWaste(facet, range, query.unit);
};

exports.consumption = async (scope, query) => {
  const range = resolveRange(query);
  const [facet] = await InventoryEvent.aggregate([
    { $match: { ...scope.filter, createdAt: { $gte: range.from, $lte: range.to } } },
    {
      $facet: {
        trend: [{ $match: { eventType: 'consumed' } }, { $group: { _id: bucket('createdAt', query.unit), uses: { $sum: 1 } } }, { $sort: { _id: 1 } }],
        activity: [{ $group: { _id: { period: bucket('createdAt', query.unit), type: '$eventType' }, events: { $sum: 1 } } }],
        topItems: [{ $match: { eventType: 'consumed' } }, { $group: { _id: { $toLower: '$itemName' }, name: { $first: '$itemName' }, uses: { $sum: 1 } } }, { $sort: { uses: -1 } }, { $limit: 5 }],
      },
    },
  ]);
  return shapeConsumption(facet, range, query.unit);
};

// A snapshot of what is in the pantry right now (it does not depend on the date range).
exports.expiry = async (scope, alertDays) => {
  const inStock = { ...scope.filter, quantity: { $gt: 0 } };
  const count = (status) => PantryItem.countDocuments({ ...inStock, ...statusFilter(status, alertDays) });
  const [fresh, expiringSoon, expired, unknown] = await Promise.all([count('fresh'), count('expiring_soon'), count('expired'), count('unknown')]);
  const distribution = [
    { status: 'fresh', label: 'Fresh', count: fresh },
    { status: 'expiring_soon', label: 'Expiring soon', count: expiringSoon },
    { status: 'expired', label: 'Expired', count: expired },
    { status: 'unknown', label: 'No date', count: unknown },
  ];
  return { distribution, total: fresh + expiringSoon + expired + unknown, alertWindowDays: alertDays };
};

exports.dashboard = async (scope, query, alertDays) => {
  const [waste, use, expiry] = await Promise.all([exports.wasteTrends(scope, query), exports.consumption(scope, query), exports.expiry(scope, alertDays)]);
  return {
    range: waste.range,
    wasteEntries: waste.totals.entries,
    wasteCost: waste.totals.cost,
    entriesWithoutCost: waste.totals.entriesWithoutCost,
    uses: use.totalUses,
    itemsInStock: expiry.total,
    expiringSoon: expiry.distribution.find((d) => d.status === 'expiring_soon').count,
    expired: expiry.distribution.find((d) => d.status === 'expired').count,
  };
};

exports.pure = { resolveRange, startOfPeriod, nextPeriod, periodsBetween, fillPeriods, shapeWaste, shapeConsumption };
