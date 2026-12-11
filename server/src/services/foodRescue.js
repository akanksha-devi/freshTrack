/**
 * Food Rescue Engine (pure functions, no database access).
 *
 * Priority Score = wE x Expiry Urgency + wQ x Quantity Priority + wU x Recipe Usefulness
 * (default weights 0.60 / 0.25 / 0.15; each component is normalised to 0..100).
 *
 * It is a prioritisation heuristic: it ranks what to use FIRST. It says nothing about food safety.
 */
const cfg = require('../config/foodRescue');
const { daysUntil, getExpiryStatus } = require('../utils/expiry');

const clamp = (n, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const round1 = (n) => Math.round(n * 10) / 10;

// 100 when it expires today, falling linearly to 0 at `horizon` days away. No date = no urgency signal.
function expiryUrgency(days, horizon = cfg.horizonDays) {
  if (days == null) return 0;
  if (days < 0) return null; // expired items are not scored
  return clamp(100 * (1 - days / horizon));
}

// More left means more would be wasted, so it ranks higher. Reference = the item's low-stock level, or a default per unit.
// Quantity equal to the reference scores 50; twice the reference or more scores 100.
function quantityPriority(quantity, unit, lowStockThreshold) {
  const reference = lowStockThreshold > 0 ? lowStockThreshold : cfg.defaultReference[unit];
  if (!reference) return 0;
  return clamp(50 * (quantity / reference));
}

function normalizeWeights(overrides = {}) {
  const merged = { ...cfg.weights };
  for (const key of Object.keys(cfg.weights)) if (overrides[key] != null) merged[key] = overrides[key];
  const sum = merged.expiry + merged.quantity + merged.usefulness;
  if (!(sum > 0)) return { ...cfg.weights };
  return { expiry: merged.expiry / sum, quantity: merged.quantity / sum, usefulness: merged.usefulness / sum };
}

const levelFor = (score) => (score >= cfg.levels.high ? 'high' : score >= cfg.levels.medium ? 'medium' : 'low');

const FREEZABLE = new Set(['meat', 'seafood', 'bakery', 'produce']);

function suggestActions(item, ctx) {
  const actions = [];
  const d = item.daysUntilExpiry;
  if (d != null && d <= 1) actions.push(d === 0 ? 'Use it today' : 'Use it by tomorrow');
  else if (d != null && d <= ctx.alertDays) actions.push(`Plan to use it within ${d} days`);
  if (ctx.recipes.length) {
    const r = ctx.recipes[0];
    actions.push(`Try ${r.title} (${r.ingredientCoverage}% of ingredients available)`);
  }
  if (ctx.quantityPriority >= 100 && FREEZABLE.has(item.category) && item.location !== 'freezer') {
    actions.push('Large quantity: consider freezing part of it');
  }
  return actions;
}

/**
 * items:   plain pantry items (in stock), each with _id, name, category, quantity, unit, expiryDate, lowStockThreshold, location
 * matches: output of matchRecipe for every candidate recipe (used for Recipe Usefulness)
 * Returns { ranked, expired, weights }.
 */
function scoreItems(items, matches, { weights, horizonDays = cfg.horizonDays, alertDays = 3, now = new Date() } = {}) {
  const w = normalizeWeights(weights);
  const usefulnessSum = new Map();
  const recipesFor = new Map();
  for (const m of matches) {
    for (const id of m.usedItemIds) {
      usefulnessSum.set(id, (usefulnessSum.get(id) || 0) + m.ingredientCoverage / 100);
      if (!recipesFor.has(id)) recipesFor.set(id, []);
      recipesFor.get(id).push({ id: m.recipeId, title: m.title, ingredientCoverage: m.ingredientCoverage });
    }
  }

  const ranked = [];
  const expired = [];
  for (const it of items) {
    const days = it.expiryDate ? daysUntil(it.expiryDate, now) : null;
    if (days != null && days < 0) {
      expired.push({
        id: String(it._id), name: it.name, quantity: it.quantity, unit: it.unit, expiryDate: it.expiryDate, daysAgo: -days,
        note: 'Past its printed date. Check the pack and use your own judgement before using it.',
      });
      continue;
    }
    const id = String(it._id);
    const urgency = expiryUrgency(days, horizonDays);
    const qty = quantityPriority(it.quantity, it.unit, it.lowStockThreshold);
    const useful = clamp((100 * (usefulnessSum.get(id) || 0)) / cfg.usefulnessCap);
    const score = round1(w.expiry * urgency + w.quantity * qty + w.usefulness * useful);
    const recipes = (recipesFor.get(id) || []).sort((a, b) => b.ingredientCoverage - a.ingredientCoverage || a.title.localeCompare(b.title)).slice(0, 3);

    const item = {
      id, name: it.name, category: it.category, quantity: it.quantity, unit: it.unit, location: it.location,
      expiryDate: it.expiryDate || null, daysUntilExpiry: days, expiryStatus: getExpiryStatus(it.expiryDate, alertDays, now),
    };
    ranked.push({
      ...item,
      components: { expiryUrgency: round1(urgency), quantityPriority: round1(qty), recipeUsefulness: round1(useful) },
      priorityScore: score,
      level: levelFor(score),
      recipes,
      suggestedActions: suggestActions(item, { alertDays, recipes, quantityPriority: qty }),
    });
  }
  ranked.sort((a, b) => b.priorityScore - a.priorityScore || a.name.localeCompare(b.name));
  expired.sort((a, b) => b.daysAgo - a.daysAgo);
  return { ranked, expired, weights: w };
}

// Orders recipes: ingredient coverage, quantity coverage, and how much they use high-priority items.
function rankRecipes(matches, scoredItems, rank = cfg.rank) {
  const priority = new Map(scoredItems.map((s) => [s.id, s.priorityScore]));
  return matches
    .map((m) => {
      const used = m.usedItemIds.filter((id) => priority.has(id));
      const rescueUse = used.length ? used.reduce((s, id) => s + priority.get(id), 0) / used.length : 0;
      const rankScore = rank.ingredient * m.ingredientCoverage + rank.quantity * m.quantityCoverage + rank.rescue * rescueUse;
      return { ...m, rescueUse: round1(rescueUse), rankScore: round1(rankScore) };
    })
    .sort((a, b) => b.rankScore - a.rankScore || a.title.localeCompare(b.title));
}

module.exports = { expiryUrgency, quantityPriority, normalizeWeights, levelFor, scoreItems, rankRecipes };
