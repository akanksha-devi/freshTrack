const { Schema, model } = require('mongoose');

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    preferences: {
      units: { type: String, enum: ['metric', 'imperial'], default: 'metric' },
      alertWindowDays: { type: Number, min: 1, max: 14, default: 3 },
      dietaryPreferences: { type: [String], default: [] },
    },
    favoriteRecipeIds: [{ type: Schema.Types.ObjectId, ref: 'Recipe' }],
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    ret.id = ret._id;
    delete ret._id;
    return ret;
  },
});

module.exports = model('User', userSchema);
