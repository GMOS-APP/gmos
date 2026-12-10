// party-inventory — token-authenticated party inventory for the public player
// share link. Anyone with a campaign's share token may list/add/update/delete
// inventory items and update party currency, scoped strictly to that campaign.
// (The GM manages the same data directly through RLS in GM-OS.)
//
// Abuse limits for the public link (the link is a bearer secret, but it gets
// shared around a table): text is cut to fixed lengths, the link adds nothing
// once a campaign has MAX_ITEMS items or MAX_NOTES player notes, and it adds at
// most ADDS_PER_MINUTE new items + notes per campaign per minute, counted from
// the rows' created_date. Edits, deletes and currency changes add no rows and
// are not throttled. The GM's own edits (through RLS) are not limited here.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : null);
const qty = (v: unknown) => Math.max(0, Math.min(99999, parseInt(String(v), 10) || 0));
const coin = (v: unknown) => Math.max(0, Math.min(9999999, parseInt(String(v), 10) || 0));
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const MAX_ITEMS = 500;
const MAX_NOTES = 500;
const ADDS_PER_MINUTE = 30;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Refuses an add when the campaign is full or adding too fast; null means go ahead. */
async function addGate(admin: SupabaseClient, campaignId: string, table: 'party_inventory' | 'player_notes') {
  const since = new Date(Date.now() - 60_000).toISOString();
  const recent = (t: string) => admin.from(t).select('id', { count: 'exact', head: true })
    .eq('campaign_id', campaignId).gte('created_date', since);
  const [{ count: total }, { count: items }, { count: notes }] = await Promise.all([
    admin.from(table).select('id', { count: 'exact', head: true }).eq('campaign_id', campaignId),
    recent('party_inventory'),
    recent('player_notes'),
  ]);
  if ((items || 0) + (notes || 0) >= ADDS_PER_MINUTE) {
    return json({ error: 'That’s a lot of changes at once. Wait a minute and try again.', code: 'slow_down' }, 429);
  }
  const max = table === 'party_inventory' ? MAX_ITEMS : MAX_NOTES;
  if ((total || 0) >= max) {
    return json({
      error: table === 'party_inventory'
        ? `The party inventory is full (${MAX_ITEMS} items). Remove something first.`
        : `The notes board is full (${MAX_NOTES} notes). Remove an old note first.`,
      code: 'full',
    }, 400);
  }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  try {
    const body = await req.json().catch(() => ({}));
    const token = body?.token;
    if (!token) return json({ error: 'token is required' }, 400);
    if (typeof token !== 'string' || !UUID_RE.test(token)) return json({ error: 'Not found' }, 404);

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: camps } = await admin
      .from('campaigns').select('id, party_currency')
      .eq('player_share_token', token).eq('is_shared', true).limit(1);
    if (!camps || camps.length === 0) return json({ error: 'Not found' }, 404);
    const campaign = camps[0];
    const action = body?.action || 'list';

    if (action === 'list') {
      const [{ data: items }, { data: notes }] = await Promise.all([
        admin.from('party_inventory')
          .select('id, name, quantity, carried_by, notes, equipped, created_date')
          .eq('campaign_id', campaign.id).order('created_date', { ascending: true }),
        admin.from('player_notes')
          .select('id, content, author, created_date')
          .eq('campaign_id', campaign.id).order('created_date', { ascending: false }),
      ]);
      return json({ items: items || [], currency: campaign.party_currency || {}, notes: notes || [] });
    }

    // Every other action writes. A campaign on a Free account over the campaign
    // limit is read-only (public.campaign_locked), for players too.
    const { data: locked } = await admin.rpc('campaign_locked', { cid: campaign.id });
    if (locked) return json({ error: 'This campaign is read-only right now, so changes can’t be saved.', code: 'read_only' }, 403);

    // Row ids are uuids; anything else can't match (and would only make the query fail).
    if ('id' in (body || {}) && (typeof body.id !== 'string' || !UUID_RE.test(body.id))) {
      return json({ error: 'Not found' }, 404);
    }

    if (action === 'note-add') {
      const n = body.note || {};
      const content = str(n.content, 2000)?.trim();
      if (!content) return json({ error: 'content is required' }, 400);
      const refused = await addGate(admin, campaign.id, 'player_notes');
      if (refused) return refused;
      const { data, error } = await admin.from('player_notes').insert({
        campaign_id: campaign.id, content, author: str(n.author, 60),
      }).select('id, content, author, created_date').single();
      if (error) return json({ error: error.message }, 400);
      return json({ note: data });
    }

    if (action === 'note-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('player_notes').delete().eq('id', body.id).eq('campaign_id', campaign.id);
      return json({ ok: true });
    }

    if (action === 'add') {
      const it = body.item || {};
      const name = str(it.name, 120)?.trim();
      if (!name) return json({ error: 'name is required' }, 400);
      const refused = await addGate(admin, campaign.id, 'party_inventory');
      if (refused) return refused;
      const { data, error } = await admin.from('party_inventory').insert({
        campaign_id: campaign.id,
        name,
        quantity: it.quantity == null ? 1 : qty(it.quantity),
        carried_by: str(it.carried_by, 80),
        notes: str(it.notes, 500),
        equipped: !!it.equipped,
      }).select('id, name, quantity, carried_by, notes, equipped, created_date').single();
      if (error) return json({ error: error.message }, 400);
      return json({ item: data });
    }

    if (action === 'update') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      const patch = body.patch || {};
      const upd: Record<string, unknown> = { updated_date: new Date().toISOString() };
      if ('name' in patch) upd.name = str(patch.name, 120)?.trim() || 'Item';
      if ('quantity' in patch) upd.quantity = qty(patch.quantity);
      if ('carried_by' in patch) upd.carried_by = str(patch.carried_by, 80);
      if ('notes' in patch) upd.notes = str(patch.notes, 500);
      if ('equipped' in patch) upd.equipped = !!patch.equipped;
      const { data, error } = await admin
        .from('party_inventory').update(upd)
        .eq('id', body.id).eq('campaign_id', campaign.id)
        .select('id, name, quantity, carried_by, notes, equipped, created_date').single();
      if (error) return json({ error: error.message }, 400);
      return json({ item: data });
    }

    if (action === 'delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('party_inventory').delete().eq('id', body.id).eq('campaign_id', campaign.id);
      return json({ ok: true });
    }

    if (action === 'currency') {
      const cur = body.currency || {};
      const clean: Record<string, number> = {};
      for (const k of ['pp', 'gp', 'sp', 'cp']) clean[k] = coin(cur[k]);
      await admin.from('campaigns').update({ party_currency: clean }).eq('id', campaign.id);
      return json({ currency: clean });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (error) {
    console.error('party-inventory failed:', String((error as Error)?.message).slice(0, 200));
    return json({ error: (error as Error).message }, 500);
  }
});
