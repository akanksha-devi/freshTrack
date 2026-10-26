const PantryItem = require('../models/PantryItem');
const InventoryEvent = require('../models/InventoryEvent');
const ApiError = require('../utils/ApiError');
const { runInTransaction } = require('../utils/transaction');
const { getExpiryStatus, daysUntil, statusFilter, startOfUTCDay, MS_DAY } = require('../utils/expiry');
const { escapeRegex, clean } = require('../utils/helpers');

const OPTIONAL_FIELDS = ['purchaseDate', 'expiryDate', 'unitCost', 'lowStockThreshold'];
const notFound = () => new ApiError(404, 'Pantry item not found');
const sessionOpts = (s) => (s ? { session: s } : {});

// Adds computed fields. `expiryStatus` is derived from dates on every read.
function serialize(raw, alertDays) {
  const { _id, __v, noDate, ...rest } = raw;
  return {
    id: _id,
    ...rest,
    expiryStatus: raw.quantity > 0 ? getExpiryStatus(raw.expiryDate, alertDays) : 'depleted',
    daysUntilExpiry: raw.expiryDate ? daysUntil(raw.expiryDate) : null,
  };
}

const eventDoc = (scope, user, item, eventType, quantity, note) => ({
  pantryItemId: item._id,
  itemName: item.name,
  eventType,
  quantity,
  quantityAfter: item.quantity,
  unit: item.unit,
  note,
  ...scope.assign,
  performedBy: user._id,
});

async function findScoped(scope, id, session) {
  const q = PantryItem.findOne({ _id: id, ...scope.filter }); // scope filter => no cross-user / cross-household access
  if (session) q.session(session);
  const item = await q;
  if (!item) throw notFound();
  return item;
}

exports.listItems = async (scope, query, alertDays) => {
  const { search, category, location, status, sort, order, page, limit } = query;
  const match = { ...scope.filter };
  if (search) match.name = { $regex: escapeRegex(search), $options: 'i' };
  if (category) match.category = category;
  if (location) match.location = location;
  if (status) Object.assign(match, { quantity: { $gt: 0 } }, statusFilter(status, alertDays));

  const dir = order === 'desc' ? -1 : 1;
  const pipeline = [{ $match: match }];
  let sortStage;
  if (sort === 'expiryDate') {
    // Items without a date always sort last, whichever direction is chosen.
    pipeline.push({ $addFields: { noDate: { $cond: [{ $eq: [{ $type: '$expiryDate' }, 'date'] }, 0, 1] } } });
    sortStage = { noDate: 1, expiryDate: dir, name: 1 };
  } else {
    sortStage = { [sort]: dir, _id: 1 };
  }
  pipeline.push({ $sort: sortStage }, { $skip: (page - 1) * limit }, { $limit: limit });

  const [rows, total] = await Promise.all([PantryItem.aggregate(pipeline), PantryItem.countDocuments(match)]);
  return {
    items: rows.map((r) => serialize(r, alertDays)),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
};

exports.getItem = async (scope, id, alertDays) => {
  const item = await findScoped(scope, id);
  return serialize(item.toObject(), alertDays);
};

exports.createItem = async (scope, user, data, alertDays) => {
  const item = await runInTransaction(async (session) => {
    const opts = sessionOpts(session);
    const [created] = await PantryItem.create([{ ...clean(data), ...scope.assign, createdBy: user._id }], opts);
    await InventoryEvent.create([eventDoc(scope, user, created, 'added', created.quantity)], opts);
    return created;
  });
  return serialize(item.toObject(), alertDays);
};

// Shared by PUT (replace: true) and PATCH. Saving through the document re-runs schema validators.
exports.updateItem = async (scope, user, id, data, { replace }, alertDays) => {
  const item = await runInTransaction(async (session) => {
    const opts = sessionOpts(session);
    const doc = await findScoped(scope, id, session);
    const before = doc.quantity;

    for (const [key, value] of Object.entries(data)) doc.set(key, value === null ? undefined : value);
    if (replace) for (const f of OPTIONAL_FIELDS) if (data[f] == null) doc.set(f, undefined);

    await doc.save(opts);
    if (doc.quantity !== before) {
      await InventoryEvent.create(
        [eventDoc(scope, user, doc, 'adjusted', Math.abs(doc.quantity - before), `Quantity changed from ${before} to ${doc.quantity}`)],
        opts
      );
    }
    return doc;
  });
  return serialize(item.toObject(), alertDays);
};

// History (events, later waste entries) is intentionally kept so analytics survive deletion.
exports.deleteItem = async (scope, id) => {
  const deleted = await PantryItem.findOneAndDelete({ _id: id, ...scope.filter });
  if (!deleted) throw notFound();
};

/**
 * Consume: the conditional update (`quantity >= requested`) and $inc are ONE atomic operation,
 * so two concurrent requests can never push the quantity below zero, even without transactions.
 */
exports.consumeItem = async (scope, user, id, { quantity, note }, alertDays) => {
  const item = await runInTransaction(async (session) => {
    const opts = sessionOpts(session);
    const updated = await PantryItem.findOneAndUpdate(
      { _id: id, ...scope.filter, quantity: { $gte: quantity } },
      { $inc: { quantity: -quantity } },
      { new: true, ...opts }
    );
    if (!updated) {
      const exists = await PantryItem.exists({ _id: id, ...scope.filter });
      if (!exists) throw notFound();
      throw new ApiError(409, 'Cannot consume more than the available quantity');
    }
    await InventoryEvent.create([eventDoc(scope, user, updated, 'consumed', quantity, note)], opts);
    return updated;
  });
  return serialize(item.toObject(), alertDays);
};

exports.expiring = async (scope, { days, includeExpired }, alertDays) => {
  const window = days ?? alertDays;
  const today = startOfUTCDay();
  const limit = new Date(today.getTime() + window * MS_DAY);
  const range = includeExpired === 'true' ? { $lte: limit } : { $gte: today, $lte: limit };
  const rows = await PantryItem.find({ ...scope.filter, quantity: { $gt: 0 }, expiryDate: range })
    .sort({ expiryDate: 1, name: 1 })
    .limit(50)
    .lean();
  return rows.map((r) => serialize(r, alertDays));
};

exports.summary = async (scope, alertDays) => {
  const inStock = { ...scope.filter, quantity: { $gt: 0 } };
  const count = (extra) => PantryItem.countDocuments({ ...inStock, ...extra });
  const [totalItems, expired, expiringSoon, fresh, unknownDate, depleted, lowStock] = await Promise.all([
    count({}),
    count(statusFilter('expired', alertDays)),
    count(statusFilter('expiring_soon', alertDays)),
    count(statusFilter('fresh', alertDays)),
    count(statusFilter('unknown', alertDays)),
    PantryItem.countDocuments({ ...scope.filter, quantity: 0 }),
    PantryItem.countDocuments({ ...scope.filter, lowStockThreshold: { $ne: null }, $expr: { $lte: ['$quantity', '$lowStockThreshold'] } }),
  ]);
  return { totalItems, expired, expiringSoon, fresh, unknownDate, depleted, lowStock, alertWindowDays: alertDays };
};
