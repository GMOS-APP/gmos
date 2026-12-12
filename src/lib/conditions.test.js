import { describe, it, expect } from 'vitest';
import { getSystem } from './systems';
import {
  PF2E_CONDITIONS, conditionList, conditionMax, parseCondition, addCondition, stepCondition, conditionName,
} from './conditions';

const pf2e = getSystem('pf2e');
const dnd = getSystem('dnd5e');

describe('conditionList', () => {
  it('gives each system its own list', () => {
    expect(conditionList(dnd)).toContain('Charmed');
    expect(conditionList(pf2e)).toContain('Off-Guard');
    expect(conditionList(pf2e)).not.toContain('Charmed');
    expect(conditionList(pf2e)).toHaveLength(35);
  });
  it('has no 5e list for other systems', () => {
    ['coc', 'blades', 'vtm', 'daggerheart', 'custom'].forEach((id) => expect(conditionList(getSystem(id))).toEqual([]));
  });
  it('lists the PF2e names with no duplicates', () => {
    expect(new Set(PF2E_CONDITIONS).size).toBe(PF2E_CONDITIONS.length);
  });
});

describe('valued conditions', () => {
  it('knows which PF2e conditions carry a number', () => {
    expect(conditionMax(pf2e, 'Frightened')).toBe(4);
    expect(conditionMax(pf2e, 'Prone')).toBe(0);
  });
  it('starts a valued condition at 1 and plain ones without a number', () => {
    expect(addCondition([], pf2e, 'Frightened')).toEqual(['Frightened 1']);
    expect(addCondition([], pf2e, 'Prone')).toEqual(['Prone']);
  });
  it('does not add the same condition twice, even with a different value', () => {
    expect(addCondition(['Frightened 2'], pf2e, 'Frightened')).toEqual(['Frightened 2']);
  });
  it('accepts custom text', () => {
    expect(addCondition([], getSystem('custom'), ' Bleeding ')).toEqual(['Bleeding']);
    expect(addCondition(['x'], pf2e, '  ')).toEqual(['x']);
  });
  it('steps the value, caps it and removes it at zero', () => {
    expect(stepCondition(['Frightened 2'], pf2e, 'Frightened 2', 1)).toEqual(['Frightened 3']);
    expect(stepCondition(['Frightened 4'], pf2e, 'Frightened 4', 1)).toEqual(['Frightened 4']);
    expect(stepCondition(['Slowed 3'], pf2e, 'Slowed 3', 1)).toEqual(['Slowed 3']);
    expect(stepCondition(['Frightened 1', 'Prone'], pf2e, 'Frightened 1', -1)).toEqual(['Prone']);
    expect(stepCondition(['Prone'], pf2e, 'Prone', 1)).toEqual(['Prone']);
  });
  it('parses and names', () => {
    expect(parseCondition('Persistent Damage')).toEqual({ name: 'Persistent Damage', value: null });
    expect(conditionName('Dying 2')).toBe('Dying');
  });
});
