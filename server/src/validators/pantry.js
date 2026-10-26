const { z } = require('zod');
const { UNITS, CATEGORIES, LOCATIONS, EXPIRY_STATUSES } = require('../utils/constants');

const MAX_QTY = 1_000_000;

const base = z.object({
  name: z.string().trim().min(1, 'Name is required').max(100),
  category: z.enum(CATEGORIES),
  quantity: z.number({ invalid_type_error: 'Quantity must be a number' }).positive('Quantity must be greater than 0').max(MAX_QTY),
  unit: z.enum(UNITS),
  purchaseDate: z.coerce.date().nullable().optional(),
  expiryDate: z.coerce.date().nullable().optional(),
  location: z.enum(LOCATIONS),
  unitCost: z.number().min(0, 'Cost cannot be negative').max(MAX_QTY).nullable().optional(),
  lowStockThreshold: z.number().min(0).max(MAX_QTY).nullable().optional(),
});

const datesInOrder = (v) => !(v.purchaseDate && v.expiryDate && v.expiryDate < v.purchaseDate);
const dateRule = [datesInOrder, { message: 'Expiry date cannot be before the purchase date', path: ['expiryDate'] }];

// POST and PUT: full representation. quantity must be > 0. ownerId/householdId are ignored (stripped).
exports.createItemBody = base.extend({ location: z.enum(LOCATIONS).default('pantry') }).refine(...dateRule);
exports.replaceItemBody = exports.createItemBody;

// PATCH: partial. quantity may reach 0 (depleted) but never negative.
exports.patchItemBody = base
  .partial()
  .extend({ quantity: z.number().min(0, 'Quantity cannot be negative').max(MAX_QTY).optional() })
  .refine((v) => Object.keys(v).length > 0, { message: 'Provide at least one field to update' })
  .refine(...dateRule);

exports.consumeBody = z.object({
  quantity: z.number({ invalid_type_error: 'Quantity must be a number' }).positive('Quantity must be greater than 0').max(MAX_QTY),
  note: z.string().trim().max(300).optional(),
});

exports.listQuery = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  location: z.enum(LOCATIONS).optional(),
  status: z.enum(EXPIRY_STATUSES).optional(),
  sort: z.enum(['expiryDate', 'name', 'quantity', 'createdAt']).default('expiryDate'), // whitelist
  order: z.enum(['asc', 'desc']).default('asc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

exports.expiringQuery = z.object({
  days: z.coerce.number().int().min(1).max(30).optional(),
  includeExpired: z.enum(['true', 'false']).default('false'),
});
