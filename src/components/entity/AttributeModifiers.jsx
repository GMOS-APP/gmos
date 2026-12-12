import React from 'react';

const ATTRS = ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA'];

/** "+4 / +2 / +3 / -1 / +1 / +0" -> six signed strings, or null if it isn't six numbers. */
export function parseModifiers(text) {
  const nums = String(text ?? '')
    .split(/[\s/,;]+/)
    .map((t) => t.replace(/−/g, '-'))
    .filter((t) => /^[+-]?\d+$/.test(t))
    .map((t) => parseInt(t, 10));
  if (nums.length < 6) return null;
  return nums.slice(0, 6).map((n) => (n >= 0 ? `+${n}` : `${n}`));
}

// Pathfinder 2e attribute modifiers (not 3-18 scores): shown as-is, no derived math.
export default function AttributeModifiers({ text }) {
  const mods = parseModifiers(text);
  if (!mods) return null;
  return (
    <div className="pt-3 border-t dark:border-zinc-800 border-zinc-200">
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
        {ATTRS.map((name, i) => (
          <div key={name} className="flex flex-col items-center gap-0.5 p-2 rounded-lg dark:bg-zinc-900/60 dark:border dark:border-zinc-800 bg-zinc-100 border border-zinc-300">
            <span className="text-[10px] uppercase tracking-wider dark:text-zinc-500 text-zinc-500 font-semibold">{name}</span>
            <span className="text-base font-bold dark:text-zinc-200 text-zinc-900">{mods[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
