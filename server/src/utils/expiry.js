/**
 * Expiry status is ALWAYS computed from dates at read time, never stored.
 * Dates are compared at UTC-day granularity (date-only inputs are parsed as UTC midnight).
 * A date label is only a label: "fresh" means "not near its printed date", not "safe to eat".
 */
const MS_DAY = 24 * 60 * 60 * 1000;

const startOfUTCDay = (d = new Date()) => {
  const x = new Date(d);
  x.setUTCHours(0, 0, 0, 0);
  return x;
};

function daysUntil(expiryDate, now = new Date()) {
  return Math.round((startOfUTCDay(expiryDate) - startOfUTCDay(now)) / MS_DAY);
}

function getExpiryStatus(expiryDate, alertDays = 3, now = new Date()) {
  if (!expiryDate) return 'unknown';
  const d = daysUntil(expiryDate, now);
  if (d < 0) return 'expired';
  if (d <= alertDays) return 'expiring_soon';
  return 'fresh';
}

// Translates a status into a MongoDB filter fragment on expiryDate.
function statusFilter(status, alertDays = 3, now = new Date()) {
  const today = startOfUTCDay(now);
  const limit = new Date(today.getTime() + alertDays * MS_DAY);
  switch (status) {
    case 'expired': return { expiryDate: { $lt: today } };
    case 'expiring_soon': return { expiryDate: { $gte: today, $lte: limit } };
    case 'fresh': return { expiryDate: { $gt: limit } };
    case 'unknown': return { expiryDate: null }; // matches null or missing
    default: return {};
  }
}

module.exports = { MS_DAY, startOfUTCDay, daysUntil, getExpiryStatus, statusFilter };
