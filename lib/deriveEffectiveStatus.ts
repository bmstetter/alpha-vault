/**
 * Derives the effective display status of a QR code from its stored fields.
 * Requirements: 1.7, 1.8, 2.6, 14.6
 */

export type QRCodeStatus = 'active' | 'inactive';
export type EffectiveStatus = 'active' | 'inactive' | 'not-started' | 'expired';

/**
 * Computes the effective display status from stored status and optional date bounds.
 *
 * Priority order:
 * 1. If stored status is 'inactive' → return 'inactive' (regardless of dates)
 * 2. If startDate is set and now < new Date(startDate) → return 'not-started'
 * 3. If endDate is set and now >= new Date(endDate) → return 'expired'
 * 4. Otherwise → return 'active'
 */
export function deriveEffectiveStatus(
  status: QRCodeStatus,
  startDate?: string | null,
  endDate?: string | null,
  now: Date = new Date()
): EffectiveStatus {
  if (status === 'inactive') return 'inactive';
  if (startDate && now < new Date(startDate)) return 'not-started';
  if (endDate && now >= new Date(endDate)) return 'expired';
  return 'active';
}
