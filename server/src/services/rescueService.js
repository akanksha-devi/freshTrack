/**
 * Loads the user's pantry and the recipe catalogue, then runs the pure matcher and Food Rescue scoring.
 * Expired items are excluded from recipe matching unless includeExpired is set, and are never scored.
 */
const PantryItem = require('../models/PantryItem');
const Recipe = require('../models/Recipe');
const ApiError = require('../utils/ApiError');
const cfg = require('../config/foodRescue');
const { getExpiryStatus } = require('../utils/expiry');
const { matchRecipe } = require('./recipeMatcher');
const { scoreItems, rankRecipes } = require('./foodRescue');

const DISCLAIMER =
  'The priority score is a heuristic for deciding what to use first. It is not a food-safety assessment. Always check the pack and use your own judgement.';

async function compute(scope, user, { weights, horizonDays, dietary, includeExpired = false } = {}) {
  const alertDays = user.preferences?.alertWindowDays ?? 3;
  const raw = await PantryItem.find({ ...scope.filter, quantity: { $gt: 0 } }).lean();
  const items = raw.map((it) => ({ ...it, expiryStatus: getExpiryStatus(it.expiryDate, alertDays) }));
  const usable = includeExpired ? items : items.filter((i) => i.expiryStatus !== 'expired');

  const diet = dietary ?? user.preferences?.dietaryPreferences ?? [];
  const all = await Recipe.find({ source: 'builtin' }).lean();
  const recipes = all.filter((r) => diet.every((t) => r.dietaryTags.includes(t)));
  const matches = recipes.map((r) => matchRecipe(r, usable));
  const { ranked, expired, weights: w } = scoreItems(items, matches, { weights, horizonDays, alertDays });

  return { alertDays, items, usable, recipes, matches, scored: ranked, expired, weights: w, diet, horizonDays: horizonDays ?? cfg.horizonDays };
}

const favoriteSet = (user) => new Set((user.favoriteRecipeIds || []).map(String));

function rescueItemsFor(m, scoredById) {
  return m.usedItemIds
    .map((id) => scoredById.get(id))
    .filter((s) => s && s.level !== 'low')
    .map((s) => ({ id: s.id, name: s.name, level: s.level, priorityScore: s.priorityScore }));
}

exports.rescue = async (scope, user, { limit, horizonDays, weights }) => {
  const ctx = await compute(scope, user, { weights, horizonDays });
  return {
    items: ctx.scored.slice(0, limit),
    totalScored: ctx.scored.length,
    expired: ctx.expired,
    weights: ctx.weights,
    horizonDays: ctx.horizonDays,
    levels: cfg.levels,
    alertWindowDays: ctx.alertDays,
    formula: 'Priority Score = wE x Expiry Urgency + wQ x Quantity Priority + wU x Recipe Usefulness (each 0 to 100)',
    disclaimer: DISCLAIMER,
  };
};

exports.matchAll = async (scope, user, body) => {
  const ctx = await compute(scope, user, { weights: body.weights, dietary: body.dietary, includeExpired: body.includeExpired });
  const scoredById = new Map(ctx.scored.map((s) => [s.id, s]));
  const byId = new Map(ctx.recipes.map((r) => [String(r._id), r]));
  const favs = favoriteSet(user);

  const results = rankRecipes(ctx.matches, ctx.scored)
    .filter((m) => m.ingredientCoverage >= body.minCoverage)
    .map((m) => {
      const r = byId.get(m.recipeId);
      return {
        id: m.recipeId, title: r.title, prepTimeMinutes: r.prepTimeMinutes, cookTimeMinutes: r.cookTimeMinutes,
        servings: r.servings, dietaryTags: r.dietaryTags, imageUrl: r.imageUrl || null, isFavorite: favs.has(m.recipeId),
        ingredientCoverage: m.ingredientCoverage, quantityCoverage: m.quantityCoverage,
        requiredCount: m.requiredCount, availableCount: m.availableCount, missing: m.missing, partial: m.partial,
        canCookNow: m.canCookNow, rescueItems: rescueItemsFor(m, scoredById), rescueUse: m.rescueUse, rankScore: m.rankScore,
      };
    });

  return {
    recipes: results,
    meta: {
      total: results.length,
      cookableNow: results.filter((r) => r.canCookNow).length,
      dietary: ctx.diet,
      excludedExpiredItems: ctx.items.length - ctx.usable.length,
      pantryItemsUsed: ctx.usable.length,
    },
  };
};

exports.recipeDetail = async (scope, user, recipeId) => {
  const recipe = await Recipe.findById(recipeId).lean();
  if (!recipe) throw new ApiError(404, 'Recipe not found');
  const ctx = await compute(scope, user, { dietary: [] }); // no diet filter: the user opened this recipe on purpose
  const m = ctx.matches.find((x) => x.recipeId === String(recipe._id));
  const scoredById = new Map(ctx.scored.map((s) => [s.id, s]));
  return {
    id: String(recipe._id), title: recipe.title, prepTimeMinutes: recipe.prepTimeMinutes, cookTimeMinutes: recipe.cookTimeMinutes,
    servings: recipe.servings, dietaryTags: recipe.dietaryTags, instructions: recipe.instructions, imageUrl: recipe.imageUrl || null,
    isFavorite: favoriteSet(user).has(String(recipe._id)),
    match: {
      ingredients: m.ingredients, ingredientCoverage: m.ingredientCoverage, quantityCoverage: m.quantityCoverage,
      missing: m.missing, partial: m.partial, canCookNow: m.canCookNow, rescueItems: rescueItemsFor(m, scoredById),
      excludedExpiredItems: ctx.items.length - ctx.usable.length,
    },
  };
};
