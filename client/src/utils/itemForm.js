// Form helpers for pantry items: state <-> API payload conversion and client-side validation.
// The server validates again; this only gives faster feedback.
export const EMPTY_VALUES = {
  name: '', category: '', quantity: '', unit: '', purchaseDate: '', expiryDate: '',
  location: 'pantry', unitCost: '', lowStockThreshold: '',
};

export function itemToFormValues(item) {
  return {
    name: item.name,
    category: item.category,
    quantity: String(item.quantity),
    unit: item.unit,
    purchaseDate: item.purchaseDate ? String(item.purchaseDate).slice(0, 10) : '',
    expiryDate: item.expiryDate ? String(item.expiryDate).slice(0, 10) : '',
    location: item.location || 'pantry',
    unitCost: item.unitCost == null ? '' : String(item.unitCost),
    lowStockThreshold: item.lowStockThreshold == null ? '' : String(item.lowStockThreshold),
  };
}

export function validateItem(v, mode) {
  const e = {};
  if (!v.name.trim()) e.name = 'Enter the item name';
  if (!v.category) e.category = 'Choose a category';
  if (!v.unit) e.unit = 'Choose a unit';

  const qty = Number(v.quantity);
  if (v.quantity === '' || Number.isNaN(qty)) e.quantity = 'Enter a quantity';
  else if (mode === 'create' && qty <= 0) e.quantity = 'Quantity must be greater than 0';
  else if (qty < 0) e.quantity = 'Quantity cannot be negative';

  if (v.purchaseDate && v.expiryDate && v.expiryDate < v.purchaseDate) {
    e.expiryDate = 'Expiry date cannot be before the purchase date';
  }
  if (v.unitCost !== '' && (Number.isNaN(Number(v.unitCost)) || Number(v.unitCost) < 0)) {
    e.unitCost = 'Enter a cost of 0 or more';
  }
  if (v.lowStockThreshold !== '' && (Number.isNaN(Number(v.lowStockThreshold)) || Number(v.lowStockThreshold) < 0)) {
    e.lowStockThreshold = 'Enter 0 or more';
  }
  return e;
}

const numOrNull = (s) => (s === '' ? null : Number(s));

export const buildPayload = (v) => ({
  name: v.name.trim(),
  category: v.category,
  quantity: Number(v.quantity),
  unit: v.unit,
  purchaseDate: v.purchaseDate || null,
  expiryDate: v.expiryDate || null,
  location: v.location,
  unitCost: numOrNull(v.unitCost),
  lowStockThreshold: numOrNull(v.lowStockThreshold),
});
