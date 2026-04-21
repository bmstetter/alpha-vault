import { describe, it, expect } from 'vitest';
import { deriveEffectiveStatus } from '../../lib/deriveEffectiveStatus';

describe('deriveEffectiveStatus', () => {
  const now = new Date('2025-06-15T12:00:00.000Z');

  // --- inactive stored status always wins ---

  it('returns "inactive" when stored status is inactive and no dates', () => {
    expect(deriveEffectiveStatus('inactive', null, null, now)).toBe('inactive');
  });

  it('returns "inactive" when stored status is inactive with future startDate', () => {
    expect(deriveEffectiveStatus('inactive', '2025-12-01T00:00:00.000Z', null, now)).toBe('inactive');
  });

  it('returns "inactive" when stored status is inactive with past endDate', () => {
    expect(deriveEffectiveStatus('inactive', null, '2025-01-01T00:00:00.000Z', now)).toBe('inactive');
  });

  it('returns "inactive" when stored status is inactive with both dates set', () => {
    expect(
      deriveEffectiveStatus('inactive', '2025-01-01T00:00:00.000Z', '2025-12-31T00:00:00.000Z', now)
    ).toBe('inactive');
  });

  // --- active with no dates ---

  it('returns "active" when stored status is active and no dates', () => {
    expect(deriveEffectiveStatus('active', null, null, now)).toBe('active');
  });

  it('returns "active" when stored status is active and dates are undefined', () => {
    expect(deriveEffectiveStatus('active', undefined, undefined, now)).toBe('active');
  });

  // --- active with future startDate → not-started ---

  it('returns "not-started" when active with future startDate', () => {
    expect(deriveEffectiveStatus('active', '2025-12-01T00:00:00.000Z', null, now)).toBe('not-started');
  });

  // --- active with past endDate → expired ---

  it('returns "expired" when active with past endDate', () => {
    expect(deriveEffectiveStatus('active', null, '2025-01-01T00:00:00.000Z', now)).toBe('expired');
  });

  // --- active with past startDate and future endDate → active ---

  it('returns "active" when active with past startDate and future endDate', () => {
    expect(
      deriveEffectiveStatus('active', '2025-01-01T00:00:00.000Z', '2025-12-31T00:00:00.000Z', now)
    ).toBe('active');
  });

  // --- boundary: startDate exactly equal to now ---

  it('returns "active" (not "not-started") when startDate equals now exactly', () => {
    expect(deriveEffectiveStatus('active', '2025-06-15T12:00:00.000Z', null, now)).toBe('active');
  });

  // --- boundary: endDate exactly equal to now ---

  it('returns "expired" when endDate equals now exactly', () => {
    expect(deriveEffectiveStatus('active', null, '2025-06-15T12:00:00.000Z', now)).toBe('expired');
  });
});
