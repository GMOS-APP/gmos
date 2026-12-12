import { describe, it, expect } from 'vitest'
import { dexMod, maxHp, armorClass } from './combatStats'

const pc = { entity_type: 'player_character', extra_data: { ability_scores: { strength: 8, dexterity: 16 }, max_hit_points: '28', armor_class: 15 } }
const creature = { entity_type: 'creature', extra_data: { ability_scores: '19 / 10 / 16 / 7 / 12 / 8', hp: '97 (13d10 + 26)', ac: '15 (natural armor)' } }

describe('combat stats from entities', () => {
  it('reads a PC (object ability scores, numeric HP and AC)', () => {
    expect(dexMod(pc)).toBe(3)
    expect(maxHp(pc)).toBe(28)
    expect(armorClass(pc)).toBe(15)
  })
  it('reads a creature (text ability scores, HP and AC with notes)', () => {
    expect(dexMod({ extra_data: { ability_scores: '10 / 14 / 12 / 8 / 10 / 10' } })).toBe(2)
    expect(dexMod(creature)).toBe(0)
    expect(maxHp(creature)).toBe(97)
    expect(armorClass(creature)).toBe(15)
  })
  it('falls back to the description, then to unknown', () => {
    expect(dexMod({ description: 'STR 10, DEX 8, CON 12' })).toBe(-1)
    expect(dexMod({})).toBe(0)
    expect(maxHp({ extra_data: {} })).toBeNull()
    expect(armorClass(null)).toBeNull()
  })
})
