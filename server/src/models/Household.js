const { Schema, model } = require('mongoose');
const { ROLES } = require('../utils/constants');

const householdSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    members: [
      {
        _id: false,
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, enum: ROLES, default: 'member' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    // Populated in Phase 3 (invitation flow). Only a hash of the token is ever stored.
    invitations: [
      {
        email: { type: String, lowercase: true, trim: true },
        role: { type: String, enum: ['member', 'viewer'], default: 'member' },
        tokenHash: String,
        expiresAt: Date,
        status: { type: String, enum: ['pending', 'accepted', 'revoked', 'expired'], default: 'pending' },
        invitedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  { timestamps: true }
);

householdSchema.index({ 'members.userId': 1 });
householdSchema.index({ ownerId: 1 });

module.exports = model('Household', householdSchema);
