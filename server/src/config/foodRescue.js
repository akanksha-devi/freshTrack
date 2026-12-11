// Tunable constants for the Food Rescue Engine. Weights can also be overridden per request (see rescue validator).
module.exports = {
  // Priority Score = 0.60 x Expiry Urgency + 0.25 x Quantity Priority + 0.15 x Recipe Usefulness
  weights: { expiry: 0.6, quantity: 0.25, usefulness: 0.15 },
  // Urgency falls linearly from 100 (expires today) to 0 (this many days away or more).
  horizonDays: 14,
  // An item that fits this many "fully covered recipes" (or the equivalent) gets usefulness 100.
  usefulnessCap: 3,
  // Priority levels: score >= high -> "high", >= medium -> "medium", otherwise "low".
  levels: { high: 70, medium: 40 },
  // Reference quantity used for quantity priority when the item has no low-stock level set.
  defaultReference: { g: 500, kg: 1, ml: 500, l: 1, pcs: 4, pack: 2, tbsp: 10, tsp: 20, cup: 4 },
  // How recipes are ranked: coverage of ingredients, coverage of quantities, and use of high-priority items.
  rank: { ingredient: 0.5, quantity: 0.2, rescue: 0.3 },
};
