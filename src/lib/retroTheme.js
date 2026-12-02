// GM/OS 98 — a hidden retro-desktop theme (an easter egg unlocked from the
// command palette, like Deep Delve). It's a class on <html>; the look lives in
// src/components/easter/retro98.css. The theme is light-only, so turning it on
// remembers whether dark mode was on and restores it when switched off.

export const RETRO_KEY = 'gmos_theme98';
const PREV_DARK_KEY = 'gmos_theme98_prev_dark';
export const RETRO_CLASS = 'theme-98';

const store = () => {
  try { return window.localStorage; } catch { return null; }
};

/** Whether the retro theme is saved as on. */
export function isRetroSaved(storage = store()) {
  try { return storage?.getItem(RETRO_KEY) === '1'; } catch { return false; }
}

/**
 * Turn the retro theme on or off: toggles the <html> class, persists it, and
 * forces light mode while on (restoring the previous mode when off).
 * @returns {boolean} the new state
 */
export function setRetro(on, { root = document.documentElement, storage = store() } = {}) {
  root.classList.toggle(RETRO_CLASS, on);
  try {
    if (on) {
      storage?.setItem(RETRO_KEY, '1');
      storage?.setItem(PREV_DARK_KEY, root.classList.contains('dark') ? '1' : '0');
      root.classList.remove('dark');
    } else {
      storage?.removeItem(RETRO_KEY);
      if (storage?.getItem(PREV_DARK_KEY) === '1') root.classList.add('dark');
      storage?.removeItem(PREV_DARK_KEY);
    }
  } catch { /* storage unavailable: the class still applies for this visit */ }
  return on;
}

/** Re-apply a saved retro theme on load. */
export function applySavedRetro(opts = {}) {
  const storage = opts.storage ?? store();
  if (isRetroSaved(storage)) {
    const root = opts.root ?? document.documentElement;
    root.classList.add(RETRO_CLASS);
    root.classList.remove('dark');
  }
}

/** The command-palette words that unlock it. */
export const RETRO_WORDS = ['1998', 'gmos98'];
