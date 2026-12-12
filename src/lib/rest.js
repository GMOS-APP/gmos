// Party resources after a rest. State is { [characterId]: { hp: {current, max}, counters: [{ name, used, max, rest? }] } }.
// A counter's `rest` is 'short' (comes back on a short or long rest, e.g. Action Surge, Ki)
// or 'long' (the default, and what every counter saved before this field existed means).

/** A short rest restores nothing automatically (HP comes from spending Hit Dice); only short-rest counters reset. */
export function applyShortRest(state) {
  return Object.fromEntries(
    Object.entries(state || {}).map(([id, ch]) => [id, {
      ...ch,
      counters: (ch.counters || []).map((c) => (c.rest === 'short' ? { ...c, used: 0 } : c)),
    }]),
  );
}

/** A long rest restores all HP and every counter. */
export function applyLongRest(state) {
  return Object.fromEntries(
    Object.entries(state || {}).map(([id, ch]) => [id, {
      ...ch,
      hp: { ...ch.hp, current: ch.hp.max },
      counters: (ch.counters || []).map((c) => ({ ...c, used: 0 })),
    }]),
  );
}
