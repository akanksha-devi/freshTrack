// Dates are stored as UTC midnight, so they are always displayed in UTC to avoid off-by-one-day shifts.
const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const moneyFmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const formatDate = (iso) => (iso ? dateFmt.format(new Date(iso)) : 'No date');
export const toDateInput = (iso) => (iso ? String(iso).slice(0, 10) : '');
export const formatQty = (n, unit) => `${Number(Number(n).toFixed(3))} ${unit}`;
export const formatMoney = (n) => (n == null ? 'Not recorded' : moneyFmt.format(n));

export function dayText(status, days) {
  if (days == null || status === 'depleted') return '';
  if (status === 'expired') return days === -1 ? '1 day ago' : `${-days} days ago`;
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

const dateTimeFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const formatDateTime = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '');
export const percent = (weight) => `${Math.round(weight * 100)}%`;

// Chart labels. Periods are UTC calendar weeks (label = the Monday) or months.
const weekFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const monthFmt = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });
export const periodLabel = (iso, unit) => (unit === 'month' ? monthFmt : weekFmt).format(new Date(iso));
