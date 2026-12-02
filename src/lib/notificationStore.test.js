import { describe, it, expect, beforeEach } from 'vitest';
import { loadNotifications, saveNotifications, purgeLegacy, storageKey, LEGACY_KEY, MAX_NOTIFICATIONS } from './notificationStore';

function memoryStorage() {
  const m = new Map();
  return /** @type {any} */ ({
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    _map: m,
  });
}

describe('notificationStore', () => {
  /** @type {any} */
  let s;
  beforeEach(() => { s = memoryStorage(); });

  it('keeps each account’s notifications separate', () => {
    saveNotifications(s, 'admin', [{ id: 1, title: 'New signup' }]);
    saveNotifications(s, 'player', [{ id: 2, title: 'Session #1 started' }]);
    expect(loadNotifications(s, 'admin').map((n) => n.title)).toEqual(['New signup']);
    expect(loadNotifications(s, 'player').map((n) => n.title)).toEqual(['Session #1 started']);
  });

  it('has nothing when signed out and never writes without an account', () => {
    saveNotifications(s, null, [{ id: 1 }]);
    expect(s._map.size).toBe(0);
    expect(loadNotifications(s, null)).toEqual([]);
  });

  it('ignores the old shared list and deletes it', () => {
    s.setItem(LEGACY_KEY, JSON.stringify([{ id: 1, title: 'New signup' }]));
    expect(loadNotifications(s, 'someone')).toEqual([]);
    purgeLegacy(s);
    expect(s.getItem(LEGACY_KEY)).toBeNull();
  });

  it('caps the list and survives bad data', () => {
    saveNotifications(s, 'u', Array.from({ length: MAX_NOTIFICATIONS + 10 }, (_, i) => ({ id: i })));
    expect(loadNotifications(s, 'u')).toHaveLength(MAX_NOTIFICATIONS);
    s.setItem(storageKey('u'), '{not json');
    expect(loadNotifications(s, 'u')).toEqual([]);
    s.setItem(storageKey('u'), '{"a":1}');
    expect(loadNotifications(s, 'u')).toEqual([]);
  });
});
