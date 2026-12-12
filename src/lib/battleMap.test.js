import { describe, it, expect } from 'vitest';
import {
  defaultRulerRule, rulerRuleOf, withBoardSettings, tokensForPlayers, canShowHp,
  sortOrderByInitiative, startTurn, sortTurn, moveInTurn, removeFromTurn, appendToTurn,
  tokensOutsideTurn, rulerFeet,
} from './battleMap';

const toks = [
  { id: 'a', kind: 'pc', hp: 5, maxHp: 10 },
  { id: 'b', kind: 'monster', hp: 7, maxHp: 20, initiative: 18 },
  { id: 'c', kind: 'object' },
  { id: 'd', kind: 'npc', hp: 3, maxHp: 3, initiative: 12 },
];

describe('ruler', () => {
  it('defaults by system', () => {
    expect(defaultRulerRule('pf2e')).toBe('5-10');
    expect(defaultRulerRule('dnd5e')).toBe('5');
    expect(defaultRulerRule(undefined)).toBe('5');
  });
  it('board setting overrides the system default', () => {
    expect(rulerRuleOf({ ruler_rule: '5' }, 'pf2e')).toBe('5');
    expect(rulerRuleOf(null, 'pf2e')).toBe('5-10');
  });
  it('counts diagonals', () => {
    expect(rulerFeet(4, 0, '5')).toBe(20);
    expect(rulerFeet(4, 4, '5')).toBe(20);
    expect(rulerFeet(4, 4, '5-10')).toBe(30);
    expect(rulerFeet(3, 1, '5-10')).toBe(15);
    expect(rulerFeet(-2, 3, '5-10')).toBe(20);
  });
  it('withBoardSettings keeps fog state', () => {
    expect(withBoardSettings({ enabled: true, revealed: [1] }, { show_monster_hp: true }))
      .toEqual({ enabled: true, revealed: [1], show_monster_hp: true });
    expect(withBoardSettings(null, { ruler_rule: '5' })).toEqual({ enabled: false, revealed: [], ruler_rule: '5' });
  });
});

describe('monster HP', () => {
  it('strips HP from non-PC tokens by default', () => {
    const out = tokensForPlayers(toks, false);
    expect(out[0].hp).toBe(5);
    expect(out[1]).not.toHaveProperty('hp');
    expect(out[1]).not.toHaveProperty('maxHp');
    expect(out[3]).not.toHaveProperty('maxHp');
    expect(out[1].initiative).toBe(18);
  });
  it('keeps HP when the GM allows it', () => {
    expect(tokensForPlayers(toks, true)[1].hp).toBe(7);
  });
  it('canShowHp', () => {
    expect(canShowHp(toks[1], { isGm: true })).toBe(true);
    expect(canShowHp(toks[1], {})).toBe(false);
    expect(canShowHp(toks[1], { showMonsterHp: true })).toBe(true);
    expect(canShowHp(toks[0], {})).toBe(true);
    expect(canShowHp(toks[2], { isGm: true })).toBe(false);
  });
});

describe('turn order', () => {
  it('includes plain tokens and sorts by initiative', () => {
    const t = startTurn(toks);
    expect(t.order).toEqual(['b', 'd', 'a', 'c']);
    expect(t).toMatchObject({ active: 0, round: 1 });
  });
  it('returns null with no tokens', () => {
    expect(startTurn([])).toBeNull();
  });
  it('re-sorts keeping the active token', () => {
    const turn = { order: ['a', 'c', 'd', 'b'], active: 2, round: 2 };
    const s = sortTurn(turn, toks);
    expect(s.order).toEqual(['b', 'd', 'a', 'c']);
    expect(s.order[s.active]).toBe('d');
    expect(s.round).toBe(2);
  });
  it('sort is stable for equal initiative', () => {
    expect(sortOrderByInitiative(['x', 'y'], [{ id: 'x', initiative: 5 }, { id: 'y', initiative: 5 }])).toEqual(['x', 'y']);
  });
  it('moves entries and keeps the active token', () => {
    const turn = { order: ['a', 'b', 'c'], active: 1, round: 1 };
    const m = moveInTurn(turn, 0, 1);
    expect(m.order).toEqual(['b', 'a', 'c']);
    expect(m.order[m.active]).toBe('b');
    expect(moveInTurn(turn, 0, -1)).toBe(turn);
    expect(moveInTurn(turn, 2, 1)).toBe(turn);
  });
  it('removes and appends', () => {
    const turn = { order: ['a', 'b', 'c'], active: 1, round: 1 };
    expect(removeFromTurn(turn, 'a')).toMatchObject({ order: ['b', 'c'], active: 0 });
    expect(removeFromTurn(turn, 'b')).toMatchObject({ order: ['a', 'c'], active: 1 });
    expect(removeFromTurn({ order: ['a'], active: 0 }, 'a')).toBeNull();
    expect(appendToTurn(turn, 'z').order).toEqual(['a', 'b', 'c', 'z']);
    expect(appendToTurn(turn, 'a')).toBe(turn);
  });
  it('lists tokens outside the order', () => {
    expect(tokensOutsideTurn({ order: ['a'] }, toks).map((t) => t.id)).toEqual(['b', 'c', 'd']);
    expect(tokensOutsideTurn(null, toks)).toEqual([]);
  });
});
