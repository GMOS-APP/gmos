import { describe, it, expect } from 'vitest';
import { parseModifiers } from './AttributeModifiers';

describe('parseModifiers', () => {
  it('reads six signed modifiers', () => {
    expect(parseModifiers('+4 / +2 / +3 / -1 / +1 / +0')).toEqual(['+4', '+2', '+3', '-1', '+1', '+0']);
  });
  it('accepts a typographic minus and bare numbers', () => {
    expect(parseModifiers('4, 2, 3, −1, 1, 0')).toEqual(['+4', '+2', '+3', '-1', '+1', '+0']);
  });
  it('returns null for fewer than six', () => {
    expect(parseModifiers('+4 / +2')).toBeNull();
    expect(parseModifiers('')).toBeNull();
  });
});
