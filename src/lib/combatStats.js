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
