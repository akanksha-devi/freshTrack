const { z } = require('zod');
const { objectId } = require('./common');
const { DIETARY, CATEGORIES, UNITS, WASTE_REASONS, EVENT_TYPES } = require('../utils/constants');

const weight = z.number().min(0).max(1);

exports.recipeIdParam = z.object({ recipeId: objectId });

exports.recipeListQuery = z.object({
  search: z.string().trim().max(100).optional(),
  tag: z.enum(DIETARY).optional(),
  maxMinutes: z.coerce.number().int().min(1).max(600).optional(),
  favorites: z.enum(['true', 'false']).default('false'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

exports.matchBody = z.object({
  dietary: z.array(z.enum(DIETARY)).max(DIETARY.length).optional(), // omitted = use the user's saved preferences
  includeExpired: z.boolean().default(false),
  minCoverage: z.number().min(0).max(100).default(0),
  weights: z.object({ expiry: weight.optional(), quantity: weight.optional(), usefulness: weight.optional() }).optional(),
});

exports.rescueQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(10),
  horizonDays: z.coerce.number().int().min(1).max(60).optional(),
  wExpiry: z.coerce.number().min(0).max(1).optional(),
  wQuantity: z.coerce.number().min(0).max(1).optional(),
  wUsefulness: z.coerce.number().min(0).max(1).optional(),
});

const notFuture = (d) => !d || d <= new Date(Date.now() + 24 * 60 * 60 * 1000);

exports.wasteBody = z
  .object({
    pantryItemId: objectId.optional(),
    itemName: z.string().trim().min(1, 'Enter the item name').max(100).optional(),
    category: z.enum(CATEGORIES).optional(),
    quantity: z.number({ invalid_type_error: 'Quantity must be a number' }).positive('Quantity must be greater than 0').max(1_000_000),
    unit: z.enum(UNITS).optional(),
    reason: z.enum(WASTE_REASONS).default('other'),
    estimatedCost: z.number().min(0, 'Cost cannot be negative').max(10_000_000).nullable().optional(),
    recordedAt: z.coerce.date().optional().refine(notFuture, { message: 'The date cannot be in the future' }),
  })
  .refine((v) => v.pantryItemId || (v.itemName && v.unit), {
    message: 'Choose an item from your pantry, or enter a name and unit',
    path: ['itemName'],
  });

const range = {
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
};
const rangeOk = (v) => !v.from || !v.to || v.from <= v.to;
const rangeMsg = { message: 'The start date must be before the end date', path: ['to'] };

exports.wasteListQuery = z
  .object({ ...range, reason: z.enum(WASTE_REASONS).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(10) })
  .refine(rangeOk, rangeMsg);
exports.wasteSummaryQuery = z.object({ ...range }).refine(rangeOk, rangeMsg);

exports.historyQuery = z
  .object({ ...range, eventType: z.enum(EVENT_TYPES).optional(), page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(100).default(10) })
  .refine(rangeOk, rangeMsg);
