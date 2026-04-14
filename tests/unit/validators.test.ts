import { describe, it, expect } from 'vitest';
import { isValidTargetUrl, isValidStatus, isValidShortId } from '../../lib/validators';

describe('isValidTargetUrl', () => {
  it('accepts a valid http URL', () => {
    expect(isValidTargetUrl('http://example.com')).toBe(true);
  });

  it('accepts a valid https URL', () => {
    expect(isValidTargetUrl('https://example.com')).toBe(true);
  });

  it('accepts https URL with path and query', () => {
    expect(isValidTargetUrl('https://example.com/path?q=1&r=2')).toBe(true);
  });

  it('accepts https URL with trailing slash', () => {
    expect(isValidTargetUrl('https://example.com/')).toBe(true);
  });

  it('accepts http URL with port', () => {
    expect(isValidTargetUrl('http://localhost:3000')).toBe(true);
  });

  it('rejects ftp:// scheme', () => {
    expect(isValidTargetUrl('ftp://files.example.com/doc.pdf')).toBe(false);
  });

  it('rejects javascript: scheme', () => {
    expect(isValidTargetUrl('javascript:alert(1)')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isValidTargetUrl('')).toBe(false);
  });

  it('rejects string with no scheme', () => {
    expect(isValidTargetUrl('example.com')).toBe(false);
  });

  it('rejects plain text', () => {
    expect(isValidTargetUrl('not a url at all')).toBe(false);
  });

  it('rejects data: URI', () => {
    expect(isValidTargetUrl('data:text/html,<h1>hi</h1>')).toBe(false);
  });

  it('rejects mailto: URI', () => {
    expect(isValidTargetUrl('mailto:user@example.com')).toBe(false);
  });
});

describe('isValidStatus', () => {
  it('accepts "active"', () => {
    expect(isValidStatus('active')).toBe(true);
  });

  it('accepts "inactive"', () => {
    expect(isValidStatus('inactive')).toBe(true);
  });

  it('rejects "Active" (wrong case)', () => {
    expect(isValidStatus('Active')).toBe(false);
  });

  it('rejects "INACTIVE" (uppercase)', () => {
    expect(isValidStatus('INACTIVE')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isValidStatus('')).toBe(false);
  });

  it('rejects "enabled"', () => {
    expect(isValidStatus('enabled')).toBe(false);
  });

  it('rejects "not-started" (derived status, not a stored value)', () => {
    expect(isValidStatus('not-started')).toBe(false);
  });

  it('rejects "expired" (derived status, not a stored value)', () => {
    expect(isValidStatus('expired')).toBe(false);
  });
});

describe('isValidShortId', () => {
  it('accepts a 6-char lowercase alphanumeric string', () => {
    expect(isValidShortId('abc123')).toBe(true);
  });

  it('accepts a 6-char uppercase alphanumeric string', () => {
    expect(isValidShortId('ABC123')).toBe(true);
  });

  it('accepts a 6-char all-digit string', () => {
    expect(isValidShortId('000000')).toBe(true);
  });

  it('accepts a 6-char all-letter string', () => {
    expect(isValidShortId('abcdef')).toBe(true);
  });

  it('rejects a 5-char string', () => {
    expect(isValidShortId('abc12')).toBe(false);
  });

  it('rejects a 7-char string', () => {
    expect(isValidShortId('abc1234')).toBe(false);
  });

  it('rejects empty string', () => {
    expect(isValidShortId('')).toBe(false);
  });

  it('rejects string with special characters', () => {
    expect(isValidShortId('abc!@#')).toBe(false);
  });

  it('rejects string with spaces', () => {
    expect(isValidShortId('abc 12')).toBe(false);
  });

  it('rejects string with hyphens', () => {
    expect(isValidShortId('abc-12')).toBe(false);
  });

  it('rejects string with underscores', () => {
    expect(isValidShortId('abc_12')).toBe(false);
  });
});
