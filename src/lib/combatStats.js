// Combat numbers from an entity, whatever shape it stores them in:
// - PCs (PlayerCharacterFields, D&D Beyond import): extra_data.ability_scores is an
//   object ({ dexterity: 14, … }), max_hit_points and armor_class are numbers.
// - Creatures (CreatureFields, Open5e import): extra_data.ability_scores is text
//   ("19 / 10 / 16 / 7 / 12 / 8", STR/DEX/CON/INT/WIS/CHA), hp is "97 (13d10 + 26)",
//   ac is "15 (natural armor)".
// Used by the Encounter page's Initiative Tracker and the GM Screen's Combat tab.

const leadingInt = (v) => {
  const m = /^\s*(\d+)/.exec(String(v ?? ''));
  return m ? parseInt(m[1], 10) : null;
};

/** DEX score, or null if the entity doesn't record one. */
export function dexScore(entity) {
  const scores = entity?.extra_data?.ability_scores;
  if (scores && typeof scores === 'object') {
    const n = Number(scores.dexterity ?? scores.dex ?? scores.DEX);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  if (scores) {
    const parts = String(scores).split(/[/,\s]+/).map(Number).filter((n) => !isNaN(n) && n > 0);
    if (parts.length >= 2) return parts[1];
  }
  const desc = entity?.description || '';
  const m = desc.match(/DEX\s+(\d+)/i) || desc.match(/Dexterity[:\s]+(\d+)/i);
  return m ? parseInt(m[1], 10) : null;
}

/** DEX modifier (0 when unknown). */
export function dexMod(entity) {
  const s = dexScore(entity);
  return s == null ? 0 : Math.floor((s - 10) / 2);
}

/** Maximum hit points, or null when the entity doesn't record them. */
export function maxHp(entity) {
  const x = entity?.extra_data || {};
  return leadingInt(x.max_hit_points) ?? leadingInt(x.hp);
}

/** Armor class, or null when unknown. */
export function armorClass(entity) {
  const x = entity?.extra_data || {};
  return leadingInt(x.armor_class) ?? leadingInt(x.ac);
}

/**
 * Entity types that count as combatants (offered in both initiative trackers).
 * One place to change when system packs bring their own creature types.
 */
export const COMBATANT_TYPES = ['player_character', 'npc', 'creature'];

export function isCombatantType(type) {
  return COMBATANT_TYPES.includes(type);
}

/**
 * Perception modifier (Pathfinder 2e), or null when the entity doesn't record one.
 * Accepts a number or text such as "+12", "12" or "Perception +12".
 */
export function perceptionMod(entity) {
  const v = entity?.extra_data?.perception;
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const m = /([+\-−]?\s*\d+)/.exec(String(v));
  if (!m) return null;
  const n = parseInt(m[1].replace(/−/g, '-').replace(/\s/g, ''), 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * What an entity adds to its initiative roll: { mod, known, label }. 5e rolls d20 + Dex,
 * Pathfinder 2e d20 + Perception; `known` is false when the entity stores no such number
 * (the PF2e tracker then lets the GM type it).
 */
export function initiativeMod(entity, system) {
  if (system?.initiativeStat === 'perception') {
    const p = perceptionMod(entity);
    return { mod: p ?? 0, known: p != null, label: 'Perception' };
  }
  const score = dexScore(entity);
  return { mod: score == null ? 0 : Math.floor((score - 10) / 2), known: score != null, label: 'DEX' };
}

/** Signed text for a modifier: 3 -> "+3", -1 -> "-1", 0 -> "+0". */
export function signed(n) {
  return n >= 0 ? `+${n}` : `${n}`;
}
