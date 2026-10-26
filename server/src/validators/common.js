const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

exports.objectId = objectId;
exports.itemIdParam = z.object({ itemId: objectId });
exports.householdIdParam = z.object({ householdId: objectId });
