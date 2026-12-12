// Encounter-building math, kept pure so it can be tested. Three rule sets:
// - 'dmg2014': D&D 5e 2014 DMG (XP thresholds per level, monster-count multiplier, party-size shift).
// - 'dmg2024': D&D 5e 2024 DMG / SRD 5.2 (XP budget per character by level; no multiplier).
//   Table checked against SRD 5.2 "Gameplay Toolbox > Building Combat Encounters".
// - Pathfinder 2e (GM Core "Building Encounters"): creature XP by level relative to the party,
//   a budget for four PCs and a per-PC adjustment. Checked against Archives of Nethys (GM Core, Combat Threats).

// ── D&D 5e, 2014 DMG ───────────────────────────────────────────────────────

// XP thresholds per character level: [Easy, Medium, Hard, Deadly]
export const XP_THRESHOLDS_2014 = {
  1: [25, 50, 75, 100], 2: [50, 100, 150, 200],
  3: [75, 150, 225, 400], 4: [125, 250, 375, 500],
  5: [250, 500, 750, 1100], 6: [300, 600, 900, 1400],
  7: [350, 750, 1100, 1700], 8: [450, 900, 1400, 2100],
  9: [550, 1100, 1600, 2400], 10: [600, 1200, 1900, 2800],
  11: [800, 1600, 2400, 3600], 12: [1000, 2000, 3000, 4500],
  13: [1100, 2200, 3400, 5100], 14: [1250, 2500, 3800, 5700],
  15: [1400, 2800, 4300, 6400], 16: [1600, 3200, 4800, 7200],
  17: [2000, 3900, 5900, 8800], 18: [2100, 4200, 6300, 9500],
  19: [2400, 4900, 7300, 10900], 20: [2800, 5700, 8500, 12700],
};

export const DIFFICULTY_LABELS_2014 = ['Easy', 'Medium', 'Hard', 'Deadly'];

// Challenge rating to XP (same in 2014 and 2024).
export const CR_XP = {
  '0': 10, '1/8': 25, '1/4': 50, '1/2': 100,
  '1': 200, '2': 450, '3': 700, '4': 1100, '5': 1800,
  '6': 2300, '7': 2900, '8': 3900, '9': 5000, '10': 5900,
  '11': 7200, '12': 8400, '13': 10000, '14': 11500, '15': 13000,
  '16': 15000, '17': 18000, '18': 20000, '19': 22000, '20': 25000,
  '21': 33000, '22': 41000, '23': 50000, '24': 62000, '25': 75000,
  '26': 90000, '27': 105000, '28': 120000, '29': 135000, '30': 155000,
};

export const CR_LIST = Object.keys(CR_XP);

// Monster-count multiplier steps, lowest to highest.
export const MULTIPLIER_STEPS = [0.5, 1, 1.5, 2, 2.5, 3, 4];

/** Index into MULTIPLIER_STEPS for a monster count (before the party-size shift). */
function baseMultiplierIndex(monsterCount) {
  if (monsterCount <= 1) return 1; // x1
  if (monsterCount === 2) return 2; // x1.5
  if (monsterCount <= 6) return 3; // x2
  if (monsterCount <= 10) return 4; // x2.5
  if (monsterCount <= 14) return 5; // x3
  return 6; // x4
}

/**
 * 2014 DMG multiplier for the number of monsters. With fewer than 3 PCs use the
 * next higher multiplier; with 6 or more use the next lower one.
 */
export function monsterMultiplier(monsterCount, partySize = 4) {
  let i = baseMultiplierIndex(monsterCount);
  if (partySize < 3) i += 1;
  else if (partySize >= 6) i -= 1;
  return MULTIPLIER_STEPS[Math.max(0, Math.min(MULTIPLIER_STEPS.length - 1, i))];
}

const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * Normalizes party input. A party is a list of groups: { level, count }, e.g.
 * [{ level: 5, count: 3 }, { level: 6, count: 1 }]. Levels clamp to 1-20; groups
 * with no characters are dropped.
 */
export function normalizeParty(groups) {
  return (Array.isArray(groups) ? groups : [])
    .map((g) => ({
      level: Math.max(1, Math.min(20, toInt(g?.level, 1))),
      count: Math.max(0, toInt(g?.count, 0)),
    }))
    .filter((g) => g.count > 0);
}

export function partySize(groups) {
  return normalizeParty(groups).reduce((s, g) => s + g.count, 0);
}

/** Raw XP of a monster list: [{ cr, count }]. Unknown CRs count as 0. */
export function monsterXp(monsters) {
  return (Array.isArray(monsters) ? monsters : []).reduce((sum, m) => {
    const xp = CR_XP[String(m?.cr)] || 0;
    const count = Math.max(0, toInt(m?.count, 1));
    return sum + xp * count;
  }, 0);
}

export function monsterCount(monsters) {
  return (Array.isArray(monsters) ? monsters : []).reduce((s, m) => s + Math.max(0, toInt(m?.count, 1)), 0);
}

/** Party XP thresholds [Easy, Medium, Hard, Deadly], summed over every character. */
export function thresholds2014(groups) {
  return normalizeParty(groups).reduce(
    (acc, g) => acc.map((v, i) => v + XP_THRESHOLDS_2014[g.level][i] * g.count),
    [0, 0, 0, 0],
  );
}

/** Rates adjusted XP against party thresholds: 'Trivial' | 'Easy' | 'Medium' | 'Hard' | 'Deadly'. */
export function rate2014(adjustedXp, partyThresholds) {
  let label = 'Trivial';
  DIFFICULTY_LABELS_2014.forEach((l, i) => { if (adjustedXp >= partyThresholds[i]) label = l; });
  return label;
}

