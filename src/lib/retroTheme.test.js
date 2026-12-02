import { describe, it, expect, beforeEach } from 'vitest';
import { setRetro, isRetroSaved, applySavedRetro, RETRO_CLASS } from './retroTheme';

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
function fakeRoot(classes = []) {
  const set = new Set(classes);
  return {
    classList: {
      contains: (c) => set.has(c),
      add: (c) => set.add(c),
      remove: (c) => set.delete(c),
      toggle: (c, on) => (on ? set.add(c) : set.delete(c)),
    },
    has: (c) => set.has(c),
  };
}

describe('retro theme', () => {
  let storage;
  beforeEach(() => { storage = fakeStorage(); });

  it('turns on, forces light, and restores dark when turned off', () => {
    const root = fakeRoot(['dark']);
    setRetro(true, { root, storage });
    expect(root.has(RETRO_CLASS)).toBe(true);
    expect(root.has('dark')).toBe(false);
    expect(isRetroSaved(storage)).toBe(true);

    setRetro(false, { root, storage });
    expect(root.has(RETRO_CLASS)).toBe(false);
    expect(root.has('dark')).toBe(true);
    expect(isRetroSaved(storage)).toBe(false);
  });

  it('leaves light mode alone when it was light before', () => {
    const root = fakeRoot();
    setRetro(true, { root, storage });
    setRetro(false, { root, storage });
    expect(root.has('dark')).toBe(false);
  });

  it('re-applies a saved theme on load', () => {
    storage.setItem('gmos_theme98', '1');
    const root = fakeRoot(['dark']);
    applySavedRetro({ root, storage });
    expect(root.has(RETRO_CLASS)).toBe(true);
    expect(root.has('dark')).toBe(false);
  });
});
