const PantryItem = require('../models/PantryItem');
const InventoryEvent = require('../models/InventoryEvent');
const WasteEntry = require('../models/WasteEntry');
const ApiError = require('../utils/ApiError');
const { runInTransaction } = require('../utils/transaction');
const { clean } = require('../utils/helpers');

const round2 = (n) => Math.round(n * 100) / 100;
const sessionOpts = (s) => (s ? { session: s } : {});
const DAY_MS = 24 * 60 * 60 * 1000;

// "to" is an inclusive day: a date-only value means the end of that day.
function dateRange(field, { from, to }, fallbackDays) {
  const range = {};
  if (from) range.$gte = from;
  else if (fallbackDays) range.$gte = new Date(Date.now() - fallbackDays * DAY_MS);
  if (to) range.$lte = new Date(to.getTime() + DAY_MS - 1);
  return Object.keys(range).length ? { [field]: range } : {};
}

const toEntry = (e) => ({
  id: e._id, pantryItemId: e.pantryItemId || null, itemName: e.itemName, category: e.category || null, quantity: e.quantity,
  unit: e.unit, reason: e.reason, estimatedCost: e.estimatedCost ?? null, recordedAt: e.recordedAt,
});

/**
 * Recording waste against a pantry item reduces its stock with ONE conditional update (so it can't go
 * below zero), then writes the waste entry and an inventory event, all in one transaction where supported.
 * Cost = quantity x the item's saved cost per unit, unless the user typed a cost. No cost known = left empty.
 */
exports.record = async (scope, user, body) => {
  return runInTransaction(async (session) => {
    const opts = sessionOpts(session);
    let data;

    if (body.pantryItemId) {
      const item = await PantryItem.findOneAndUpdate(
        { _id: body.pantryItemId, ...scope.filter, quantity: { $gte: body.quantity } },
        { $inc: { quantity: -body.quantity } },
        { new: true, ...opts }
      );
      if (!item) {
        const exists = await PantryItem.exists({ _id: body.pantryItemId, ...scope.filter });
        if (!exists) throw new ApiError(404, 'Pantry item not found');
        throw new ApiError(409, 'Cannot discard more than the available quantity');
      }
      const cost = body.estimatedCost ?? (item.unitCost != null ? round2(body.quantity * item.unitCost) : undefined);
      data = { pantryItemId: item._id, itemName: item.name, category: item.category, quantity: body.quantity, unit: item.unit, estimatedCost: cost };
      await InventoryEvent.create(
        [{
          pantryItemId: item._id, itemName: item.name, eventType: 'discarded', quantity: body.quantity, quantityAfter: item.quantity,
          unit: item.unit, note: `Wasted: ${body.reason}`, ...scope.assign, performedBy: user._id,
        }],
        opts
      );
    } else {
      data = { itemName: body.itemName, category: body.category, quantity: body.quantity, unit: body.unit, estimatedCost: body.estimatedCost };
    }

    const [entry] = await WasteEntry.create(
      [{ ...clean(data), reason: body.reason, recordedBy: user._id, recordedAt: body.recordedAt || new Date(), ...scope.assign }],
      opts
    );
    return toEntry(entry);
  });
};

exports.list = async (scope, q) => {
  const filter = { ...scope.filter, ...dateRange('recordedAt', q) };
  if (q.reason) filter.reason = q.reason;
  const [rows, total] = await Promise.all([
    WasteEntry.find(filter).sort({ recordedAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).lean(),
    WasteEntry.countDocuments(filter),
  ]);
  return { entries: rows.map(toEntry), meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) || 1 } };
};

exports.summary = async (scope, q) => {
  const match = { ...scope.filter, ...dateRange('recordedAt', q, 30) }; // default: the last 30 days
  const cost = { $sum: { $ifNull: ['$estimatedCost', 0] } };
  const [r] = await WasteEntry.aggregate([
    { $match: match },
    {
      $facet: {
        totals: [{ $group: { _id: null, entries: { $sum: 1 }, totalCost: cost, withoutCost: { $sum: { $cond: [{ $eq: [{ $type: '$estimatedCost' }, 'missing'] }, 1, 0] } } } }],
        byReason: [{ $group: { _id: '$reason', count: { $sum: 1 }, cost } }, { $sort: { count: -1 } }],
        byCategory: [{ $group: { _id: { $ifNull: ['$category', 'uncategorised'] }, count: { $sum: 1 }, cost } }, { $sort: { count: -1 } }],
        topItems: [
          { $group: { _id: { $toLower: '$itemName' }, name: { $first: '$itemName' }, count: { $sum: 1 }, cost } },
          { $sort: { count: -1, cost: -1 } }, { $limit: 5 },
        ],
      },
    },
  ]);
  const t = r.totals[0] || { entries: 0, totalCost: 0, withoutCost: 0 };
  return {
    entries: t.entries,
    totalCost: round2(t.totalCost),
    entriesWithoutCost: t.withoutCost,
    byReason: r.byReason.map((x) => ({ reason: x._id, count: x.count, cost: round2(x.cost) })),
    byCategory: r.byCategory.map((x) => ({ category: x._id, count: x.count, cost: round2(x.cost) })),
    topItems: r.topItems.map((x) => ({ name: x.name, count: x.count, cost: round2(x.cost) })),
    range: { from: match.recordedAt?.$gte || null, to: match.recordedAt?.$lte || null },
    costNote: 'Cost = quantity wasted x the cost per unit saved on the item, or the amount you entered. Entries with no cost are counted separately and add nothing to the total.',
  };
};

exports.history = async (scope, q) => {
  const filter = { ...scope.filter, ...dateRange('createdAt', q) };
  if (q.eventType) filter.eventType = q.eventType;
  const [rows, total] = await Promise.all([
    InventoryEvent.find(filter).sort({ createdAt: -1 }).skip((q.page - 1) * q.limit).limit(q.limit).populate('performedBy', 'name').lean(),
    InventoryEvent.countDocuments(filter),
  ]);
  return {
    events: rows.map((e) => ({
      id: e._id, itemName: e.itemName, eventType: e.eventType, quantity: e.quantity, quantityAfter: e.quantityAfter ?? null,
      unit: e.unit, note: e.note || null, createdAt: e.createdAt, performedBy: e.performedBy?.name || 'Unknown',
    })),
    meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) || 1 },
  };
};
