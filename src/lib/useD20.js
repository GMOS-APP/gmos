// Ask D20 — network and availability hooks. The model runs server-side in the
// d20-assist edge function; this file only streams its replies.
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/api/supabaseClient';
import { Setting } from '@/api/entities';
import { useAuth } from '@/lib/AuthContext';
import { createSSEParser, trimHistory } from '@/lib/d20';

// Write `import.meta.env.VITE_*` out in full: Vite only inlines that exact form at
// build time. An alias (`const env = import.meta.env`) ships as `{}` in production,
// which sent asks to gmos.app instead of Supabase.
// @ts-ignore: import.meta.env is untyped in this jsconfig
const FN_URL = `${(import.meta.env.VITE_SUPABASE_URL || '').replace(/\s+/g, '')}/functions/v1/d20-assist`;
// @ts-ignore: import.meta.env is untyped in this jsconfig
const ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').replace(/\s+/g, '');

async function authHeaders() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error('Sign in to use D20.'), { code: 'auth' });
  return {
    Authorization: `Bearer ${session.access_token}`,
    apikey: ANON_KEY,
    'Content-Type': 'application/json',
  };
}

/**
 * Whether D20 is switched on for this account (app_settings.d20_access) and
 * whether the user has opted in. Cheap: reads the public settings row, never
 * calls the model.
 */
export function useD20Availability() {
  const { user, isAdmin, isPlus, isAuthenticated } = useAuth();
  const { data: settings } = useQuery({
    queryKey: ['app-settings', 'd20-access'],
    queryFn: async () => {
      const row = (await Setting.filter({ id: 'global' }))?.[0] || {};
      return { access: row.d20_access || 'off', freeMonthly: row.d20_free_monthly ?? 15 };
    },
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });
  const access = settings?.access || 'off';
  const available = !!isAuthenticated && (access === 'everyone' || (access === 'admins' && isAdmin));
  // A Free allowance of 0 makes D20 a GM/OS+ perk. Free users still see the
  // entry points, which lead to an upgrade prompt (admins are never locked).
  const locked = available && !isPlus && !isAdmin && (settings?.freeMonthly ?? 15) <= 0;
  return { available, locked, consented: !!user?.user_metadata?.d20_consent_at, access };
}

/** Usage this month: { available, consented, used, limit, plus, configured }. */
export async function fetchD20Status() {
  const res = await fetch(FN_URL, { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ action: 'status' }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(body.error || 'D20 is unreachable.'), { code: body.code || 'failed' });
  return body;
}

export function useD20Status(enabled = true) {
  return useQuery({ queryKey: ['d20-status'], queryFn: fetchD20Status, enabled, staleTime: 30 * 1000, retry: false });
}

export async function setD20Consent(on) {
  const { error } = await supabase.auth.updateUser({ data: { d20_consent_at: on ? new Date().toISOString() : null } });
  if (error) throw error;
}

/**
 * Ask D20. Streams server events to onEvent(event, data):
 *   status {text} · text {d} · proposal {kind, …} · error {code, message} · done {used, limit, plus}
 * Resolves when the stream ends. Pass an AbortSignal to stop early.
 */
export async function askD20({ campaignId, message, mode = 'chat', history = [], systemLabel, entityTypes = null, sessionId = null, signal, onEvent }) {
  const res = await fetch(FN_URL, {
    method: 'POST',
    headers: await authHeaders(),
    body: JSON.stringify({
      campaign_id: campaignId,
      message,
      mode,
      history: trimHistory(history),
      system_label: systemLabel,
      ...(entityTypes ? { entity_types: entityTypes } : {}),
      ...(sessionId ? { session_id: sessionId } : {}),
    }),
    signal,
  });
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.includes('text/event-stream') || !res.body) {
    const body = await res.json().catch(() => ({}));
    onEvent('error', { code: body.code || 'failed', message: body.error || 'D20 dropped the dice. Try again.', ...body });
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  const feed = createSSEParser();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    for (const ev of feed(decoder.decode(value, { stream: true }))) onEvent(ev.event, ev.data);
  }
}
