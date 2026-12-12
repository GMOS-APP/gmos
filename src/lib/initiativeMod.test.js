import { describe, it, expect } from 'vitest';
import { perceptionMod, initiativeMod, signed, COMBATANT_TYPES, isCombatantType } from './combatStats';
import { getSystem } from './systems';

const dnd = getSystem('dnd5e');
const pf2e = getSystem('pf2e');

describe('perceptionMod', () => {
  it('reads numbers and text', () => {
    expect(perceptionMod({ extra_data: { perception: 12 } })).toBe(12);
    expect(perceptionMod({ extra_data: { perception: '+12' } })).toBe(12);
    expect(perceptionMod({ extra_data: { perception: 'Perception +9; darkvision' } })).toBe(9);
    expect(perceptionMod({ extra_data: { perception: '-1' } })).toBe(-1);
    expect(perceptionMod({ extra_data: { perception: '−2' } })).toBe(-2);
  });
  it('is null when missing', () => {
    expect(perceptionMod({ extra_data: {} })).toBeNull();
    expect(perceptionMod({ extra_data: { perception: '' } })).toBeNull();
    expect(perceptionMod(null)).toBeNull();
  });
});

describe('initiativeMod', () => {
  it('uses Dex in 5e', () => {
    const e = { extra_data: { ability_scores: '10 / 16 / 10 / 10 / 10 / 10' } };
    expect(initiativeMod(e, dnd)).toEqual({ mod: 3, known: true, label: 'DEX' });
  });
  it('uses Perception in PF2e and ignores Dex', () => {
    const e = { extra_data: { perception: '+11', ability_scores: '+4 / +2 / +3 / -1 / +1 / +0' } };
    expect(initiativeMod(e, pf2e)).toEqual({ mod: 11, known: true, label: 'Perception' });
  });
  it('says when the PF2e entity has no Perception', () => {
    expect(initiativeMod({ extra_data: {} }, pf2e)).toEqual({ mod: 0, known: false, label: 'Perception' });
  });
});

describe('helpers', () => {
  it('formats signed modifiers', () => {
    expect([3, 0, -2].map(signed)).toEqual(['+3', '+0', '-2']);
  });
  it('keeps the combatant types in one list', () => {
    expect(COMBATANT_TYPES).toEqual(['player_character', 'npc', 'creature']);
    expect(isCombatantType('location')).toBe(false);
  });
});

describe('system flags for combat and encounters', () => {
  it('rates PF2e creatures by level and 5e by CR', () => {
    expect(pf2e.creatureRating).toBe('level');
    expect(pf2e.abilityStyle).toBe('modifier');
    expect(dnd.creatureRating).toBe('cr');
    expect(dnd.abilityStyle).toBe('score');
  });
  it('gives other systems no CR, calculator or 5e conditions', () => {
    ['coc', 'blades', 'vtm', 'daggerheart', 'custom'].forEach((id) => {
      const s = getSystem(id);
      expect(s.creatureRating).toBeNull();
      expect(s.encounterMath).toBeNull();
      expect(s.conditionSet).toBeNull();
      expect(s.hasXpCrSystem).toBe(false);
    });
  });
});
