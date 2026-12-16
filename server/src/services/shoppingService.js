const PantryItem = require('../models/PantryItem');
const InventoryEvent = require('../models/InventoryEvent');
const ShoppingItem = require('../models/ShoppingItem');
const ApiError = require('../utils/ApiError');
const { runInTransaction } = require('../utils/transaction');
const { escapeRegex, clean } = require('../utils/helpers');

const round2 = (n) => Math.round(n * 100) / 100;
const sessionOpts = (s) => (s ? { session: s } : {});
const notFound = () => new ApiError(404, 'Shopping item not found');

const toItem = (i) => ({
  id: i._id, name: i.name, quantity: i.quantity, unit: i.unit, isPurchased: i.isPurchased,
  purchasedAt: i.purchasedAt || null, addedToPantry: Boolean(i.addedToPantry), createdAt: i.createdAt,
});

/**
 * Pure: low-stock pantry items that are not already on the pending list, with how much to buy.
 * Suggested amount = enough to get back to twice the low-stock level (never less than the level itself).
 */
function buildSuggestions(lowItems, pending) {
  const onList = new Set(pending.map((p) => `${p.name.trim().toLowerCase()}|${p.unit}`));
  return lowItems
    .filter((i) => !onList.has(`${i.name.trim().toLowerCase()}|${i.unit}`))
    .map((i) => ({
      pantryItemId: String(i._id), name: i.name, unit: i.unit, quantity: i.quantity, lowStockThreshold: i.lowStockThreshold,
      suggestedQuantity: round2(Math.max(i.lowStockThreshold * 2 - i.quantity, i.lowStockThreshold, 0.01)),
    }))
    .sort((a, b) => a.quantity / a.lowStockThreshold - b.quantity / b.lowStockThreshold || a.name.localeCompare(b.name));
}

exports.list = async (scope) => {
  const rows = await ShoppingItem.find(scope.filter).sort({ createdAt: -1 }).lean();
  return {
    pending: rows.filter((r) => !r.isPurchased).map(toItem),
    completed: rows.filter((r) => r.isPurchased).sort((a, b) => new Date(b.purchasedAt || 0) - new Date(a.purchasedAt || 0)).slice(0, 50).map(toItem),
  };
};

exports.suggestions = async (scope) => {
  const [low, pending] = await Promise.all([
    PantryItem.find({ ...scope.filter, lowStockThreshold: { $ne: null }, $expr: { $lte: ['$quantity', '$lowStockThreshold'] } }).lean(),
    ShoppingItem.find({ ...scope.filter, isPurchased: false }).lean(),
  ]);
  return buildSuggestions(low, pending);
};

exports.create = async (scope, user, body) => {
  const dup = await ShoppingItem.exists({ ...scope.filter, isPurchased: false, unit: body.unit, name: { $regex: `^${escapeRegex(body.name)}$`, $options: 'i' } });
  if (dup) throw new ApiError(409, `${body.name} is already on your list`);
  const item = await ShoppingItem.create({ ...body, ...scope.assign, createdBy: user._id });
  return toItem(item);
};

exports.update = async (scope, id, body) => {
  const item = await ShoppingItem.findOne({ _id: id, ...scope.filter });
  if (!item) throw notFound();
  if (body.isPurchased === false && item.addedToPantry) throw new ApiError(409, 'This item was already added to your pantry, so it cannot be moved back');
  for (const key of ['name', 'quantity', 'unit']) if (body[key] !== undefined) item[key] = body[key];
  if (body.isPurchased !== undefined) {
    item.isPurchased = body.isPurchased;
    item.purchasedAt = body.isPurchased ? item.purchasedAt || new Date() : undefined;
  }
  await item.save();
  return toItem(item);
};

exports.remove = async (scope, id) => {
  const res = await ShoppingItem.findOneAndDelete({ _id: id, ...scope.filter });
  if (!res) throw notFound();
};

/**
 * Mark as bought, and optionally add to the pantry. Adding is guarded by ONE conditional update on the
 * `addedToPantry` flag, so pressing the button twice (or two people at once) can never create the item twice.
 */
exports.purchase = async (scope, user, id, body) => {
  if (!body.addToPantry) {
    // Only an item that is still pending changes; an item already bought is simply returned (pressing twice is harmless).
    let item = await ShoppingItem.findOneAndUpdate(
      { _id: id, ...scope.filter, isPurchased: false },
      { $set: { isPurchased: true, purchasedAt: new Date() } },
      { new: true }
    );
    if (!item) item = await ShoppingItem.findOne({ _id: id, ...scope.filter });
    if (!item) throw notFound();
    return { item: toItem(item), pantryItemId: null };
  }

  return runInTransaction(async (session) => {
    const opts = sessionOpts(session);
    const now = new Date();
    const item = await ShoppingItem.findOneAndUpdate(
      { _id: id, ...scope.filter, addedToPantry: false },
      { $set: { isPurchased: true, purchasedAt: now, addedToPantry: true } },
      { new: true, ...opts }
    );
    if (!item) {
      if (!(await ShoppingItem.exists({ _id: id, ...scope.filter }))) throw notFound();
      throw new ApiError(409, 'This item was already added to your pantry');
    }
    const [pantryItem] = await PantryItem.create(
      [{
        ...clean({ name: item.name, category: body.category, quantity: item.quantity, unit: item.unit, location: body.location, expiryDate: body.expiryDate, unitCost: body.unitCost }),
        purchaseDate: now, ...scope.assign, createdBy: user._id,
      }],
      opts
    );
    await InventoryEvent.create(
      [{ pantryItemId: pantryItem._id, itemName: pantryItem.name, eventType: 'added', quantity: pantryItem.quantity, quantityAfter: pantryItem.quantity, unit: pantryItem.unit, note: 'Bought from the shopping list', ...scope.assign, performedBy: user._id }],
      opts
    );
    return { item: toItem(item), pantryItemId: pantryItem._id };
  });
};

exports.buildSuggestions = buildSuggestions;
