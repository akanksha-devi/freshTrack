/**
 * Ingredient name matching and unit conversion, used by recipe matching.
 * Names are free text typed by users ("Old Yogurt", "Basmati Rice", "tomatoes"), so matching is
 * deliberately simple and explainable: normalise both names to word lists, then require that every
 * word of the recipe's ingredient appears in the pantry item's name.
 */
const STOPWORDS = new Set(['old', 'fresh', 'organic', 'large', 'small', 'medium', 'big', 'raw', 'whole', 'frozen', 'boiled', 'chopped', 'sliced', 'packet', 'loose', 'ripe']);

// Common Hindi and spelling variants mapped to one canonical word (applied after singularising).
const ALIASES = {
  aloo: 'potato', pyaz: 'onion', pyaaz: 'onion', tamatar: 'tomato', anda: 'egg', dahi: 'yogurt', curd: 'yogurt',
  chawal: 'rice', daal: 'dal', cilantro: 'coriander', dhania: 'coriander', adrak: 'ginger', lehsun: 'garlic',
  nimbu: 'lemon', gobi: 'cauliflower', matar: 'pea', gajar: 'carrot', palak: 'spinach', doodh: 'milk',
  chilly: 'chilli', chili: 'chilli', makhan: 'butter',
};

// If a pantry name has one of these words and the recipe ingredient does not, they are different
// products ("coconut milk" is not "milk", "chilli powder" is not "chilli").
const DIFFERENTIATORS = new Set([
  'coconut', 'almond', 'soy', 'oat', 'peanut', 'cashew', 'sour', 'ice', 'cocoa', 'chocolate',
  'sauce', 'puree', 'ketchup', 'paste', 'powder', 'juice', 'soup', 'cube', 'masala', 'essence',
]);

function singular(token) {
  if (token.length <= 3) return token;
  if (token.endsWith('ies')) return `${token.slice(0, -3)}y`;
  if (token.endsWith('oes')) return token.slice(0, -2);
  if (token.endsWith('ss') || token.endsWith('us')) return token;
  if (token.endsWith('s')) return token.slice(0, -1);
  return token;
}

function normalizeName(name) {
  const words = String(name || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean)
    .map((w) => singular(w))
    .map((w) => ALIASES[w] || w);
  const meaningful = words.filter((w) => !STOPWORDS.has(w));
  return meaningful.length ? meaningful : words;
}

function ingredientMatches(pantryName, recipeName) {
  const recipe = normalizeName(recipeName);
  const pantry = normalizeName(pantryName);
  if (!recipe.length || !pantry.length) return false;
  const pantrySet = new Set(pantry);
  const recipeSet = new Set(recipe);
  if (!recipe.every((w) => pantrySet.has(w))) return false;
  return !pantry.some((w) => DIFFERENTIATORS.has(w) && !recipeSet.has(w));
}

// Unit families. Only units in the same family can be compared or added together.
const UNITS = {
  g: ['mass', 1], kg: ['mass', 1000],
  ml: ['volume', 1], l: ['volume', 1000], tsp: ['volume', 5], tbsp: ['volume', 15], cup: ['volume', 240],
  pcs: ['count', 1],
  pack: ['pack', 1],
};
const unitFamily = (unit) => (UNITS[unit] ? UNITS[unit][0] : null);
const toBase = (quantity, unit) => quantity * UNITS[unit][1];
const fromBase = (value, unit) => value / UNITS[unit][1];

module.exports = { normalizeName, ingredientMatches, unitFamily, toBase, fromBase };
