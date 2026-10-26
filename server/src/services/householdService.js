const Household = require('../models/Household');
const ApiError = require('../utils/ApiError');

exports.create = (user, name) =>
  Household.create({ name, ownerId: user._id, members: [{ userId: user._id, role: 'owner' }] });

exports.listForUser = (user) => Household.find({ 'members.userId': user._id }).sort({ name: 1 });

exports.getForUser = async (user, householdId) => {
  const household = await Household.findOne({ _id: householdId, 'members.userId': user._id })
    .select('-invitations') // invitation tokens/emails are never returned here
    .populate('members.userId', 'name email');
  if (!household) throw new ApiError(404, 'Household not found');
  return household;
};

// Only the owner may rename. Ownership is checked in the query itself, not from client input.
exports.rename = async (user, householdId, name) => {
  const updated = await Household.findOneAndUpdate(
    { _id: householdId, ownerId: user._id },
    { name },
    { new: true, runValidators: true }
  ).select('-invitations');
  if (updated) return updated;

  const isMember = await Household.exists({ _id: householdId, 'members.userId': user._id });
  throw isMember ? new ApiError(403, 'Only the household owner can do this') : new ApiError(404, 'Household not found');
};
