// delete-account — Right to erasure / "right to be forgotten" (GDPR Art. 17,
// CCPA, LGPD). Permanently and irreversibly deletes the authenticated user's
// content across every table (campaigns and everything in them, including
// battle maps, party inventory and player notes), their uploaded images, the
// feedback they sent, the newsletter sign-up for their email, their profile
// row, and their Supabase Auth identity (Ask D20 usage rows go with it through
// on delete cascade). Requires an explicit confirmation in the body as defence in depth.
// Best-effort cancels a Stripe subscription if one is on file and a Stripe key
// is configured.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED_ORIGINS = ['https://gmos.app', 'https://gm-os.app', 'https://gamemasteros.com', 'https://trisdenc.github.io'];
const isAllowedOrigin = (o: string | null): o is string =>
  !!o && (ALLOWED_ORIGINS.includes(o) ||
    /^http:\/\/localhost:\d+$/.test(o) ||
    /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(o));
const cors = (origin: string | null) => ({
  'Access-Control-Allow-Origin': isAllowedOrigin(origin) ? origin : ALLOWED_ORIGINS[0],
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Vary': 'Origin',
});

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY');

// Child/content tables deleted before campaigns; all are keyed by created_by.
const DELETE_ORDER = [
  'world_entities', 'sessions', 'relationships', 'campaign_maps',
  'quick_notes', 'random_tables', 'entity_types', 'campaigns',
];
// Campaign content players can add through the share link (created_by is empty
// then). Deleting the campaigns cascades to these too; they're deleted by
// campaign first so the counts are reported.
const CAMPAIGN_TABLES = ['battle_maps', 'party_inventory', 'player_notes'];

// An ilike pattern that matches the email itself (LIKE wildcards in it become
// single-character wildcards); only exact case-insensitive matches are deleted.
const emailPattern = (email: string) => email.replace(/[\\%*]/g, '_');

/**
 * Deletes the user's files in the 'uploads' bucket: their "<user id>/" folder
 * and older root-level files they uploaded (owner_id), found through the
 * service-role-only public.user_upload_objects(). If that lookup isn't there,
 * falls back to listing their folder; root-level files can't be found that way.
 */
async function deleteUploads(admin: SupabaseClient, userId: string): Promise<number> {
  let removed = 0;
  let previous = '';
  for (let round = 0; round < 200; round++) {
    let names: string[];
    const { data, error } = await admin.rpc('user_upload_objects', { p_user: userId }).range(0, 999);
    if (!error) {
      names = ((data || []) as Array<{ name: string }>).map((o) => o.name);
    } else {
      const { data: files, error: listError } = await admin.storage.from('uploads').list(userId, { limit: 1000 });
      if (listError) throw new Error(`Failed listing uploads: ${listError.message}`);
      names = (files || []).map((f: { name: string }) => `${userId}/${f.name}`);
    }
    if (!names.length) return removed;
    const key = names.join('\n');
    if (key === previous) throw new Error('Failed deleting uploads: files are still there');
    previous = key;
    for (let i = 0; i < names.length; i += 100) {
      const { error: removeError } = await admin.storage.from('uploads').remove(names.slice(i, i + 100));
      if (removeError) throw new Error(`Failed deleting uploads: ${removeError.message}`);
    }
    removed += names.length;
  }
  throw new Error('Failed deleting uploads: too many files');
}

Deno.serve(async (req) => {
  const CORS_HEADERS = cors(req.headers.get('Origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return Response.json({ error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
    }
    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return Response.json({ error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.confirm !== true) {
      return Response.json({ error: 'Confirmation required' }, { status: 400, headers: CORS_HEADERS });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const deleted: Record<string, number> = {};

    // Uploaded files first: if storage fails, nothing else has been touched and
    // the user can simply try again.
    deleted.uploads = await deleteUploads(admin, user.id);

    // Best-effort: cancel a Stripe subscription so billing stops on erasure.
    let stripe_cancelled = false;
    if (STRIPE_SECRET_KEY) {
      const { data: profile } = await admin
        .from('user_profiles').select('stripe_subscription_id').eq('id', user.id).maybeSingle();
      const subId = profile?.stripe_subscription_id;
      if (subId) {
        try {
          const res = await fetch(`https://api.stripe.com/v1/subscriptions/${subId}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}` },
          });
          stripe_cancelled = res.ok;
        } catch (_) { /* non-fatal: erasure proceeds regardless */ }
      }
    }

    // Delete all content this user owns.
    const { data: owned, error: ownedError } = await admin.from('campaigns').select('id').eq('created_by', user.id);
    if (ownedError) throw new Error(`Failed reading campaigns: ${ownedError.message}`);
    const campaignIds = (owned || []).map((c: { id: string }) => c.id);
    for (const table of CAMPAIGN_TABLES) {
      if (!campaignIds.length) { deleted[table] = 0; continue; }
      const { data, error } = await admin.from(table).delete().in('campaign_id', campaignIds).select('id');
      if (error) throw new Error(`Failed deleting ${table}: ${error.message}`);
      deleted[table] = data?.length ?? 0;
    }
    for (const table of DELETE_ORDER) {
      const { data, error } = await admin.from(table).delete().eq('created_by', user.id).select('id');
      if (error) throw new Error(`Failed deleting ${table}: ${error.message}`);
      deleted[table] = data?.length ?? 0;
    }

    // Feedback and bug reports the user sent.
    {
      const { data, error } = await admin.from('feedback').delete().eq('created_by', user.id).select('id');
      if (error) throw new Error(`Failed deleting feedback: ${error.message}`);
      deleted.feedback = data?.length ?? 0;
    }

    // Newsletter sign-up for the account's email (exact, case-insensitive match).
    const email = (user.email || '').trim().toLowerCase();
    deleted.newsletter_subscribers = 0;
    if (email) {
      const { data: subs, error } = await admin.from('newsletter_subscribers').select('id, email')
        .ilike('email', emailPattern(email));
      if (error) throw new Error(`Failed reading newsletter_subscribers: ${error.message}`);
      const ids = (subs || []).filter((s: { email: string }) => s.email.trim().toLowerCase() === email).map((s: { id: string }) => s.id);
      if (ids.length) {
        const { error: delError } = await admin.from('newsletter_subscribers').delete().in('id', ids);
        if (delError) throw new Error(`Failed deleting newsletter_subscribers: ${delError.message}`);
        deleted.newsletter_subscribers = ids.length;
      }
    }

    // Delete the profile row.
    await admin.from('user_profiles').delete().eq('id', user.id);

    // Finally, delete the auth identity itself.
    const { error: delUserError } = await admin.auth.admin.deleteUser(user.id);
    if (delUserError) throw new Error(`Failed deleting auth user: ${delUserError.message}`);

    return Response.json({ ok: true, deleted, stripe_cancelled }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error('delete-account failed:', String((error as Error)?.message).slice(0, 200));
    return Response.json({ error: (error as Error).message }, { status: 500, headers: CORS_HEADERS });
  }
});
