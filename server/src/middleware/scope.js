const mongoose = require('mongoose');
const Household = require('../models/Household');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Authorization: decides WHICH data this request may touch.
 *  - No household id  -> personal scope (ownerId = authenticated user).
 *  - Household id     -> shared scope, only if the user is a member (checked in the DB).
 * The household id may arrive via `x-household-id` header or `?householdId=`.
 * The client never supplies an ownerId; scope.filter / scope.assign are built server-side.
 * Non-members get 404 (not 403) so household existence is not leaked.
 */
exports.resolveScope = asyncHandler(async (req, _res, next) => {
  const householdId = req.get('x-household-id') || req.query.householdId;

  if (!householdId) {
    req.scope = {
      type: 'personal',
      filter: { ownerId: req.user._id },
      assign: { ownerId: req.user._id },
      role: 'owner',
      canWrite: true,
    };
    return next();
  }

  if (!mongoose.isValidObjectId(householdId)) throw new ApiError(400, 'Invalid household id');

  const household = await Household.findOne({ _id: householdId, 'members.userId': req.user._id }).select('members');
  if (!household) throw new ApiError(404, 'Household not found', undefined, 'HOUSEHOLD_NOT_FOUND');

  const role = household.members.find((m) => m.userId.equals(req.user._id)).role;
  req.scope = {
    type: 'household',
    householdId: household._id,
    filter: { householdId: household._id },
    assign: { householdId: household._id },
    role,
    canWrite: role !== 'viewer',
  };
  next();
});

// Viewers may read shared data but not change it.
exports.requireWrite = (req, _res, next) =>
  req.scope.canWrite ? next() : next(new ApiError(403, 'Your role in this household is read-only'));
