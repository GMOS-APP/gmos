import { describe, it, expect } from 'vitest';
import { initiativeKey, loadInitiativeState, saveInitiativeState, clearInitiativeState } from './initiativeStorage';

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = v; },
    removeItem: (k) => { delete data[k]; },
  };
}

const fight = {
  combatants: [{ id: 'a', name: 'Goblin', initiative: 14, maxHp: 7, currentHp: 3, ac: 15, conditions: ['Prone'] }],
  currentTurn: 1, round: 3, combatStarted: true, lastRolls: { a: { roll: 12, mod: 2 } },
};

describe('initiative storage', () => {
  it('keys by encounter', () => {
    expect(initiativeKey('e1')).toBe('gmos_initiative_e1');
    expect(initiativeKey(null)).toBeNull();
  });
  it('round-trips a fight', () => {
    const s = fakeStorage();
    saveInitiativeState('e1', fight, s);
    expect(loadInitiativeState('e1', s)).toEqual(fight);
  });
  it('keeps encounters apart', () => {
    const s = fakeStorage();
    saveInitiativeState('e1', fight, s);
    expect(loadInitiativeState('e2', s).combatants).toEqual([]);
  });
  it('starts fresh on missing, corrupt or odd data', () => {
    expect(loadInitiativeState('e1', fakeStorage()).round).toBe(1);
    expect(loadInitiativeState('e1', fakeStorage({ gmos_initiative_e1: '{nope' })).combatants).toEqual([]);
    expect(loadInitiativeState('e1', fakeStorage({ gmos_initiative_e1: '{"combatants":5}' })).combatants).toEqual([]);
    const odd = loadInitiativeState('e1', fakeStorage({ gmos_initiative_e1: JSON.stringify({ combatants: [], round: -2, currentTurn: 'x' }) }));
    expect(odd.round).toBe(1);
    expect(odd.currentTurn).toBe(0);
  });
  it('does nothing without an encounter id', () => {
    const s = fakeStorage();
    saveInitiativeState(undefined, fight, s);
    expect(s.data).toEqual({});
    expect(loadInitiativeState(undefined, s).combatants).toEqual([]);
  });
  it('drops the entry when emptied or cleared', () => {
    const s = fakeStorage();
    saveInitiativeState('e1', fight, s);
    saveInitiativeState('e1', { ...fight, combatants: [] }, s);
    expect(s.data).toEqual({});
    saveInitiativeState('e1', fight, s);
    clearInitiativeState('e1', s);
    expect(s.data).toEqual({});
  });
});
