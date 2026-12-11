// Built-in recipe catalogue. Ingredient names are lowercase, singular, canonical words.
// Staples (oil, salt, spices) are optional so they never count against a recipe.
const I = (name, quantity, unit, optional = false) => ({ name, quantity, unit, optional });
const S = (name) => I(name, null, 'to taste', true); // "to taste" staple

const VEG = ['vegetarian', 'gluten-free', 'nut-free'];
const VEGAN = ['vegan', 'vegetarian', 'dairy-free', 'gluten-free', 'nut-free'];
const EGG = ['eggetarian', 'gluten-free', 'nut-free'];

module.exports = [
  {
    title: 'Palak Paneer', tags: VEG, prep: 15, cook: 25, servings: 3,
    ingredients: [I('spinach', 300, 'g'), I('paneer', 200, 'g'), I('onion', 1, 'pcs'), I('tomato', 2, 'pcs'), S('salt'), S('oil'), S('garam masala')],
    steps: ['Blanch the spinach for 2 minutes, cool it and blend to a smooth puree.', 'Saute chopped onion in oil until golden, then add chopped tomato and cook until soft.', 'Stir in the spinach puree and simmer for 5 minutes.', 'Add paneer cubes and salt, simmer for 3 minutes and serve hot.'],
  },
  {
    title: 'Paneer Bhurji', tags: VEG, prep: 10, cook: 15, servings: 2,
    ingredients: [I('paneer', 200, 'g'), I('onion', 1, 'pcs'), I('tomato', 1, 'pcs'), S('green chilli'), S('oil'), S('salt'), S('turmeric')],
    steps: ['Crumble the paneer with your hands.', 'Saute onion and green chilli in oil, add tomato and turmeric and cook until soft.', 'Add the paneer and salt, cook for 4 minutes stirring often.'],
  },
  {
    title: 'Aloo Gobi', tags: VEGAN, prep: 15, cook: 25, servings: 3,
    ingredients: [I('potato', 3, 'pcs'), I('cauliflower', 300, 'g'), I('onion', 1, 'pcs'), I('tomato', 1, 'pcs'), S('oil'), S('turmeric'), S('cumin'), S('salt')],
    steps: ['Cut the potatoes and cauliflower into medium pieces.', 'Heat oil, add cumin and onion, then tomato and turmeric.', 'Add the vegetables and salt, cover and cook on low heat for 15 to 20 minutes until tender.'],
  },
  {
    title: 'Tomato Soup', tags: VEG, prep: 10, cook: 25, servings: 3,
    ingredients: [I('tomato', 500, 'g'), I('onion', 1, 'pcs'), I('butter', 1, 'tbsp'), S('salt'), S('black pepper')],
    steps: ['Melt the butter and soften the chopped onion.', 'Add chopped tomatoes and 2 cups of water, simmer for 15 minutes.', 'Blend until smooth, strain if you like, season with salt and pepper.'],
  },
  {
    title: 'Vegetable Pulao', tags: VEGAN, prep: 15, cook: 25, servings: 3,
    ingredients: [I('rice', 200, 'g'), I('onion', 1, 'pcs'), I('carrot', 100, 'g'), I('pea', 100, 'g'), S('oil'), S('cumin'), S('salt')],
    steps: ['Wash and soak the rice for 15 minutes.', 'Saute cumin and onion in oil, add carrot and peas for 2 minutes.', 'Add the rice, salt and 2 cups of water, cover and cook until the water is absorbed.'],
  },
  {
    title: 'Dal Tadka', tags: VEGAN, prep: 10, cook: 30, servings: 3,
    ingredients: [I('dal', 150, 'g'), I('onion', 1, 'pcs'), I('tomato', 1, 'pcs'), S('oil'), S('turmeric'), S('cumin'), S('garlic'), S('salt')],
    steps: ['Pressure cook the washed dal with turmeric and salt until soft.', 'Heat oil, add cumin, garlic, onion and tomato and cook until soft.', 'Pour the tadka over the dal, mix and simmer for 5 minutes.'],
  },
  {
    title: 'Egg Curry', tags: EGG.concat('dairy-free'), prep: 10, cook: 25, servings: 3,
    ingredients: [I('egg', 4, 'pcs'), I('onion', 2, 'pcs'), I('tomato', 2, 'pcs'), S('oil'), S('turmeric'), S('salt')],
    steps: ['Boil the eggs for 8 minutes, cool and peel them.', 'Cook chopped onion in oil until brown, add tomato and spices until it forms a thick masala.', 'Add the eggs and a little water, simmer for 5 minutes.'],
  },
  {
    title: 'Masala Omelette', tags: EGG, prep: 5, cook: 8, servings: 1,
    ingredients: [I('egg', 3, 'pcs'), I('onion', 1, 'pcs'), I('tomato', 1, 'pcs'), S('green chilli'), S('coriander'), S('oil'), S('salt')],
    steps: ['Beat the eggs with salt, chopped onion, tomato, chilli and coriander.', 'Pour into a hot oiled pan and cook for 2 minutes on each side.'],
  },
  {
    title: 'Curd Rice', tags: ['vegetarian', 'gluten-free'], prep: 5, cook: 15, servings: 2,
    ingredients: [I('rice', 150, 'g'), I('yogurt', 250, 'g'), S('milk'), S('salt'), S('mustard seed')],
    steps: ['Cook the rice until very soft and let it cool slightly.', 'Mash the rice, then mix in the yogurt, a splash of milk and salt.', 'Temper with mustard seeds if you like and serve cool.'],
  },
  {
    title: 'Veg Sandwich', tags: ['vegetarian', 'nut-free'], prep: 10, cook: 5, servings: 2,
    ingredients: [I('bread', 4, 'pcs'), I('tomato', 1, 'pcs'), I('cucumber', 1, 'pcs'), I('butter', 1, 'tbsp'), S('salt'), S('black pepper')],
    steps: ['Butter the bread slices.', 'Layer sliced tomato and cucumber, sprinkle salt and pepper.', 'Close the sandwiches and toast them if you like.'],
  },
  {
    title: 'Paneer Butter Masala', tags: VEG, prep: 15, cook: 25, servings: 3,
    ingredients: [I('paneer', 250, 'g'), I('tomato', 4, 'pcs'), I('butter', 2, 'tbsp'), I('milk', 100, 'ml'), I('onion', 1, 'pcs'), S('sugar'), S('salt')],
    steps: ['Boil the tomatoes and onion, then blend into a smooth puree.', 'Cook the puree in butter for 8 minutes, add salt and a pinch of sugar.', 'Stir in the milk and paneer cubes and simmer for 5 minutes.'],
  },
  {
    title: 'Poha', tags: VEGAN, prep: 10, cook: 12, servings: 2,
    ingredients: [I('poha', 200, 'g'), I('onion', 1, 'pcs'), I('potato', 1, 'pcs'), I('lemon', 1, 'pcs'), S('oil'), S('turmeric'), S('mustard seed'), S('coriander'), S('salt')],
    steps: ['Rinse the poha in a sieve and let it soften.', 'Fry mustard seeds, onion and diced potato in oil until the potato is cooked.', 'Add turmeric, salt and the poha, toss gently for 2 minutes.', 'Finish with lemon juice and coriander.'],
  },
  {
    title: 'Mixed Veg Curry', tags: VEGAN, prep: 15, cook: 25, servings: 4,
    ingredients: [I('potato', 2, 'pcs'), I('carrot', 150, 'g'), I('pea', 100, 'g'), I('tomato', 2, 'pcs'), I('onion', 1, 'pcs'), S('oil'), S('turmeric'), S('salt')],
    steps: ['Cut the vegetables into small pieces.', 'Cook onion and tomato in oil with turmeric until soft.', 'Add the vegetables, salt and half a cup of water, cover and cook for 15 minutes.'],
  },
  {
    title: 'French Toast', tags: ['eggetarian', 'nut-free'], prep: 5, cook: 10, servings: 2,
    ingredients: [I('bread', 4, 'pcs'), I('egg', 2, 'pcs'), I('milk', 100, 'ml'), I('butter', 1, 'tbsp'), S('sugar'), S('cinnamon')],
    steps: ['Whisk the eggs with milk and a little sugar.', 'Dip each bread slice in the mixture.', 'Cook in melted butter for 2 minutes on each side until golden.'],
  },
  {
    title: 'Chicken Curry', tags: ['gluten-free', 'nut-free'], prep: 15, cook: 35, servings: 4,
    ingredients: [I('chicken', 500, 'g'), I('onion', 2, 'pcs'), I('tomato', 2, 'pcs'), I('yogurt', 100, 'g'), S('oil'), S('ginger'), S('garlic'), S('salt')],
    steps: ['Marinate the chicken with yogurt and salt for 20 minutes.', 'Brown the sliced onion in oil, add ginger, garlic and tomato and cook to a masala.', 'Add the chicken and half a cup of water, cover and cook for 25 minutes until done through.'],
  },
  {
    title: 'Egg Fried Rice', tags: ['eggetarian', 'dairy-free', 'nut-free'], prep: 10, cook: 15, servings: 3,
    ingredients: [I('rice', 300, 'g'), I('egg', 2, 'pcs'), I('carrot', 100, 'g'), I('onion', 1, 'pcs'), S('oil'), S('soy sauce'), S('salt')],
    steps: ['Cook the rice and let it cool completely.', 'Scramble the eggs in oil and set aside.', 'Stir fry onion and carrot on high heat, add the rice, eggs, soy sauce and salt and toss for 3 minutes.'],
  },
  {
    title: 'Banana Milkshake', tags: ['vegetarian', 'gluten-free', 'nut-free'], prep: 5, cook: 0, servings: 2,
    ingredients: [I('banana', 2, 'pcs'), I('milk', 250, 'ml'), S('sugar')],
    steps: ['Peel and slice the bananas.', 'Blend with cold milk and sugar until smooth and serve at once.'],
  },
  {
    title: 'Besan Chilla', tags: VEGAN, prep: 10, cook: 15, servings: 2,
    ingredients: [I('besan', 150, 'g'), I('onion', 1, 'pcs'), I('tomato', 1, 'pcs'), S('coriander'), S('green chilli'), S('oil'), S('salt')],
    steps: ['Mix the besan with water and salt into a pouring batter.', 'Stir in chopped onion, tomato, chilli and coriander.', 'Pour onto a hot oiled pan, spread thin and cook until golden on both sides.'],
  },
  {
    title: 'Lemon Rice', tags: VEGAN, prep: 5, cook: 15, servings: 2,
    ingredients: [I('rice', 200, 'g'), I('lemon', 1, 'pcs'), S('oil'), S('mustard seed'), S('curry leaf'), S('turmeric'), S('salt')],
    steps: ['Cook the rice and spread it out to cool.', 'Fry mustard seeds and curry leaves in oil, add turmeric.', 'Toss in the rice and salt, then finish with lemon juice.'],
  },
  {
    title: 'Vegetable Khichdi', tags: VEG, prep: 10, cook: 30, servings: 3,
    ingredients: [I('rice', 150, 'g'), I('dal', 100, 'g'), I('potato', 1, 'pcs'), I('tomato', 1, 'pcs'), S('ghee'), S('turmeric'), S('salt')],
    steps: ['Wash the rice and dal together.', 'Pressure cook with diced potato, tomato, turmeric, salt and 4 cups of water until soft and porridge-like.', 'Top with a spoon of ghee if you like.'],
  },
].map((r) => ({
  title: r.title,
  ingredients: r.ingredients,
  instructions: r.steps,
  prepTimeMinutes: r.prep,
  cookTimeMinutes: r.cook,
  servings: r.servings,
  dietaryTags: [...new Set(r.tags)],
  source: 'builtin',
}));
