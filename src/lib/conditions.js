// Condition lists for the combat trackers, per system (`system.conditionSet`).
// A condition on a combatant is a plain string, so saved fights keep loading:
// "Prone", or for a valued PF2e condition "Frightened 2".

// 5e: the SRD conditions (Exhaustion is a level, tracked as a valued condition too).
export const DND5E_CONDITIONS = [
  'Blinded', 'Charmed', 'Deafened', 'Exhaustion', 'Frightened', 'Grappled',
  'Incapacitated', 'Invisible', 'Paralyzed', 'Petrified', 'Poisoned', 'Prone',
  'Restrained', 'Stunned', 'Unconscious',
];

// PF2e: Player Core (Remaster) names, checked against Archives of Nethys.
export const PF2E_CONDITIONS = [
  'Blinded', 'Clumsy', 'Concealed', 'Confused', 'Controlled', 'Dazzled', 'Deafened', 'Doomed',
  'Drained', 'Dying', 'Encumbered', 'Enfeebled', 'Fascinated', 'Fatigued', 'Fleeing', 'Frightened',
  'Grabbed', 'Hidden', 'Immobilized', 'Invisible', 'Observed', 'Off-Guard', 'Paralyzed',
  'Persistent Damage', 'Petrified', 'Prone', 'Quickened', 'Restrained', 'Sickened', 'Slowed',
  'Stunned', 'Stupefied', 'Unconscious', 'Undetected', 'Wounded',
];

// Conditions that carry a number, and the highest value the GM can set.
const VALUED = {
  dnd5e: { Exhaustion: 6 },
  pf2e: {
    Clumsy: 4, Doomed: 4, Drained: 4, Dying: 4, Enfeebled: 4, Frightened: 4,
    Sickened: 4, Slowed: 3, Stunned: 4, Stupefied: 4, Wounded: 3,
  },
};

const LISTS = { dnd5e: DND5E_CONDITIONS, pf2e: PF2E_CONDITIONS };

/** Preset conditions for a system config; empty for systems without a list. */
export function conditionList(system) {
  return LISTS[system?.conditionSet] || [];
}

/** Highest value of a valued condition for this system, or 0 when it has no number. */
export function conditionMax(system, name) {
  return VALUED[system?.conditionSet]?.[name] || 0;
}

/** Splits "Frightened 2" into { name: 'Frightened', value: 2 }; value is null when absent. */
export function parseCondition(text) {
  const m = /^(.*?)\s+(\d+)$/.exec(String(text ?? '').trim());
  return m ? { name: m[1], value: parseInt(m[2], 10) } : { name: String(text ?? '').trim(), value: null };
}

export function formatCondition(name, value) {
  return value == null ? name : `${name} ${value}`;
}

/** Display name without the number, for "already applied" checks. */
export function conditionName(text) {
  return parseCondition(text).name;
}

/**
 * Applies a preset or custom condition to a list. Valued conditions start at 1.
 * Adding one that is already there changes nothing.
 */
export function addCondition(list, system, name) {
  const clean = String(name ?? '').trim();
  if (!clean) return list;
  if (list.some((c) => conditionName(c).toLowerCase() === clean.toLowerCase())) return list;
  return [...list, conditionMax(system, clean) ? formatCondition(clean, 1) : clean];
}

/** Raises or lowers a valued condition. Going below 1 removes it; above the max is capped. */
export function stepCondition(list, system, text, delta) {
  const { name, value } = parseCondition(text);
  if (value == null) return list;
  const next = value + delta;
  if (next < 1) return list.filter((c) => c !== text);
  const max = conditionMax(system, name) || next;
  return list.map((c) => (c === text ? formatCondition(name, Math.min(max, next)) : c));
}
