const { Schema } = require('mongoose');

/** Adds ownerId / householdId and enforces that exactly one is set (personal XOR shared). */
module.exports = function scopePlugin(schema) {
  schema.add({
    ownerId: { type: Schema.Types.ObjectId, ref: 'User' },
    householdId: { type: Schema.Types.ObjectId, ref: 'Household' },
  });
  schema.pre('validate', function enforceSingleScope(next) {
    if (!!this.ownerId === !!this.householdId) {
      this.invalidate('ownerId', 'Exactly one of ownerId or householdId must be set');
    }
    next();
  });
};
