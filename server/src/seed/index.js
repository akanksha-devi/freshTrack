const Recipe = require('../models/Recipe');
const recipes = require('./recipes');

/** Idempotent: inserts missing built-in recipes and refreshes existing ones (matched by title). Safe on every start. */
async function seedRecipes() {
  const ops = recipes.map((r) => ({
    updateOne: { filter: { source: 'builtin', title: r.title }, update: { $set: r }, upsert: true },
  }));
  const result = await Recipe.bulkWrite(ops, { ordered: false });
  const added = result.upsertedCount || 0;
  console.log(`Recipes ready: ${recipes.length} built-in (${added} added this start)`);
  return added;
}

module.exports = { seedRecipes };
