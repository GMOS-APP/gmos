// Read-only campaigns (Free account over the campaign limit), app side.
//
// The database is the real lock (public.campaign_locked and the
// read_only_over_limit_* policies). This module stops edits before they're sent,
// so the GM gets one clear message instead of a failed save:
// - Layout keeps the registry current via useReadOnlyCampaigns() (useReadOnly.js);
// - src/api/entities.js calls guardWrite() before writing campaign content and
//   readOnlyFromDbError() when the database refuses one anyway.
import { toast } from '@/components/ui/use-toast';

// Tables whose rows belong to a campaign (all carry campaign_id).
export const CAMPAIGN_CONTENT_TABLES = new Set([
  'world_entities', 'sessions', 'relationships', 'quick_notes', 'campaign_maps',
  'battle_maps', 'random_tables', 'party_inventory', 'player_notes',
]);

let locked = new Set();
let current = null; // the campaign the open page belongs to

export function setLockedCampaigns(ids) { locked = new Set(ids || []); }
export function setCurrentCampaign(id) { current = id || null; }
export function isCampaignLocked(id) { return !!id && locked.has(id); }

export const READ_ONLY_TITLE = 'This campaign is read-only';
export const READ_ONLY_MESSAGE = 'Your account is over the Free plan’s campaign limit, so your campaigns are read-only. Upgrade to GM/OS+, or delete campaigns down to the limit, to edit again.';

export class ReadOnlyError extends Error {
  constructor() {
    super(READ_ONLY_MESSAGE);
    this.name = 'ReadOnlyError';
    this.code = 'READ_ONLY';
  }
}

let lastToast = 0;
/** Shows the read-only message, at most once every few seconds. */
export function notifyReadOnly() {
  const now = Date.now();
  if (now - lastToast < 4000) return;
  lastToast = now;
  toast({ title: READ_ONLY_TITLE, description: READ_ONLY_MESSAGE, variant: 'destructive' });
}

/**
 * Throws (and tells the user) when a write would touch a read-only campaign.
 * kind: 'create' | 'update' | 'delete'. Deleting a whole campaign is always
 * allowed: it's how a Free account gets back under the limit.
 * @param {string} table
 * @param {'create'|'update'|'delete'} kind
 * @param {{ id?: string, payload?: any }} [opts]
 */
export function guardWrite(table, kind, opts = {}) {
  const { id, payload } = opts;
  let blocked = false;
  if (table === 'campaigns') {
    blocked = kind === 'update' && isCampaignLocked(id);
  } else if (CAMPAIGN_CONTENT_TABLES.has(table)) {
    blocked = kind === 'create'
      ? isCampaignLocked(payload?.campaign_id || current)
      : isCampaignLocked(current) || isCampaignLocked(payload?.campaign_id);
  }
  if (blocked) {
    notifyReadOnly();
    throw new ReadOnlyError();
  }
}

/** A database refusal from the read-only policies (row-level security, 42501). */
export function readOnlyFromDbError(table, error) {
  if (!error || error.code !== '42501') return null;
  if (table !== 'campaigns' && !CAMPAIGN_CONTENT_TABLES.has(table)) return null;
  notifyReadOnly();
  return new ReadOnlyError();
}
