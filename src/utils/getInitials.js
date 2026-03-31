// ═══════════════════════════════════════════════════════════════════════════
//  getInitials.js — Extract display initials from a user's full name
//
//  "Alexander Pierce"  → "AP"
//  "John"              → "JO"
//  "a"                 → "A"
//  null / undefined    → "EC" (ExecutiveCab fallback)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Extract first-initial + surname-initial from a full name.
 * Falls back to "EC" (brand default) when there's nothing to parse.
 *
 * @param {string|null|undefined} fullName
 * @returns {string} Two-character uppercase initials
 */
export function getInitials(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'EC';

  const parts = fullName.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) return 'EC';

  if (parts.length === 1) {
    // Single name — take up to 2 characters
    return parts[0].substring(0, 2).toUpperCase();
  }

  // First initial + last-word initial
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
