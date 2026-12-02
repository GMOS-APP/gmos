// Pure helpers for the signed-in welcome screen (src/pages/CampaignList.jsx).
// Kept free of React and Supabase so they can be unit tested.

const ts = (v) => (v ? new Date(v).getTime() || 0 : 0);

/** "Good morning|afternoon|evening, Name" for a Date. */
export function greeting(date, name) {
  const h = date.getHours();
  const part = h < 5 ? 'evening' : h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
  return name ? `Good ${part}, ${name}` : `Good ${part}`;
}

/** First name from Supabase user metadata, falling back to the email's local part. */
export function displayName(user) {
  const meta = user?.user_metadata || {};
  const full = (meta.full_name || meta.name || '').trim();
  if (full) return full.split(/\s+/)[0];
  const local = (user?.email || '').split('@')[0];
  if (!local) return '';
  const word = local.split(/[._+-]/)[0];
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** "just now", "5m ago", "3h ago", "yesterday", "4d ago", or a short date. */
export function relativeTime(iso, now = new Date()) {
  const t = ts(iso);
  if (!t) return '';
  const s = Math.max(0, Math.round((now.getTime() - t) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  const d = Math.floor(s / 86400);
  if (d === 1) return 'yesterday';
  if (d < 7) return `${d}d ago`;
  return new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/**
 * The campaign to resume and what to offer for it.
 * Recency = newest updated_date across the campaign, its sessions and entities.
 * kind: 'join' (a session is in progress), 'prep' (a planned session exists) or
 * 'plan' (nothing planned; `session` is the last played one, if any).
 * Returns null when there are no campaigns.
 */
export function pickResume(campaigns = [], sessions = [], entities = []) {
  if (!campaigns.length) return null;
  const last = new Map(campaigns.map((c) => [c.id, ts(c.updated_date) || ts(c.created_date)]));
  for (const row of [...sessions, ...entities]) {
    if (last.has(row.campaign_id)) last.set(row.campaign_id, Math.max(last.get(row.campaign_id), ts(row.updated_date)));
  }
  // Prefer the user's own campaigns over the demo when they have any activity.
  const ranked = [...campaigns].sort((a, b) => (last.get(b.id) - last.get(a.id)) || (a.is_demo ? 1 : 0) - (b.is_demo ? 1 : 0));
  const campaign = ranked[0];
  const own = sessions
    .filter((s) => s.campaign_id === campaign.id)
    .sort((a, b) => (b.session_number || 0) - (a.session_number || 0));
  const inProgress = own.find((s) => s.status === 'in_progress');
  if (inProgress) return { campaign, kind: 'join', session: inProgress };
  // The next planned session is the lowest-numbered one still planned.
  const planned = own.filter((s) => s.status === 'planned');
  if (planned.length) return { campaign, kind: 'prep', session: planned[planned.length - 1] };
  const played = own.find((s) => s.status === 'completed' || s.status === 'debriefed');
  return { campaign, kind: 'plan', session: played || null };
}

/**
 * A merged, newest-first feed of entities, sessions and quick notes across
 * campaigns. Rows whose campaign isn't in `campaignsById` are dropped.
 */
export function buildActivity({ entities = [], sessions = [], notes = [] }, campaignsById, limit = 8) {
  const rows = [
    ...entities.map((e) => ({ kind: 'entity', id: e.id, at: e.updated_date, campaignId: e.campaign_id, row: e })),
    ...sessions.map((s) => ({ kind: 'session', id: s.id, at: s.updated_date, campaignId: s.campaign_id, row: s })),
    ...notes.map((n) => ({ kind: 'note', id: n.id, at: n.updated_date || n.created_date, campaignId: n.campaign_id, row: n })),
  ];
  return rows
    .filter((r) => campaignsById?.has?.(r.campaignId))
    .sort((a, b) => ts(b.at) - ts(a.at))
    .slice(0, limit)
    .map((r) => ({ ...r, campaign: campaignsById.get(r.campaignId) }));
}

/** Getting-started checklist, worked out from the user's own (non-demo) data. */
export function checklist({ campaigns = [], sessions = [], ownEntityCount = 0 }) {
  const own = campaigns.filter((c) => !c.is_demo);
  const ownIds = new Set(own.map((c) => c.id));
  const ownSessions = sessions.filter((s) => ownIds.has(s.campaign_id));
  const first = own[0] || null;
  return [
    { key: 'campaign', label: 'Create your own campaign', done: own.length > 0, campaign: null },
    { key: 'entity', label: 'Add an NPC or location', done: ownEntityCount > 0, campaign: first },
    { key: 'plan', label: 'Plan your first session', done: ownSessions.length > 0, campaign: first },
    {
      key: 'run', label: 'Run a session',
      done: ownSessions.some((s) => ['in_progress', 'completed', 'debriefed'].includes(s.status)), campaign: first,
    },
    { key: 'share', label: 'Share the player view', done: own.some((c) => c.is_shared), campaign: first },
  ];
}
