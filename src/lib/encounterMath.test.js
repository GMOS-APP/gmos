import { describe, it, expect } from 'vitest';
import {
  XP_THRESHOLDS_2014, XP_BUDGET_2024, monsterMultiplier, normalizeParty, partySize, monsterXp,
  thresholds2014, calc2014, budgets2024, calc2024, pf2eCreatureXp, pf2eBudgets, calcPf2e, pf2eRate,
} from './encounterMath';

describe('2014 tables', () => {
  it('has all 20 levels with four rising thresholds', () => {
    for (let l = 1; l <= 20; l++) {
      const t = XP_THRESHOLDS_2014[l];
      expect(t).toHaveLength(4);
      expect([...t].sort((a, b) => a - b)).toEqual(t);
    }
    expect(XP_THRESHOLDS_2014[1]).toEqual([25, 50, 75, 100]);
    expect(XP_THRESHOLDS_2014[5]).toEqual([250, 500, 750, 1100]);
    expect(XP_THRESHOLDS_2014[20]).toEqual([2800, 5700, 8500, 12700]);
  });
});

describe('monsterMultiplier', () => {
  it('uses the DMG bands for a standard party of 4', () => {
    expect([1, 2, 3, 6, 7, 10, 11, 14, 15, 20].map((n) => monsterMultiplier(n, 4)))
      .toEqual([1, 1.5, 2, 2, 2.5, 2.5, 3, 3, 4, 4]);
  });
  it('moves up one step for fewer than 3 PCs', () => {
    expect(monsterMultiplier(1, 2)).toBe(1.5);
    expect(monsterMultiplier(2, 1)).toBe(2);
    expect(monsterMultiplier(3, 2)).toBe(2.5);
    expect(monsterMultiplier(15, 2)).toBe(4); // already the top
    expect(monsterMultiplier(1, 3)).toBe(1);
  });
  it('moves down one step for 6 or more PCs', () => {
    expect(monsterMultiplier(1, 6)).toBe(0.5);
    expect(monsterMultiplier(2, 6)).toBe(1);
    expect(monsterMultiplier(3, 7)).toBe(1.5);
    expect(monsterMultiplier(15, 8)).toBe(3);
    expect(monsterMultiplier(1, 5)).toBe(1);
  });
});

describe('party handling', () => {
  it('normalizes levels and drops empty groups', () => {
    expect(normalizeParty([{ level: '25', count: '2' }, { level: 0, count: 0 }, { level: 'x', count: 1 }]))
      .toEqual([{ level: 20, count: 2 }, { level: 1, count: 1 }]);
    expect(normalizeParty(null)).toEqual([]);
  });
  it('sums a mixed-level party', () => {
    const party = [{ level: 3, count: 2 }, { level: 4, count: 1 }];
    expect(partySize(party)).toBe(3);
    expect(thresholds2014(party)).toEqual([75 * 2 + 125, 150 * 2 + 250, 225 * 2 + 375, 400 * 2 + 500]);
  });
});

describe('calc2014', () => {
  it('rates a 4 x level 5 party against 3 CR 3 monsters', () => {
    const r = calc2014({ party: [{ level: 5, count: 4 }], monsters: [{ cr: '3', count: 3 }] });
    expect(r.rawXp).toBe(2100);
    expect(r.multiplier).toBe(2);
    expect(r.adjustedXp).toBe(4200);
    expect(r.thresholds).toEqual([1000, 2000, 3000, 4400]);
    expect(r.difficulty).toBe('Hard');
  });
  it('applies the party-size shift', () => {
    const small = calc2014({ party: [{ level: 5, count: 2 }], monsters: [{ cr: '3', count: 1 }] });
    expect(small.multiplier).toBe(1.5);
    expect(small.adjustedXp).toBe(1050);
    const big = calc2014({ party: [{ level: 5, count: 6 }], monsters: [{ cr: '3', count: 1 }] });
    expect(big.multiplier).toBe(0.5);
    expect(big.adjustedXp).toBe(350);
  });
  it('has no difficulty without monsters or party', () => {
    expect(calc2014({ party: [{ level: 5, count: 4 }], monsters: [] }).difficulty).toBeNull();
    expect(calc2014({ party: [], monsters: [{ cr: '1', count: 1 }] }).difficulty).toBeNull();
  });
  it('is Trivial below the Easy threshold', () => {
    expect(calc2014({ party: [{ level: 5, count: 4 }], monsters: [{ cr: '1/8', count: 1 }] }).difficulty).toBe('Trivial');
  });
  it('ignores unknown CRs', () => {
    expect(monsterXp([{ cr: '99', count: 3 }])).toBe(0);
  });
});

