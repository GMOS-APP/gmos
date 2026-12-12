import { getSystem } from '@/lib/systems'
import { describe, it, expect } from 'vitest';
import { combatantTypes, mentionCreateTypes } from './typeResolution';

describe('combatantTypes', () => {
  it('keeps the built-ins for 5e, pf2e, custom and unknown systems', () => {
    for (const s of ['dnd5e', 'pf2e', 'custom', undefined]) {
      expect(combatantTypes(s, null)).toEqual(['player_character', 'npc', 'creature']);
    }
  });
  it('uses the pack types for system packs', () => {
    expect(combatantTypes('coc', null)).toEqual(['coc_investigator', 'coc_npc', 'coc_entity']);
    expect(combatantTypes('daggerheart', null)).toContain('dh_adversary');
  });
  it('filters to enabled types', () => {
    expect(combatantTypes('blades', ['blades_npc', 'blades_crew'])).toEqual(['blades_npc']);
  });
  it('accepts a system config (what useCampaign().system returns)', () => {
    expect(combatantTypes(getSystem({ system: 'coc' }), null)).toContain('coc_investigator')
    expect(combatantTypes(getSystem({ system: 'dnd5e' }), null)).toEqual(['player_character', 'npc', 'creature'])
  })
  it('accepts a campaign object', () => {
    expect(combatantTypes({ system: 'vtm' }, null)).toContain('vtm_vampire');
  });
});

describe('mentionCreateTypes', () => {
  it('stays npc-only for 5e', () => {
    expect(mentionCreateTypes('dnd5e', ['npc', 'creature'])).toEqual(['npc']);
  });
  it('defaults to the pack NPC type then offers the other enabled types', () => {
    expect(mentionCreateTypes('coc', ['coc_investigator', 'coc_npc', 'coc_clue']))
      .toEqual(['coc_npc', 'coc_investigator', 'coc_clue']);
  });
  it('falls back to the first enabled type when the NPC type is off', () => {
    expect(mentionCreateTypes('vtm', ['vtm_vampire'])).toEqual(['vtm_vampire']);
  });
  it('offers the pack types when nothing is filtered', () => {
    expect(mentionCreateTypes('blades', null)[0]).toBe('blades_npc');
  });
});
