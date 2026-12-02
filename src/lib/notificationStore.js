// Tray notifications are kept per account in this browser's localStorage, so
// signing in as someone else on the same machine never shows the previous
// account's alerts (admin signup alerts included).

export const MAX_NOTIFICATIONS = 50;

// The old list was one shared key for whoever used the browser. It's deleted
// on load because it can hold admin-only data (signup emails).
export const LEGACY_KEY = 'gmos_notifications';

/** @param {string} uid */
export const storageKey = (uid) => `gmos_notifications:${uid}`;

/**
 * @param {Storage | undefined} storage
 * @param {string | null | undefined} uid
 * @returns {Array<any>}
 */
export function loadNotifications(storage, uid) {
  if (!storage || !uid) return [];
  try {
    const v = JSON.parse(storage.getItem(storageKey(uid)) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

/**
 * @param {Storage | undefined} storage
 * @param {string | null | undefined} uid
 * @param {Array<any>} items
 */
export function saveNotifications(storage, uid, items) {
  if (!storage || !uid) return;
  try { storage.setItem(storageKey(uid), JSON.stringify(items.slice(0, MAX_NOTIFICATIONS))); } catch { /* storage full or blocked */ }
}

/** @param {Storage | undefined} storage */
export function purgeLegacy(storage) {
  try { storage?.removeItem(LEGACY_KEY); } catch { /* storage blocked */ }
}
