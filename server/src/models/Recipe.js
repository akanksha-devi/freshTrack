const { Schema, model } = require('mongoose');
const { UNITS } = require('../utils/constants');

const recipeSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    ingredients: [
      {
        _id: false,
        name: { type: String, required: true, trim: true, lowercase: true },
        quantity: { type: Number, min: 0 },
        unit: { type: String, enum: [...UNITS, 'to taste'] },
        optional: { type: Boolean, default: false },
      },
    ],
    instructions: [{ type: String }],
    prepTimeMinutes: { type: Number, min: 0 },
    cookTimeMinutes: { type: Number, min: 0 },
    servings: { type: Number, min: 1 },
    dietaryTags: [{ type: String, lowercase: true }],
    source: { type: String, enum: ['builtin', 'external'], default: 'builtin' },
    externalId: String,
    imageUrl: String,
  },
  { timestamps: true }
);

recipeSchema.index({ title: 'text' });
recipeSchema.index({ source: 1, externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $type: 'string' } } });

module.exports = model('Recipe', recipeSchema);
