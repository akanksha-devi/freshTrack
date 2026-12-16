const { z } = require('zod');
const { UNITS, CATEGORIES, LOCATIONS } = require('../utils/constants');

const name = z.string().trim().min(1, 'Enter the item name').max(100);
const quantity = z.number({ invalid_type_error: 'Quantity must be a number' }).positive('Quantity must be greater than 0').max(1_000_000);

exports.shoppingCreateBody = z.object({ name, quantity, unit: z.enum(UNITS) });

exports.shoppingPatchBody = z
  .object({ name: name.optional(), quantity: quantity.optional(), unit: z.enum(UNITS).optional(), isPurchased: z.boolean().optional() })
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' });

// Marking as bought; optionally also add it to the pantry (needs a category, since pantry items require one).
exports.purchaseBody = z
  .object({
    addToPantry: z.boolean().default(false),
    category: z.enum(CATEGORIES).optional(),
    location: z.enum(LOCATIONS).default('pantry'),
    expiryDate: z.coerce.date().nullable().optional(),
    unitCost: z.number().min(0, 'Cost cannot be negative').max(10_000_000).nullable().optional(),
  })
  .refine((v) => !v.addToPantry || v.category, { message: 'Choose a category to add it to your pantry', path: ['category'] });

const DAY_MS = 24 * 60 * 60 * 1000;
exports.MAX_RANGE_DAYS = 366;

exports.analyticsQuery = z
  .object({
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    unit: z.enum(['week', 'month']).default('week'),
  })
  .refine((v) => !v.from || !v.to || v.from <= v.to, { message: 'The start date must be before the end date', path: ['to'] })
  .refine((v) => !v.from || !v.to || v.to - v.from <= exports.MAX_RANGE_DAYS * DAY_MS, { message: 'Choose a range of one year or less', path: ['to'] });
