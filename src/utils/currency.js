// ═══════════════════════════════════════════════════════════════════════════════
//  currency.js — Global INR currency formatter for Executive Ride
// ═══════════════════════════════════════════════════════════════════════════════

const INR_FORMATTER = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Format a numeric value as Indian Rupees (₹).
 * @param {number} amount
 * @returns {string} e.g. "₹1,45,250"
 */
export function formatINR(amount) {
  return INR_FORMATTER.format(amount);
}
