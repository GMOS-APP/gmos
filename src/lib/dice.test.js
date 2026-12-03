import { describe, it, expect } from 'vitest';
import { isNat20 } from './dice';

describe('isNat20', () => {
  it('is true for a single d20 showing 20', () => {
    expect(isNat20({ sides: 20, rolls: [20] })).toBe(true);
  });
  it('ignores other dice, other faces and multi-die rolls', () => {
    expect(isNat20({ sides: 20, rolls: [19] })).toBe(false);
    expect(isNat20({ sides: 100, rolls: [20] })).toBe(false);
    expect(isNat20({ sides: 20, rolls: [20, 3] })).toBe(false);
    expect(isNat20(null)).toBe(false);
    expect(isNat20({ sides: 20 })).toBe(false);
  });
});
