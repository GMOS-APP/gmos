// export-account — Right to access / data portability (GDPR Art. 15/20, CCPA,
// LGPD). Returns EVERYTHING tied to the authenticated user: their account
// identity, profile, and all content across every table. Service role is used
// only after the caller's JWT is verified, and only for that user's own rows.
import { createClient } from 'npm:@supabase/supabase-js@2';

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

// Every table that stores user content, keyed by created_by.
const OWNED_TABLES = [
  'campaigns', 'world_entities', 'sessions', 'relationships',
  'campaign_maps', 'quick_notes', 'random_tables', 'entity_types',
];
// Campaign content that players can add through the share link (created_by is
// empty then), so it's collected by the user's campaigns instead.
const CAMPAIGN_TABLES = ['battle_maps', 'party_inventory', 'player_notes'];

// An ilike pattern that matches the email itself (LIKE wildcards in it become
// single-character wildcards); callers keep only exact case-insensitive matches.
const emailPattern = (email: string) => email.replace(/[\\%*]/g, '_');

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

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const data: Record<string, unknown> = {};
    for (const table of OWNED_TABLES) {
      const { data: rows } = await admin.from(table).select('*').eq('created_by', user.id);
      data[table] = rows || [];
    }
    // Ask D20 usage log (token counts only; prompts and replies are never stored).
    const { data: d20Usage } = await admin.from('d20_usage')
      .select('created_at, campaign_id, mode, model, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens, status')
      .eq('user_id', user.id).order('created_at', { ascending: false });
    data.d20_usage = d20Usage || [];

    const campaignIds = ((data.campaigns as Array<{ id: string }>) || []).map((c) => c.id);
    for (const table of CAMPAIGN_TABLES) {
      const { data: rows } = campaignIds.length
        ? await admin.from(table).select('*').in('campaign_id', campaignIds)
        : { data: [] };
      data[table] = rows || [];
    }

    // Feedback and bug reports the user sent.
    const { data: feedback } = await admin.from('feedback').select('*').eq('created_by', user.id)
      .order('created_date', { ascending: false });
    data.feedback = feedback || [];

    // Newsletter sign-up for the account's email, if any.
    const email = (user.email || '').trim().toLowerCase();
    if (email) {
      const { data: subs } = await admin.from('newsletter_subscribers').select('email, source, created_at')
        .ilike('email', emailPattern(email));
      data.newsletter_subscribers = (subs || []).filter((s: { email: string }) => s.email.trim().toLowerCase() === email);
    } else {
      data.newsletter_subscribers = [];
    }

    // Uploaded images: the user's folder plus older root-level files they uploaded.
    const uploads: Array<Record<string, unknown>> = [];
    for (let from = 0; from < 100000; from += 1000) {
      const { data: page, error } = await admin.rpc('user_upload_objects', { p_user: user.id }).range(from, from + 999);
      if (error) {
        console.error('export-account', 'uploads', error.message);
        break;
      }
      for (const o of (page || []) as Array<{ name: string; size: number | null; mimetype: string | null; created_at: string }>) {
        uploads.push({ ...o, url: admin.storage.from('uploads').getPublicUrl(o.name).data.publicUrl });
      }
      if (!page || page.length < 1000) break;
    }
    data.uploads = uploads;

    const { data: profile } = await admin
      .from('user_profiles').select('*').eq('id', user.id).maybeSingle();

    // The identity stored in Supabase Auth (email / name / providers).
    const account = {
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null,
      providers: user.app_metadata?.providers ?? (user.app_metadata?.provider ? [user.app_metadata.provider] : []),
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at,
    };

    return Response.json({
      export_kind: 'gm-os-account',
      // 1.1 adds battle_maps, party_inventory, player_notes, feedback,
      // newsletter_subscribers and uploads.
      export_version: '1.1',
      exported_at: new Date().toISOString(),
      account,
      user_profile: profile ?? null,
      data,
    }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error('export-account failed:', String((error as Error)?.message).slice(0, 200));
    return Response.json({ error: (error as Error).message }, { status: 500, headers: CORS_HEADERS });
  }
});
