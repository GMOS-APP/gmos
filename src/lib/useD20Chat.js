import { useCallback, useSyncExternalStore } from 'react';
import { restoreTurns, D20_SAVED_TURNS } from '@/lib/d20';

// The Ask D20 conversation lives outside the window, so closing and reopening
// it keeps the chat, and an ask still streaming finishes in the background.
// Saved per user and campaign in this tab's sessionStorage only: never sent to
// the server, gone when the tab closes, cleared by "New chat".
const EMPTY = [];
const chats = new Map();
const controllers = new Map();
const listeners = new Set();
const storageKey = (key) => `gmos_d20_chat:${key}`;

function load(key) {
  try { return restoreTurns(JSON.parse(sessionStorage.getItem(storageKey(key)) || '[]')); } catch { return []; }
}
function persist(key, turns) {
  try {
    if (turns.length) sessionStorage.setItem(storageKey(key), JSON.stringify(turns.slice(-D20_SAVED_TURNS)));
    else sessionStorage.removeItem(storageKey(key));
  } catch { /* storage full or blocked: the chat still works for this visit */ }
}

export function getChat(key) {
  if (!key) return EMPTY;
  if (!chats.has(key)) chats.set(key, load(key));
  return chats.get(key);
}

export function setChat(key, update) {
  if (!key) return;
  const next = typeof update === 'function' ? update(getChat(key)) : update;
  chats.set(key, next);
  persist(key, next);
  listeners.forEach((l) => l());
}

/** The AbortController of the ask in flight for this chat (kept across window close). */
export function chatController(key, ctrl) {
  if (ctrl !== undefined) { if (ctrl) controllers.set(key, ctrl); else controllers.delete(key); }
  return controllers.get(key) || null;
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

/** @returns {[any[], (update: any) => void]} */
export function useD20Chat(key) {
  const turns = useSyncExternalStore(subscribe, () => getChat(key));
  const set = useCallback((update) => setChat(key, update), [key]);
  return [turns, set];
}
