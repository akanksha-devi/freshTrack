const { z } = require('zod');

exports.createHouseholdBody = z.object({ name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60) });
exports.updateHouseholdBody = exports.createHouseholdBody;
