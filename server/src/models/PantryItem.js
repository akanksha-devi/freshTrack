const { Schema, model } = require('mongoose');
const scopePlugin = require('./plugins/scopePlugin');
const { UNITS, CATEGORIES, LOCATIONS } = require('../utils/constants');

const pantryItemSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, enum: CATEGORIES, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, enum: UNITS, required: true },
    purchaseDate: Date,
    expiryDate: Date, // optional: some items have no printed date. Status is computed, never stored.
    location: { type: String, enum: LOCATIONS, default: 'pantry' },
    unitCost: { type: Number, min: 0 },
    lowStockThreshold: { type: Number, min: 0 }, // low stock when quantity <= threshold
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

pantryItemSchema.plugin(scopePlugin);

pantryItemSchema.pre('validate', function checkDates(next) {
  if (this.purchaseDate && this.expiryDate && this.expiryDate < this.purchaseDate) {
    this.invalidate('expiryDate', 'Expiry date cannot be before the purchase date');
  }
  next();
});

pantryItemSchema.index({ ownerId: 1, expiryDate: 1 });
pantryItemSchema.index({ householdId: 1, expiryDate: 1 });
pantryItemSchema.index({ ownerId: 1, name: 1 });
pantryItemSchema.index({ householdId: 1, name: 1 });

module.exports = model('PantryItem', pantryItemSchema);
