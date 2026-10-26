const { Schema, model } = require('mongoose');
const scopePlugin = require('./plugins/scopePlugin');
const { UNITS } = require('../utils/constants');

const shoppingItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    quantity: { type: Number, required: true, min: 0.0001 },
    unit: { type: String, enum: UNITS, required: true },
    isPurchased: { type: Boolean, default: false },
    purchasedAt: Date,
    addedToPantry: { type: Boolean, default: false }, // idempotency guard: never add to pantry twice
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

shoppingItemSchema.plugin(scopePlugin);
shoppingItemSchema.index({ ownerId: 1, isPurchased: 1 });
shoppingItemSchema.index({ householdId: 1, isPurchased: 1 });

module.exports = model('ShoppingItem', shoppingItemSchema);
