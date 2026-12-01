import { useCallback, useEffect, useRef, useState } from 'react';
import { callAdmin } from '@/lib/adminApi';

// In-app new-signup alerts for admins. Markers live in this browser's
// localStorage (a per-viewer convenience: worst case, a cleared browser just
// restarts from "now" instead of replaying old signups).
export const ALERTED_KEY = 'gmos_signups_alerted_at';   // last signup a notification was raised for
export const ALERTED_IDS_KEY = 'gmos_signups_alerted_ids'; // ids already announced (JSON array)
export const REVIEWED_KEY = 'gmos_signups_reviewed_at'; // last visit to Admin → Users
export const DESKTOP_KEY = 'gmos_signup_desktop_alerts'; // '1' = also show OS notifications
export const REVIEWED_EVENT = 'gmos:signups-reviewed';
const POLL_MS = 2 * 60 * 1000;

export function readMarker(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** Returns the stored marker, initialising it to now on first use so old signups don't flood in. */
export function ensureMarker(key) {
  const v = readMarker(key);
  if (v && Number.isFinite(Date.parse(v))) return v;
  const now = new Date().toISOString();
  writeMarker(key, now);
  return now;
}

export function writeMarker(key, iso) {
  try { localStorage.setItem(key, iso); } catch { /* storage blocked: alerts just restart from now */ }
}

export function desktopAlertsEnabled() {
  return readMarker(DESKTOP_KEY) === '1' && typeof Notification !== 'undefined' && Notification.permission === 'granted';
}

/** Mark every signup so far as reviewed (Admin → Users calls this on open). */
export function markSignupsReviewed() {
  writeMarker(REVIEWED_KEY, new Date().toISOString());
  try { window.dispatchEvent(new Event(REVIEWED_EVENT)); } catch { /* non-browser */ }
}

/**
 * Polls admin-api for signups newer than the marker in `markerKey` while the tab
 * is visible (every 2 minutes and on focus), or also while hidden if
 * `pollWhenHidden()` returns true. Does nothing unless `enabled`.
 * @param {string} markerKey
 * @param {{ enabled?: boolean, onResult?: (r: { signups: Array<any>, total: number }) => void, pollWhenHidden?: () => boolean }} [opts]
 * @returns {{ signups: Array<any>, total: number, refresh: () => void }}
 */
export function useRecentSignups(markerKey, { enabled = true, onResult, pollWhenHidden } = {}) {
  const [state, setState] = useState({ signups: [], total: 0 });
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const pollHiddenRef = useRef(pollWhenHidden);
  pollHiddenRef.current = pollWhenHidden;
  const inFlight = useRef(false);

  const refresh = useCallback(async () => {
    if (!enabled || inFlight.current) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden' && !pollHiddenRef.current?.()) return;
    inFlight.current = true;
    try {
      const since = ensureMarker(markerKey);
      const res = await callAdmin({ action: 'recent-signups', since });
      const next = { signups: res.signups || [], total: res.total || 0 };
      setState(next);
      onResultRef.current?.(next);
    } catch {
      /* transient (offline, token refresh): try again next tick */
    } finally {
      inFlight.current = false;
    }
  }, [enabled, markerKey]);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    const id = setInterval(refresh, POLL_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', refresh);
    window.addEventListener(REVIEWED_EVENT, refresh);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(REVIEWED_EVENT, refresh);
    };
  }, [enabled, refresh]);

  return { ...state, refresh };
}
