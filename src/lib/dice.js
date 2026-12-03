// Small dice helpers shared by the rollers.

/**
 * A natural 20: one d20 (after advantage/disadvantage picks a die) showing 20.
 * Multi-die rolls like 2d20 don't count.
 * @param {{ sides?: number, rolls?: number[] } | null | undefined} roll
 */
export function isNat20(roll) {
  return !!roll && roll.sides === 20 && Array.isArray(roll.rolls) && roll.rolls.length === 1 && roll.rolls[0] === 20;
}
