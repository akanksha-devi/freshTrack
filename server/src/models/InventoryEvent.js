const { Schema, model } = require('mongoose');
const scopePlugin = require('./plugins/scopePlugin');
const { UNITS, EVENT_TYPES } = require('../utils/constants');

// Append-only history. itemName is denormalised so analytics survive item deletion.
const inventoryEventSchema = new Schema(
  {
    pantryItemId: { type: Schema.Types.ObjectId, ref: 'PantryItem', required: true },
    itemName: { type: String, required: true },
    eventType: { type: String, enum: EVENT_TYPES, required: true },
    quantity: { type: Number, required: true, min: 0 }, // magnitude of the change
    quantityAfter: { type: Number, min: 0 },
    unit: { type: String, enum: UNITS, required: true },
    note: { type: String, maxlength: 300 },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

inventoryEventSchema.plugin(scopePlugin);
inventoryEventSchema.index({ ownerId: 1, createdAt: -1 });
inventoryEventSchema.index({ householdId: 1, createdAt: -1 });
inventoryEventSchema.index({ pantryItemId: 1, createdAt: -1 });

module.exports = model('InventoryEvent', inventoryEventSchema);
