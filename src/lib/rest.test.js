import { describe, it, expect } from 'vitest';
import { applyShortRest, applyLongRest } from './rest';

const state = () => ({
  a: {
    name: 'Aria',
    hp: { current: 4, max: 20 },
    counters: [
      { name: 'Action Surge', used: 1, max: 1, rest: 'short' },
      { name: 'Rage', used: 2, max: 3, rest: 'long' },
      { name: 'Old counter', used: 1, max: 2 },
    ],
  },
});

describe('short rest', () => {
  it('leaves HP alone', () => {
    expect(applyShortRest(state()).a.hp).toEqual({ current: 4, max: 20 });
  });
  it('resets only short-rest counters', () => {
    const used = applyShortRest(state()).a.counters.map((c) => c.used);
    expect(used).toEqual([0, 2, 1]);
  });
  it('copes with characters that have no counters', () => {
    expect(applyShortRest({ b: { hp: { current: 1, max: 2 } } }).b.counters).toEqual([]);
  });
});

describe('long rest', () => {
  it('restores HP and every counter', () => {
    const r = applyLongRest(state()).a;
    expect(r.hp.current).toBe(20);
    expect(r.counters.every((c) => c.used === 0)).toBe(true);
  });
  it('does not mutate its input', () => {
    const s = state();
    applyLongRest(s);
    expect(s.a.hp.current).toBe(4);
  });
});
