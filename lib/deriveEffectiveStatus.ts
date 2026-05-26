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

// ---------------------------------------------------------------------------
// Grid display status — richer status set used by AdminGrid / UserGrid
// Requirements: 5.5
// ---------------------------------------------------------------------------

export type GridDisplayStatus =
  | 'Active'
  | 'Inactive'
  | 'Scheduled'
  | 'Expired'
  | 'Archived'
  | 'Undated'
  | 'Invalid';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Derives the grid display status from stored status and optional date bounds.
 *
 * This is the canonical replacement for the inline `computeStatus` functions
 * previously duplicated across AdminGrid, UserGrid, and managecodes/page.tsx.
 *
 * Logic:
 * 1. If status is 'inactive' → 'Inactive'
 * 2. If neither startDate nor endDate is set → 'Undated'
 * 3. If either date is present but unparseable → 'Invalid'
 * 4. Only endDate: now > end → (>30 days? 'Archived' : 'Expired'), else 'Active'
 * 5. Only startDate: now < start → 'Scheduled', else 'Active'
 * 6. Both dates: now < start → 'Scheduled'; now > end → (>30 days? 'Archived' : 'Expired'); else 'Active'
 */
export function deriveGridDisplayStatus(
  status: QRCodeStatus,
  startDate?: string | null,
  endDate?: string | null,
  now: Date = new Date()
): GridDisplayStatus {
  // 1. Inactive override
  if (status === 'inactive') return 'Inactive';

  const hasStart = !!startDate;
  const hasEnd = !!endDate;

  // 2. No dates at all
  if (!hasStart && !hasEnd) return 'Undated';

  const startMs = hasStart ? Date.parse(startDate!) : null;
  const endMs = hasEnd ? Date.parse(endDate!) : null;

  // 3. Invalid date format
  if ((hasStart && Number.isNaN(startMs!)) || (hasEnd && Number.isNaN(endMs!))) {
    return 'Invalid';
  }

  const nowMs = now.getTime();

  // 4. Only end date
  if (!hasStart && endMs !== null) {
    return nowMs > endMs
      ? (nowMs - endMs > THIRTY_DAYS_MS ? 'Archived' : 'Expired')
      : 'Active';
  }

  // 5. Only start date
  if (startMs !== null && !hasEnd) {
    return nowMs < startMs ? 'Scheduled' : 'Active';
  }

  // 6. Both dates
  if (startMs !== null && endMs !== null) {
    if (nowMs < startMs) return 'Scheduled';
    if (nowMs > endMs) return nowMs - endMs > THIRTY_DAYS_MS ? 'Archived' : 'Expired';
    return 'Active';
  }

  // Fallback (should be unreachable)
  return 'Invalid';
}
