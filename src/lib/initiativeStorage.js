// The Encounter page's Initiative Tracker keeps its fight in localStorage, one entry per
// encounter, so a reload doesn't lose it (the GM Screen's Combat tab does the same per campaign).

export const initiativeKey = (encounterId) => (encounterId ? `gmos_initiative_${encounterId}` : null);

const EMPTY = { combatants: [], currentTurn: 0, round: 1, combatStarted: false, lastRolls: {} };

/** Saved state for an encounter, or a fresh one. Bad or missing data gives the fresh state. */
export function loadInitiativeState(encounterId, storage = globalThis.localStorage) {
  const key = initiativeKey(encounterId);
  if (!key || !storage) return { ...EMPTY };
  try {
    const raw = JSON.parse(storage.getItem(key) || 'null');
    if (!raw || !Array.isArray(raw.combatants)) return { ...EMPTY };
    return {
      combatants: raw.combatants,
      currentTurn: Number.isInteger(raw.currentTurn) && raw.currentTurn >= 0 ? raw.currentTurn : 0,
      round: Number.isInteger(raw.round) && raw.round >= 1 ? raw.round : 1,
      combatStarted: !!raw.combatStarted,
      lastRolls: raw.lastRolls && typeof raw.lastRolls === 'object' ? raw.lastRolls : {},
    };
  } catch {
    return { ...EMPTY };
  }
}

export function saveInitiativeState(encounterId, state, storage = globalThis.localStorage) {
  const key = initiativeKey(encounterId);
  if (!key || !storage) return;
  try {
    // An empty tracker needs no entry.
    if (!state.combatants.length) storage.removeItem(key);
    else storage.setItem(key, JSON.stringify(state));
  } catch { /* storage full or blocked: the fight just isn't remembered */ }
}

export function clearInitiativeState(encounterId, storage = globalThis.localStorage) {
  const key = initiativeKey(encounterId);
  if (!key || !storage) return;
  try { storage.removeItem(key); } catch { /* ignore */ }
}