export function calc2014({ party, monsters }) {
  const size = partySize(party);
  const rawXp = monsterXp(monsters);
  const count = monsterCount(monsters);
  const multiplier = monsterMultiplier(count, size);
  const adjustedXp = Math.round(rawXp * multiplier);
  const partyThresholds = thresholds2014(party);
  return {
    rules: 'dmg2014',
    partySize: size,
    thresholds: partyThresholds,
    rawXp,
    monsterCount: count,
    multiplier,
    adjustedXp,
    difficulty: rawXp > 0 && size > 0 ? rate2014(adjustedXp, partyThresholds) : null,
  };
}

// ── D&D 5e, 2024 DMG ───────────────────────────────────────────────────────

// XP budget per character by level: [Low, Moderate, High]
export const XP_BUDGET_2024 = {
  1: [50, 75, 100], 2: [100, 150, 200], 3: [150, 225, 400], 4: [250, 375, 500],
  5: [500, 750, 1100], 6: [600, 1000, 1400], 7: [750, 1300, 1700], 8: [1000, 1700, 2100],
  9: [1300, 2000, 2600], 10: [1600, 2300, 3100], 11: [1900, 2900, 4100], 12: [2200, 3700, 4700],
  13: [2600, 4200, 5400], 14: [2900, 4900, 6200], 15: [3300, 5400, 7800], 16: [3800, 6100, 9800],
  17: [4500, 7200, 11700], 18: [5000, 8700, 14200], 19: [5500, 10700, 17200], 20: [6400, 13200, 22000],
};

export const DIFFICULTY_LABELS_2024 = ['Low', 'Moderate', 'High'];

export function budgets2024(groups) {
  return normalizeParty(groups).reduce(
    (acc, g) => acc.map((v, i) => v + XP_BUDGET_2024[g.level][i] * g.count),
    [0, 0, 0],
  );
}

/** 'Below Low' | 'Low' | 'Moderate' | 'High', by the highest budget the total reaches. */
export function rate2024(totalXp, partyBudgets) {
  let label = 'Below Low';
  DIFFICULTY_LABELS_2024.forEach((l, i) => { if (totalXp >= partyBudgets[i]) label = l; });
  return label;
}

export function calc2024({ party, monsters }) {
  const size = partySize(party);
  const totalXp = monsterXp(monsters);
  const partyBudgets = budgets2024(party);
  return {
    rules: 'dmg2024',
    partySize: size,
    budgets: partyBudgets,
    totalXp,
    difficulty: totalXp > 0 && size > 0 ? rate2024(totalXp, partyBudgets) : null,
  };
}

// ── Pathfinder 2e (GM Core) ────────────────────────────────────────────────

// Creature XP by (creature level - party level).
export const PF2E_CREATURE_XP = { '-4': 10, '-3': 15, '-2': 20, '-1': 30, '0': 40, '1': 60, '2': 80, '3': 120, '4': 160 };

// Encounter budget for 4 PCs and the adjustment per PC beyond or below 4 (GM Core Table 10-1).
export const PF2E_THREATS = [
  { key: 'trivial', label: 'Trivial', budget: 40, perCharacter: 10 },
  { key: 'low', label: 'Low', budget: 60, perCharacter: 20 },
  { key: 'moderate', label: 'Moderate', budget: 80, perCharacter: 20 },
  { key: 'severe', label: 'Severe', budget: 120, perCharacter: 30 },
  { key: 'extreme', label: 'Extreme', budget: 160, perCharacter: 40 },
];

/** XP of one creature, or null when it is more than 4 levels below or above the party. */
export function pf2eCreatureXp(creatureLevel, partyLevel) {
  const diff = toInt(creatureLevel, NaN) - toInt(partyLevel, NaN);
  if (!Number.isFinite(diff)) return null;
  return PF2E_CREATURE_XP[String(diff)] ?? null;
}

/** Budgets for a party of any size: [{ key, label, budget }], never below 0. */
export function pf2eBudgets(partySizeValue) {
  const size = Math.max(1, toInt(partySizeValue, 4));
  return PF2E_THREATS.map((t) => ({
    key: t.key,
    label: t.label,
    budget: Math.max(0, t.budget + (size - 4) * t.perCharacter),
  }));
}

/** Highest threat whose budget the total reaches; 'Trivial' below the Low budget. */
export function pf2eRate(totalXp, partySizeValue) {
  const list = pf2eBudgets(partySizeValue);
  let label = 'Trivial';
  list.slice(1).forEach((t) => { if (totalXp >= t.budget) label = t.label; });
  return label;
}

/**
 * creatures: [{ level, count }]. Returns total XP, the party's budgets and a
 * list of creatures outside the -4..+4 range (they have no XP value in GM Core).
 */
export function calcPf2e({ partyLevel, partySize: size, creatures }) {
  const pl = Math.max(1, Math.min(20, toInt(partyLevel, 1)));
  const n = Math.max(1, toInt(size, 4));
  let totalXp = 0;
  const outOfRange = [];
  (Array.isArray(creatures) ? creatures : []).forEach((c, i) => {
    const count = Math.max(0, toInt(c?.count, 1));
    const xp = pf2eCreatureXp(c?.level, pl);
    if (xp == null) { if (c?.level !== '' && c?.level != null) outOfRange.push(i); return; }
    totalXp += xp * count;
  });
  return {
    rules: 'pf2e',
    partyLevel: pl,
    partySize: n,
    budgets: pf2eBudgets(n),
    totalXp,
    outOfRange,
    difficulty: totalXp > 0 ? pf2eRate(totalXp, n) : null,
  };
}
