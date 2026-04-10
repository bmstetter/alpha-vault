/**
 * Input validators for QR code fields.
 * Requirements: 1.6, 2.2, 2.3
 */

/**
 * Accepts only valid HTTP or HTTPS URLs.
 * Rejects ftp://, javascript:, empty strings, and non-URL strings.
 */
export function isValidTargetUrl(s: string): boolean {
  if (!s) return false;
  try {
    const url = new URL(s);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Accepts only the exact strings 'active' or 'inactive'.
 */
export function isValidStatus(s: string): s is 'active' | 'inactive' {
  return s === 'active' || s === 'inactive';
}

/**
 * Accepts exactly 6 alphanumeric base-36 characters [0-9A-Za-z].
 */
export function isValidShortId(s: string): boolean {
  return /^[0-9A-Za-z]{6}$/.test(s);
}
