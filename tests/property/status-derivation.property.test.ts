import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { deriveEffectiveStatus } from '../../lib/deriveEffectiveStatus';

/**
 * Property-based tests for deriveEffectiveStatus.
 * Feature: qr-code-rearchitecture, Property 4: Effective Status Derivation
 * Validates: Requirements 1.7, 1.8, 2.6
 *
 * Uses fast-check v4 with a minimum of 100 iterations per property.
 */

const NUM_RUNS = 100;

/** Arbitrary for stored status values. */
const storedStatus = fc.constantFrom('active' as const, 'inactive' as const);

/** Arbitrary for a valid Date within a reasonable range (2020–2030). Filters out invalid dates. */
const dateArb = fc
  .date({ min: new Date('2020-01-01T00:00:00Z'), max: new Date('2030-12-31T23:59:59Z') })
  .filter((d) => !isNaN(d.getTime()));

/** Arbitrary for an ISO-8601 date string or null/undefined. */
const optionalDateStr = fc.oneof(
  fc.constant(null),
  fc.constant(undefined),
  dateArb.map((d) => d.toISOString()),
);

/** Arbitrary for a "now" reference date. */
const nowArb = dateArb;

describe('Feature: qr-code-rearchitecture, Property 4: Effective Status Derivation', () => {
  it('inactive stored status always returns "inactive" regardless of dates', () => {
    fc.assert(
      fc.property(optionalDateStr, optionalDateStr, nowArb, (startDate, endDate, now) => {
        expect(deriveEffectiveStatus('inactive', startDate, endDate, now)).toBe('inactive');
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('active with future startDate returns "not-started"', () => {
    fc.assert(
      fc.property(
        nowArb,
        fc.integer({ min: 1, max: 365 * 5 }),
        (now, daysAhead) => {
          const future = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
          const startDate = future.toISOString();
          // endDate is null so only startDate matters
          expect(deriveEffectiveStatus('active', startDate, null, now)).toBe('not-started');
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('active with past endDate returns "expired"', () => {
    fc.assert(
      fc.property(
        nowArb,
        fc.integer({ min: 1, max: 365 * 5 }),
        (now, daysBehind) => {
          const past = new Date(now.getTime() - daysBehind * 24 * 60 * 60 * 1000);
          const endDate = past.toISOString();
          // startDate is null so only endDate matters
          expect(deriveEffectiveStatus('active', null, endDate, now)).toBe('expired');
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('active with no dates returns "active"', () => {
    fc.assert(
      fc.property(nowArb, (now) => {
        expect(deriveEffectiveStatus('active', null, null, now)).toBe('active');
        expect(deriveEffectiveStatus('active', undefined, undefined, now)).toBe('active');
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('active with past startDate and future endDate returns "active"', () => {
    fc.assert(
      fc.property(
        nowArb,
        fc.integer({ min: 1, max: 365 * 5 }),
        fc.integer({ min: 1, max: 365 * 5 }),
        (now, daysBefore, daysAfter) => {
          const start = new Date(now.getTime() - daysBefore * 24 * 60 * 60 * 1000);
          const end = new Date(now.getTime() + daysAfter * 24 * 60 * 60 * 1000);
          expect(deriveEffectiveStatus('active', start.toISOString(), end.toISOString(), now)).toBe('active');
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('priority: inactive beats not-started (future startDate ignored when inactive)', () => {
    fc.assert(
      fc.property(
        nowArb,
        fc.integer({ min: 1, max: 365 * 5 }),
        (now, daysAhead) => {
          const future = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
          expect(deriveEffectiveStatus('inactive', future.toISOString(), null, now)).toBe('inactive');
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('priority: inactive beats expired (past endDate ignored when inactive)', () => {
    fc.assert(
      fc.property(
        nowArb,
        fc.integer({ min: 1, max: 365 * 5 }),
        (now, daysBehind) => {
          const past = new Date(now.getTime() - daysBehind * 24 * 60 * 60 * 1000);
          expect(deriveEffectiveStatus('inactive', null, past.toISOString(), now)).toBe('inactive');
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('priority: not-started beats expired when both conditions apply', () => {
    fc.assert(
      fc.property(
        nowArb,
        fc.integer({ min: 1, max: 365 * 5 }),
        fc.integer({ min: 1, max: 365 * 5 }),
        (now, daysAhead, daysBehind) => {
          const futureStart = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
          const pastEnd = new Date(now.getTime() - daysBehind * 24 * 60 * 60 * 1000);
          // Both future startDate and past endDate → not-started wins
          expect(
            deriveEffectiveStatus('active', futureStart.toISOString(), pastEnd.toISOString(), now)
          ).toBe('not-started');
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('boundary: startDate exactly equal to now returns "active" (not "not-started")', () => {
    fc.assert(
      fc.property(nowArb, (now) => {
        expect(deriveEffectiveStatus('active', now.toISOString(), null, now)).toBe('active');
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('boundary: endDate exactly equal to now returns "expired"', () => {
    fc.assert(
      fc.property(nowArb, (now) => {
        expect(deriveEffectiveStatus('active', null, now.toISOString(), now)).toBe('expired');
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('result is always one of the four valid effective statuses', () => {
    const validResults = new Set(['active', 'inactive', 'not-started', 'expired']);

    fc.assert(
      fc.property(storedStatus, optionalDateStr, optionalDateStr, nowArb, (status, startDate, endDate, now) => {
        const result = deriveEffectiveStatus(status, startDate, endDate, now);
        expect(validResults.has(result)).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('full priority rules hold for all random (status, startDate, endDate, now) tuples', () => {
    fc.assert(
      fc.property(storedStatus, optionalDateStr, optionalDateStr, nowArb, (status, startDate, endDate, now) => {
        const result = deriveEffectiveStatus(status, startDate, endDate, now);

        if (status === 'inactive') {
          expect(result).toBe('inactive');
        } else if (startDate && now < new Date(startDate)) {
          expect(result).toBe('not-started');
        } else if (endDate && now >= new Date(endDate)) {
          expect(result).toBe('expired');
        } else {
          expect(result).toBe('active');
        }
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
