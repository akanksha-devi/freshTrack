export const UNITS = ['g', 'kg', 'ml', 'l', 'pcs', 'tbsp', 'tsp', 'cup', 'pack'];
export const CATEGORIES = ['produce', 'dairy', 'meat', 'seafood', 'grains', 'bakery', 'pantry', 'frozen', 'beverages', 'snacks', 'condiments', 'other'];
export const LOCATIONS = ['fridge', 'freezer', 'pantry', 'counter', 'other'];

export const STATUS_OPTIONS = [
  { value: 'fresh', label: 'Fresh' },
  { value: 'expiring_soon', label: 'Expiring soon' },
  { value: 'expired', label: 'Expired' },
  { value: 'unknown', label: 'No date' },
];

export const SORT_OPTIONS = [
  { value: 'expiryDate', label: 'Expiry date' },
  { value: 'name', label: 'Name' },
  { value: 'quantity', label: 'Quantity' },
  { value: 'createdAt', label: 'Recently added' },
];

export const PAGE_SIZE = 10;
export const label = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export const DIETARY_OPTIONS = [
  { value: 'vegetarian', label: 'Vegetarian' },
  { value: 'eggetarian', label: 'Eggetarian' },
  { value: 'vegan', label: 'Vegan' },
  { value: 'jain', label: 'Jain' },
  { value: 'gluten-free', label: 'Gluten-free' },
  { value: 'dairy-free', label: 'Dairy-free' },
  { value: 'nut-free', label: 'Nut-free' },
];

export const WASTE_REASONS = [
  { value: 'expired', label: 'Expired' },
  { value: 'spoiled', label: 'Spoiled' },
  { value: 'leftovers', label: 'Leftovers' },
  { value: 'overcooked', label: 'Overcooked or burnt' },
  { value: 'disliked', label: "Didn't like it" },
  { value: 'other', label: 'Other' },
];
export const reasonLabel = (value) => WASTE_REASONS.find((r) => r.value === value)?.label || label(value);

export const EVENT_LABELS = { added: 'Added', consumed: 'Used', adjusted: 'Adjusted', discarded: 'Wasted' };
