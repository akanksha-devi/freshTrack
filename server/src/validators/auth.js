const { z } = require('zod');

const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters') // bcrypt ignores bytes beyond 72
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

exports.registerBody = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email,
  password,
});

exports.loginBody = z.object({
  email,
  password: z.string().min(1, 'Password is required').max(72),
});

const { DIETARY } = require('../utils/constants');

exports.updateMeBody = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60).optional(),
    preferences: z
      .object({
        units: z.enum(['metric', 'imperial']).optional(),
        alertWindowDays: z.number().int('Use a whole number of days').min(1, 'At least 1 day').max(14, 'At most 14 days').optional(),
        dietaryPreferences: z.array(z.enum(DIETARY)).max(DIETARY.length).transform((a) => [...new Set(a)]).optional(),
      })
      .optional(),
  })
  .refine((v) => v.name !== undefined || (v.preferences && Object.keys(v.preferences).length > 0), {
    message: 'Provide something to update',
  });
