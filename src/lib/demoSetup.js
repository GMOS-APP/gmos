import { useSyncExternalStore } from 'react';

// Tiny shared flag: true while the new-account demo campaign is being seeded in
// the background (AuthContext sets it, CampaignList reads it). It always clears
// itself after TIMEOUT_MS so a slow or failed seed never leaves a spinner up.
export const DEMO_SETUP_TIMEOUT_MS = 20000;

let active = false;
let timer = null;
const listeners = new Set();

function set(next) {
  if (active === next) return;
  active = next;
  listeners.forEach((l) => l());
}

export function beginDemoSetup(timeoutMs = DEMO_SETUP_TIMEOUT_MS) {
  clearTimeout(timer);
  timer = setTimeout(endDemoSetup, timeoutMs);
  set(true);
}

export function endDemoSetup() {
  clearTimeout(timer);
  timer = null;
  set(false);
}

export function isDemoSetupActive() { return active; }

function subscribe(l) { listeners.add(l); return () => listeners.delete(l); }

/** @returns {boolean} true while the demo campaign is being created. */
export function useDemoSetup() {
  return useSyncExternalStore(subscribe, isDemoSetupActive, () => false);
}

// The "Open the demo" button hands the tour request to the Layout that mounts on
// the demo's dashboard (a one-shot sessionStorage flag survives that navigation).
const TOUR_KEY = 'gmos_start_tour';
export function requestTourOnNextPage() {
  try { sessionStorage.setItem(TOUR_KEY, '1'); } catch { /* ignore */ }
}
export function consumeTourRequest() {
  try {
    const v = sessionStorage.getItem(TOUR_KEY) === '1';
    if (v) sessionStorage.removeItem(TOUR_KEY);
    return v;
  } catch { return false; }
}
