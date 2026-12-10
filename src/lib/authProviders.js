// Which sign-in methods Supabase has switched on. The sign-in card shows a
// button only for providers that are enabled, so a new provider can ship in
// code before its app is set up in the Supabase dashboard.
import { useEffect, useState } from 'react';
import { supabaseUrl, supabaseAnonKey } from '@/api/supabaseClient';

// Google is the long-standing default, so it shows even if the check fails.
export const DEFAULT_PROVIDERS = Object.freeze({ google: true, discord: false });

const LABELS = { google: 'Google', discord: 'Discord', email: 'Email' };

/** "discord" → "Discord"; unknown providers are capitalized. */
export function providerLabel(provider) {
  const p = String(provider || 'email');
  return LABELS[p] || p.charAt(0).toUpperCase() + p.slice(1);
}

/** Reads GoTrue's public /auth/v1/settings reply. */
export function enabledProviders(settings) {
  const ext = settings && typeof settings === 'object' ? settings.external : null;
  if (!ext || typeof ext !== 'object') return { ...DEFAULT_PROVIDERS };
  return { google: ext.google === true, discord: ext.discord === true };
}

let pending = null;

function loadProviders() {
  if (!pending) {
    pending = fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseAnonKey } })
      .then((r) => (r.ok ? r.json() : null))
      .then(enabledProviders)
      .catch(() => {
        pending = null; // try again next time the card mounts
        return { ...DEFAULT_PROVIDERS };
      });
  }
  return pending;
}

/** `{ providers, ready }`: ready turns true once the check has answered. */
export function useAuthProviders() {
  const [state, setState] = useState({ providers: DEFAULT_PROVIDERS, ready: false });
  useEffect(() => {
    let live = true;
    loadProviders().then((providers) => { if (live) setState({ providers, ready: true }); });
    return () => { live = false; };
  }, []);
  return state;
}
