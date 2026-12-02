import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { loadNotifications, saveNotifications, purgeLegacy, MAX_NOTIFICATIONS } from '@/lib/notificationStore';

const NotificationContext = createContext(null);
export const useNotifications = () => useContext(NotificationContext);

let counter = 0;
const storage = () => (typeof localStorage === 'undefined' ? undefined : localStorage);

// System notifications for the signed-in account, persisted across navigation
// and reloads (per account; see notificationStore). Components raise events via
// useNotifications().notify(...). Signed out, the list is empty and notify is a no-op.
export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.id || null;
  const [state, setState] = useState(() => ({ uid, items: loadNotifications(storage(), uid) }));

  // Switched account (or signed in/out): show that account's list, never the previous one's.
  if (state.uid !== uid) setState({ uid, items: loadNotifications(storage(), uid) });
  const items = state.uid === uid ? state.items : [];

  useEffect(() => { purgeLegacy(storage()); }, []);

  useEffect(() => {
    saveNotifications(storage(), state.uid, state.items);
  }, [state]);

  // `campaign` (optional): the campaign name, shown as a tag in the tray.
  const notify = useCallback(({ title, body = '', type = 'info', campaign = '' }) => {
    if (!title) return;
    setState((prev) => (prev.uid ? {
      uid: prev.uid,
      items: [
        { id: `${Date.now()}-${counter++}`, title, body, type, campaign, ts: Date.now(), read: false },
        ...prev.items,
      ].slice(0, MAX_NOTIFICATIONS),
    } : prev));
  }, []);

  const markAllRead = useCallback(() => setState((prev) => ({ ...prev, items: prev.items.map((n) => ({ ...n, read: true })) })), []);
  const clear = useCallback(() => setState((prev) => ({ ...prev, items: [] })), []);

  const unread = items.reduce((n, i) => n + (i.read ? 0 : 1), 0);

  return (
    <NotificationContext.Provider value={{ items, unread, notify, markAllRead, clear }}>
      {children}
    </NotificationContext.Provider>
  );
}
