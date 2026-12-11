const Recipe = require('../models/Recipe');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { escapeRegex } = require('../utils/helpers');

exports.list = async (user, { search, tag, maxMinutes, favorites, page, limit }) => {
  const filter = { source: 'builtin' };
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };
  if (tag) filter.dietaryTags = tag;
  if (maxMinutes) filter.$expr = { $lte: [{ $add: [{ $ifNull: ['$prepTimeMinutes', 0] }, { $ifNull: ['$cookTimeMinutes', 0] }] }, maxMinutes] };
  const favIds = (user.favoriteRecipeIds || []).map(String);
  if (favorites === 'true') filter._id = { $in: user.favoriteRecipeIds || [] };

  const [rows, total] = await Promise.all([
    Recipe.find(filter).sort({ title: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Recipe.countDocuments(filter),
  ]);
  return {
    recipes: rows.map((r) => ({
      id: r._id, title: r.title, prepTimeMinutes: r.prepTimeMinutes, cookTimeMinutes: r.cookTimeMinutes, servings: r.servings,
      dietaryTags: r.dietaryTags, imageUrl: r.imageUrl || null, ingredientCount: r.ingredients.length, isFavorite: favIds.includes(String(r._id)),
    })),
    meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
  };
};

exports.setFavorite = async (user, recipeId, on) => {
  if (on && !(await Recipe.exists({ _id: recipeId }))) throw new ApiError(404, 'Recipe not found');
  await User.updateOne({ _id: user._id }, on ? { $addToSet: { favoriteRecipeIds: recipeId } } : { $pull: { favoriteRecipeIds: recipeId } });
  return { recipeId, isFavorite: on };
};
