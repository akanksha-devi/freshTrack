/**
 * Pure recipe matching: compares ONE recipe with a list of pantry items. No database access.
 *
 * Ingredient Coverage = required ingredients that are available (fully or partly) / required ingredients x 100
 * Quantity Coverage   = average over required ingredients of min(1, available / needed) x 100
 *
 * Optional ingredients (salt, oil, spices...) are reported but never counted in either percentage.
 * If the pantry item and the recipe use incomparable units (3 pcs vs 200 g) the ingredient counts as
 * available and is flagged `unitMismatch`, because the quantity cannot be judged.
 */
const { ingredientMatches, unitFamily, toBase, fromBase } = require('../utils/ingredients');

const round1 = (n) => Math.round(n * 10) / 10;

function matchIngredient(ing, items) {
  const matches = items.filter((it) => ingredientMatches(it.name, ing.name));
  const hasAmount = ing.quantity != null && ing.quantity > 0 && ing.unit && ing.unit !== 'to taste';
  const line = {
    name: ing.name,
    optional: Boolean(ing.optional),
    required: hasAmount ? { quantity: ing.quantity, unit: ing.unit } : null,
    status: 'missing',
    coverage: 0,
    available: null,
    unitMismatch: false,
    items: matches.map((m) => ({ id: String(m._id), name: m.name, quantity: m.quantity, unit: m.unit, expiryStatus: m.expiryStatus })),
  };

  if (!matches.length) return line;
  if (!hasAmount) return { ...line, status: 'full', coverage: 1 };

  const family = unitFamily(ing.unit);
  const comparable = matches.filter((m) => unitFamily(m.unit) === family);
  if (!comparable.length) return { ...line, status: 'full', coverage: 1, unitMismatch: true };

  const availableQty = fromBase(comparable.reduce((sum, m) => sum + toBase(m.quantity, m.unit), 0), ing.unit);
  const ratio = availableQty / ing.quantity;
  return {
    ...line,
    status: ratio >= 1 - 1e-9 ? 'full' : 'partial',
    coverage: Math.min(1, ratio),
    available: { quantity: round1(availableQty), unit: ing.unit },
  };
}

function matchRecipe(recipe, items) {
  const lines = recipe.ingredients.map((ing) => matchIngredient(ing, items));
  const required = lines.filter((l) => !l.optional);
  const availableCount = required.filter((l) => l.status !== 'missing').length;

  return {
    recipeId: String(recipe._id),
    title: recipe.title,
    ingredients: lines,
    requiredCount: required.length,
    availableCount,
    ingredientCoverage: required.length ? round1((availableCount / required.length) * 100) : 100,
    quantityCoverage: required.length ? round1((required.reduce((s, l) => s + l.coverage, 0) / required.length) * 100) : 100,
    missing: required.filter((l) => l.status === 'missing').map((l) => l.name),
    partial: required.filter((l) => l.status === 'partial').map((l) => l.name),
    canCookNow: required.length > 0 && required.every((l) => l.status === 'full'),
    usedItemIds: [...new Set(required.flatMap((l) => l.items.map((i) => i.id)))],
  };
}

module.exports = { matchRecipe, matchIngredient };
