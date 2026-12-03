import { describe, it, expect } from 'vitest';
import { playDateKey, formatPlayDate } from './playDate';

describe('playDateKey', () => {
  it('takes the date part of a stored timestamp', () => {
    expect(playDateKey('2026-11-25T00:00:00+00:00')).toBe('2026-11-25');
  });
  it('keeps a plain date from a date input', () => {
    expect(playDateKey('2026-11-25')).toBe('2026-11-25');
  });
  it('returns empty for missing or invalid values', () => {
    expect(playDateKey(null)).toBe('');
    expect(playDateKey('')).toBe('');
    expect(playDateKey('soon')).toBe('');
  });
});

describe('formatPlayDate', () => {
  it('shows the stored calendar day regardless of time zone', () => {
    expect(formatPlayDate('2026-11-25T00:00:00+00:00', { weekday: 'short', month: 'short', day: 'numeric' })).toBe('Wed, Nov 25');
    expect(formatPlayDate('2026-11-25')).toBe('Nov 25');
  });
  it('returns empty for missing values', () => {
    expect(formatPlayDate(undefined)).toBe('');
  });
});
