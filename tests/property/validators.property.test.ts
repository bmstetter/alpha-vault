import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { isValidShortId, isValidTargetUrl, isValidStatus } from '../../lib/validators';

/**
 * Property-based tests for validators.
 * Uses fast-check v4 with a minimum of 100 iterations per property.
 */

const NUM_RUNS = 100;

/** Arbitrary for a single base-36 character [0-9A-Za-z]. */
const base36Char = fc.mapToConstant(
  { num: 10, build: (v) => String.fromCharCode(48 + v) },  // 0-9
  { num: 26, build: (v) => String.fromCharCode(65 + v) },  // A-Z
  { num: 26, build: (v) => String.fromCharCode(97 + v) },  // a-z
);

/** Arbitrary for a string of exactly 6 base-36 characters. */
const validShortId = fc.array(base36Char, { minLength: 6, maxLength: 6 }).map((chars) => chars.join(''));

describe('Feature: qr-code-rearchitecture, Property 5: ShortId Validation', () => {
  it('accepts any string of exactly 6 base-36 characters', () => {
    fc.assert(
      fc.property(validShortId, (s) => {
        expect(isValidShortId(s)).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('rejects strings with wrong length', () => {
    const wrongLength = fc
      .array(base36Char, { minLength: 0, maxLength: 20 })
      .filter((arr) => arr.length !== 6)
      .map((arr) => arr.join(''));

    fc.assert(
      fc.property(wrongLength, (s) => {
        expect(isValidShortId(s)).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('rejects 6-char strings containing non-base-36 characters', () => {
    const nonBase36Char = fc.constantFrom(
      ...'!@#$%^&*()-_=+[]{}|;:\'",.<>?/`~ \t\n'.split(''),
    );

    fc.assert(
      fc.property(
        fc.tuple(
          fc.integer({ min: 0, max: 5 }),
          nonBase36Char,
          fc.array(base36Char, { minLength: 5, maxLength: 5 }),
        ),
        ([pos, badChar, rest]) => {
          const chars = [...rest];
          chars.splice(pos, 0, badChar);
          const s = chars.join('').slice(0, 6);
          if (s.length === 6 && /[^0-9A-Za-z]/.test(s)) {
            expect(isValidShortId(s)).toBe(false);
          }
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });
});


describe('Feature: qr-code-rearchitecture, Property 6: TargetUrl Validation', () => {
  const safeDomainChars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const safeDomain = fc
    .array(fc.constantFrom(...safeDomainChars.split('')), { minLength: 1, maxLength: 10 })
    .map((chars) => chars.join(''));

  const tld = fc.constantFrom('com', 'org', 'net', 'io', 'dev');

  const optionalPath = fc
    .array(fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789-_/'.split('')), {
      minLength: 0,
      maxLength: 20,
    })
    .map((chars) => chars.join(''));

  const httpUrl = fc
    .tuple(fc.constantFrom('http', 'https'), safeDomain, tld, optionalPath)
    .map(([scheme, domain, t, path]) => `${scheme}://${domain}.${t}${path ? '/' + path : ''}`);

  it('accepts well-formed HTTP/HTTPS URLs', () => {
    fc.assert(
      fc.property(httpUrl, (url) => {
        expect(isValidTargetUrl(url)).toBe(true);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('rejects non-HTTP/HTTPS schemes', () => {
    const nonHttpScheme = fc.constantFrom('ftp', 'mailto', 'javascript', 'data', 'file', 'ssh', 'telnet');
    const nonHttpUrl = fc
      .tuple(nonHttpScheme, safeDomain, tld)
      .map(([scheme, domain, t]) => `${scheme}://${domain}.${t}`);

    fc.assert(
      fc.property(nonHttpUrl, (url) => {
        expect(isValidTargetUrl(url)).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('rejects strings that are not valid URLs', () => {
    const notAUrl = fc.string({ minLength: 1, maxLength: 50 }).filter((s) => {
      try {
        new URL(s);
        return false;
      } catch {
        return true;
      }
    });

    fc.assert(
      fc.property(notAUrl, (s) => {
        expect(isValidTargetUrl(s)).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  it('rejects empty string', () => {
    expect(isValidTargetUrl('')).toBe(false);
  });
});

describe('Feature: qr-code-rearchitecture, Property 3: Status Validation', () => {
  it('accepts only "active" and "inactive"', () => {
    expect(isValidStatus('active')).toBe(true);
    expect(isValidStatus('inactive')).toBe(true);
  });

  it('rejects all arbitrary strings that are not "active" or "inactive"', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 0, maxLength: 50 }).filter(
          (s) => s !== 'active' && s !== 'inactive',
        ),
        (s) => {
          expect(isValidStatus(s)).toBe(false);
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  it('rejects case variations of valid statuses', () => {
    const caseVariations = fc.constantFrom(
      'Active', 'ACTIVE', 'Inactive', 'INACTIVE',
      'aCTIVE', 'iNACTIVE', 'Active ', ' inactive',
    );

    fc.assert(
      fc.property(caseVariations, (s) => {
        expect(isValidStatus(s)).toBe(false);
      }),
      { numRuns: NUM_RUNS },
    );
  });
});
