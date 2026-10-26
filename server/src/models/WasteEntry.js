const { Schema, model } = require('mongoose');
const scopePlugin = require('./plugins/scopePlugin');
const { UNITS, WASTE_REASONS } = require('../utils/constants');

const wasteEntrySchema = new Schema(
  {
    pantryItemId: { type: Schema.Types.ObjectId, ref: 'PantryItem' }, // optional; item may be gone
    itemName: { type: String, required: true, trim: true, maxlength: 100 },
    category: String,
    quantity: { type: Number, required: true, min: 0.0001 },
    unit: { type: String, enum: UNITS, required: true },
    reason: { type: String, enum: WASTE_REASONS, default: 'other' },
    estimatedCost: { type: Number, min: 0 }, // absent when unknown; analytics must handle that
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    recordedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

wasteEntrySchema.plugin(scopePlugin);
wasteEntrySchema.index({ ownerId: 1, recordedAt: -1 });
wasteEntrySchema.index({ householdId: 1, recordedAt: -1 });

module.exports = model('WasteEntry', wasteEntrySchema);