describe('2024 budgets', () => {
  it('matches the SRD 5.2 table at the ends and in the middle', () => {
    expect(XP_BUDGET_2024[1]).toEqual([50, 75, 100]);
    expect(XP_BUDGET_2024[5]).toEqual([500, 750, 1100]);
    expect(XP_BUDGET_2024[13]).toEqual([2600, 4200, 5400]);
    expect(XP_BUDGET_2024[20]).toEqual([6400, 13200, 22000]);
    expect(Object.keys(XP_BUDGET_2024)).toHaveLength(20);
  });
  it('sums over the party with no multiplier', () => {
    expect(budgets2024([{ level: 3, count: 5 }])).toEqual([750, 1125, 2000]);
    expect(budgets2024([{ level: 1, count: 2 }, { level: 2, count: 1 }])).toEqual([200, 300, 400]);
  });
  it('rates by the highest budget reached', () => {
    const party = [{ level: 3, count: 5 }];
    expect(calc2024({ party, monsters: [{ cr: '1/4', count: 4 }] }).difficulty).toBe('Below Low');
    expect(calc2024({ party, monsters: [{ cr: '1', count: 4 }] }).difficulty).toBe('Low');
    expect(calc2024({ party, monsters: [{ cr: '2', count: 3 }] }).totalXp).toBe(1350);
    expect(calc2024({ party, monsters: [{ cr: '2', count: 3 }] }).difficulty).toBe('Moderate');
    expect(calc2024({ party, monsters: [{ cr: '5', count: 2 }] }).difficulty).toBe('High');
  });
  it('does not apply the 2014 multiplier', () => {
    const r = calc2024({ party: [{ level: 5, count: 4 }], monsters: [{ cr: '3', count: 3 }] });
    expect(r.totalXp).toBe(2100);
  });
});

describe('Pathfinder 2e', () => {
  it('prices creatures by level relative to the party', () => {
    const expected = { '-4': 10, '-3': 15, '-2': 20, '-1': 30, 0: 40, 1: 60, 2: 80, 3: 120, 4: 160 };
    Object.entries(expected).forEach(([d, xp]) => expect(pf2eCreatureXp(5 + Number(d), 5)).toBe(xp));
    expect(pf2eCreatureXp(0, 5)).toBeNull(); // 5 levels below
    expect(pf2eCreatureXp(10, 5)).toBeNull(); // 5 levels above
    expect(pf2eCreatureXp('', 5)).toBeNull();
  });
  it('gives the GM Core budgets for four PCs', () => {
    expect(pf2eBudgets(4).map((b) => b.budget)).toEqual([40, 60, 80, 120, 160]);
  });
  it('adjusts per PC beyond or below four', () => {
    expect(pf2eBudgets(5).map((b) => b.budget)).toEqual([50, 80, 100, 150, 200]);
    expect(pf2eBudgets(3).map((b) => b.budget)).toEqual([30, 40, 60, 90, 120]);
    expect(pf2eBudgets(1).every((b) => b.budget >= 0)).toBe(true);
  });
  it('rates an encounter', () => {
    expect(pf2eRate(30, 4)).toBe('Trivial');
    expect(pf2eRate(60, 4)).toBe('Low');
    expect(pf2eRate(100, 4)).toBe('Moderate');
    expect(pf2eRate(120, 4)).toBe('Severe');
    expect(pf2eRate(200, 4)).toBe('Extreme');
    expect(pf2eRate(100, 5)).toBe('Moderate');
  });
  it('totals a mixed encounter and flags creatures out of range', () => {
    const r = calcPf2e({
      partyLevel: 5, partySize: 4,
      creatures: [{ level: 7, count: 1 }, { level: 1, count: 4 }, { level: 20, count: 1 }],
    });
    expect(r.totalXp).toBe(120); // level 7 is +2 (80); four level 1s are -4 (10 each)
    expect(r.difficulty).toBe('Severe');
    expect(r.outOfRange).toEqual([2]);
  });
});
