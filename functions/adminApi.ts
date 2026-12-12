// admin-api — owner/admin console backend. Every action re-verifies, server
// side, that the caller is an admin (is_admin on user_profiles, which users
// cannot self-set) before using the service role. The frontend gate is UX only.
//
// Every action that changes something is written to admin_audit_log (ids,
// amounts and settings only — never user content or secrets).
//
// Stripe actions use STRIPE_SECRET_KEY. Money-moving actions (refund, cancel)
// require `confirm: true` and check that the charge/subscription belongs to the
// target user's Stripe customer before touching it.
import { createClient } from 'npm:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@^17';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY') || '';
const APP_URL = Deno.env.get('APP_URL') || 'https://gmos.app';

// Same price mapping as create-checkout / stripe-webhook: the defaults follow the
// key's mode and the STRIPE_PRICE_* secrets override.
const IS_LIVE = /^(sk|rk)_live_/.test(STRIPE_SECRET_KEY);
const TEST_PRICES = {
  monthly: 'price_1TjUjMGuBN0ONk5zc5QSf2DL',
  yearly: 'price_1TjqScGuBN0ONk5zZdZnU0Im',
  lifetime: 'price_1TjUjOGuBN0ONk5zbkrDfsB8',
};
const LIVE_PRICES = {
  monthly: 'price_1Ui4IFKEXBWkZdPTIPCyKE83',
  yearly: 'price_1Ui4IcKEXBWkZdPTUpMOnYPS',
  lifetime: 'price_1Ui4JLKEXBWkZdPTqtrZMKXS',
};
const DEFAULT_PRICES = IS_LIVE ? LIVE_PRICES : TEST_PRICES;
const PRICE_BY_TIER: Record<string, string> = {
  monthly: Deno.env.get('STRIPE_PRICE_MONTHLY') || DEFAULT_PRICES.monthly,
  yearly: Deno.env.get('STRIPE_PRICE_YEARLY') || DEFAULT_PRICES.yearly,
  lifetime: Deno.env.get('STRIPE_PRICE_LIFETIME') || DEFAULT_PRICES.lifetime,
};
const TIER_BY_PRICE = new Map<string, string>([
  ...Object.entries(TEST_PRICES).map(([t, p]) => [p, t] as [string, string]),
  ...Object.entries(LIVE_PRICES).map(([t, p]) => [p, t] as [string, string]),
  ...Object.entries(PRICE_BY_TIER).map(([t, p]) => [p, t] as [string, string]),
]);

// The events stripe-webhook acts on; the Health page flags an endpoint missing any.
// (invoice.payment_failed is deliberately a no-op there, so it isn't required.)
const REQUIRED_WEBHOOK_EVENTS = [
  'checkout.session.completed',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
];

// Content tables removed with an account (same order as delete-account).
const DELETE_ORDER = [
  'world_entities', 'sessions', 'relationships', 'campaign_maps',
  'quick_notes', 'random_tables', 'entity_types', 'campaigns',
];

const stripe = STRIPE_SECRET_KEY
  ? new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2024-12-18.acacia', httpClient: Stripe.createFetchHttpClient() })
  : null;

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const toISO = (unixSeconds?: number | null) => (unixSeconds ? new Date(unixSeconds * 1000).toISOString() : null);
const errMsg = (e: unknown) => (e as { message?: string })?.message || String(e);
const ACTIVE_SUB = new Set(['active', 'trialing', 'past_due']);

// deno-lint-ignore no-explicit-any
const periodEnd = (sub: any) => toISO(sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end);

// deno-lint-ignore no-explicit-any
function subTier(sub: any): string {
  const price = sub?.items?.data?.[0]?.price;
  const known = price?.id ? TIER_BY_PRICE.get(price.id) : null;
  if (known) return known;
  return price?.recurring?.interval === 'year' ? 'yearly' : 'monthly';
}

// Compact, display-only shapes (never card numbers beyond brand/last4).
// deno-lint-ignore no-explicit-any
function shapeSub(s: any) {
  const item = s.items?.data?.[0];
  const price = item?.price;
  const coupon = s.discount?.coupon;
  return {
    id: s.id,
    status: s.status,
    customer: typeof s.customer === 'string' ? s.customer : s.customer?.id,
    email: typeof s.customer === 'object' ? s.customer?.email || null : null,
    tier: subTier(s),
    price_id: price?.id || null,
    amount: (price?.unit_amount ?? 0) * (item?.quantity ?? 1),
    currency: price?.currency || 'usd',
    interval: price?.recurring?.interval || 'month',
    interval_count: price?.recurring?.interval_count || 1,
    discount: coupon ? { percent_off: coupon.percent_off ?? null, amount_off: coupon.amount_off ?? null, duration: coupon.duration } : null,
    cancel_at_period_end: !!s.cancel_at_period_end,
    current_period_end: periodEnd(s),
    created: toISO(s.created),
    canceled_at: toISO(s.canceled_at),
    ended_at: toISO(s.ended_at),
    trial_end: toISO(s.trial_end),
  };
}

// deno-lint-ignore no-explicit-any
function shapeCharge(c: any) {
  return {
    id: c.id,
    amount: c.amount,
    amount_refunded: c.amount_refunded || 0,
    currency: c.currency,
    status: c.status,
    paid: !!c.paid,
    refunded: !!c.refunded,
    disputed: !!c.disputed,
    created: toISO(c.created),
    customer: typeof c.customer === 'string' ? c.customer : c.customer?.id || null,
    email: c.billing_details?.email || c.receipt_email || null,
    description: c.description || null,
    // Subscription charges carry an invoice; one-time (Lifetime) charges don't.
    kind: c.invoice ? 'subscription' : 'one_time',
    failure_message: c.failure_message || null,
    receipt_url: c.receipt_url || null,
  };
}

// What Stripe says the plan should be: an unrefunded one-time (Lifetime) payment
// wins, then the newest live subscription, else free.
// deno-lint-ignore no-explicit-any
function derivePlan(subs: any[], charges: any[]) {
  const lifetime = charges.find((c) => c.kind === 'one_time' && c.status === 'succeeded' && !c.refunded);
  if (lifetime) return { plan: 'lifetime', plan_expires_at: null, stripe_subscription_id: null };
  const live = subs.filter((s) => ACTIVE_SUB.has(s.status)).sort((a, b) => (b.created || '').localeCompare(a.created || ''))[0];
  if (live) return { plan: live.tier, plan_expires_at: live.current_period_end, stripe_subscription_id: live.id };
  return { plan: 'free', plan_expires_at: null, stripe_subscription_id: null };
}

// Returns the authenticated admin's user, or throws a Response to short-circuit.
async function requireAdmin(req: Request, admin: ReturnType<typeof createClient>) {
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) throw json({ error: 'Unauthorized' }, 401);
  const userClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: authHeader } } });
  const { data: { user }, error } = await userClient.auth.getUser();
  if (error || !user) throw json({ error: 'Unauthorized' }, 401);
  const { data: profile } = await admin.from('user_profiles').select('is_admin').eq('id', user.id).maybeSingle();
  if (!profile?.is_admin) throw json({ error: 'Forbidden' }, 403);
  return user;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  try {
    const me = await requireAdmin(req, admin);
    const body = await req.json().catch(() => ({}));
    const action = body?.action || 'me';

    // ---- helpers bound to this request -------------------------------------
    const emailOf = async (userId: string) => {
      const { data } = await admin.auth.admin.getUserById(userId);
      return data?.user?.email || null;
    };
    // deno-lint-ignore no-explicit-any
    const audit = async (act: string, targetUserId: string | null, details: Record<string, any> = {}, targetEmail?: string | null) => {
      const { error } = await admin.from('admin_audit_log').insert({
        actor_id: me.id,
        actor_email: me.email,
        action: act,
        target_user_id: targetUserId,
        target_email: targetEmail ?? (targetUserId ? await emailOf(targetUserId) : null),
        details,
      });
      if (error) console.error('audit log write failed', act, error.message);
    };
    const profileOf = async (userId: string) => {
      const { data } = await admin.from('user_profiles')
        .select('id, plan, plan_expires_at, stripe_customer_id, stripe_subscription_id, is_admin')
        .eq('id', userId).maybeSingle();
      return data;
    };
    const needStripe = () => {
      if (!stripe) throw json({ error: 'Stripe is not configured (STRIPE_SECRET_KEY is not set).' }, 400);
      return stripe;
    };
    // Loads a user's Stripe customer, subscriptions and charges (shaped).
    const stripeStateOf = async (customerId: string) => {
      const s = needStripe();
      const [subs, charges] = await Promise.all([
        s.subscriptions.list({ customer: customerId, status: 'all', limit: 20 }),
        s.charges.list({ customer: customerId, limit: 50 }),
      ]);
      return { subs: subs.data.map(shapeSub), charges: charges.data.map(shapeCharge) };
    };

    if (action === 'me') return json({ is_admin: true, id: me.id, email: me.email });

    if (action === 'stats') {
      const counts = async (table: string) => {
        const { count } = await admin.from(table).select('*', { count: 'exact', head: true });
        return count || 0;
      };
      const [users, campaigns, sessions, entities] = await Promise.all([
        counts('user_profiles'), counts('campaigns'), counts('sessions'), counts('world_entities'),
      ]);
      const { data: plans } = await admin.from('user_profiles').select('plan, stripe_customer_id, is_admin');
      const rows = plans || [];
      const plus = rows.filter((p) => p.plan && p.plan !== 'free').length;
      const byPlan: Record<string, number> = {};
      rows.forEach((p) => { byPlan[p.plan || 'free'] = (byPlan[p.plan || 'free'] || 0) + 1; });
      // Paid plans with no Stripe customer were granted by hand.
      const comped = rows.filter((p) => p.plan && p.plan !== 'free' && !p.stripe_customer_id && !p.is_admin).length;
      return json({ stats: { users, campaigns, sessions, entities, plus, byPlan, comped } });
    }

    if (action === 'users') {
      const perPage = 200;
      const page = Math.max(1, Number(body.page) || 1);
      const { data: list } = await admin.auth.admin.listUsers({ page, perPage });
      const authUsers = list?.users || [];
      const ids = authUsers.map((u) => u.id);
      const { data: profiles, error: profErr } = ids.length
        ? await admin.from('user_profiles')
          .select('id, plan, is_admin, plan_expires_at, signup_country, stripe_customer_id, stripe_subscription_id').in('id', ids)
        : { data: [], error: null };
      // Never silently show everyone as free/non-admin.
      if (profErr) return json({ error: `Could not load profiles: ${profErr.message}` }, 500);
      // Per-account signals and usage counts (numbers only — never any content),
      // aggregated in SQL so the counts aren't capped by PostgREST's max_rows.
      const { data: insights, error: insightsErr } = ids.length
        ? await admin.rpc('admin_user_insights', { p_user_ids: ids })
        : { data: [], error: null };
      // Rows are untyped (no generated DB types), so key them explicitly.
      // deno-lint-ignore no-explicit-any
      const profMap = new Map<string, any>((profiles || []).map((p: any) => [p.id, p]));
      // deno-lint-ignore no-explicit-any
      const insMap = new Map<string, any>((insights || []).map((r: any) => [r.user_id, r]));
      if (insightsErr) {
        // Fallback (e.g. migration not applied yet): plain per-table tallies so
        // usage counts stay right; the extra signals are simply absent.
        console.error('admin_user_insights failed', insightsErr.message);
        const tally = async (table: string) => {
          const { data } = await admin.from(table).select('created_by').in('created_by', ids);
          const m = new Map<string, number>();
          (data || []).forEach((r) => m.set(r.created_by, (m.get(r.created_by) || 0) + 1));
          return m;
        };
        const [c, e, s] = await Promise.all([tally('campaigns'), tally('world_entities'), tally('sessions')]);
        ids.forEach((id) => insMap.set(id, { campaigns: c.get(id) || 0, entities: e.get(id) || 0, sessions: s.get(id) || 0 }));
      }
      const users = authUsers.map((u) => {
        // deno-lint-ignore no-explicit-any
        const p: any = profMap.get(u.id) || {};
        // deno-lint-ignore no-explicit-any
        const s: any = insMap.get(u.id) || {};
        return {
          id: u.id,
          email: u.email,
          name: u.user_metadata?.full_name || u.user_metadata?.name || null,
          provider: u.app_metadata?.provider || 'email',
          email_confirmed_at: u.email_confirmed_at || null,
          created_at: u.created_at,
          last_sign_in_at: u.last_sign_in_at,
          // deno-lint-ignore no-explicit-any
          banned_until: (u as any).banned_until || null,
          plan: p.plan || 'free',
          is_admin: !!p.is_admin,
          plan_expires_at: p.plan_expires_at || null,
          stripe_customer_id: p.stripe_customer_id || null,
          stripe_subscription_id: p.stripe_subscription_id || null,
          signup_country: p.signup_country || null,
          signup_ip: s.signup_ip || null,
          signup_user_agent: s.signup_user_agent || null,
          login_count: s.login_count ?? null,
          active_days: s.active_days ?? null,
          last_active_at: s.last_active_at || u.last_sign_in_at || null,
          campaigns: s.campaigns ?? 0,
          entities: s.entities ?? 0,
          sessions: s.sessions ?? 0,
          // null (not 0) when unknown, so the client falls back to the totals.
          own_campaigns: s.own_campaigns ?? null,
          own_entities: s.own_entities ?? null,
          own_sessions: s.own_sessions ?? null,
          insights: !insightsErr,
        };
      }).sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      return json({ users, page, hasMore: authUsers.length === perPage });
    }

    // Lightweight poll for in-app new-signup alerts: accounts whose profile was
    // created after `since` (newest first, capped). Identity fields only.
    if (action === 'recent-signups') {
      // Pass the marker through unchanged: it's a DB timestamp with microseconds,
      // and re-serialising it via Date (milliseconds) would make the newest
      // signup match `> since` again on every poll.
      const since = typeof body.since === 'string' && body.since.length <= 64 && Number.isFinite(Date.parse(body.since))
        ? body.since
        : new Date(Date.now() - 86400000).toISOString();
      const { data: rows, count } = await admin.from('user_profiles')
        .select('id, created_at', { count: 'exact' })
        .gt('created_at', since).order('created_at', { ascending: false }).limit(20);
      const signups = (await Promise.all((rows || []).map(async (r) => {
        const { data } = await admin.auth.admin.getUserById(r.id);
        const u = data?.user;
        if (!u) return null;
        return {
          id: u.id,
          email: u.email,
          name: u.user_metadata?.full_name || u.user_metadata?.name || null,
          provider: u.app_metadata?.provider || 'email',
          created_at: r.created_at,
        };
      }))).filter(Boolean);
      return json({ signups, total: count ?? signups.length, now: new Date().toISOString() });
    }

    if (action === 'user-detail') {
      const { userId } = body;
      if (!userId) return json({ error: 'userId is required' }, 400);
      // Counts only — the admin console never reads a user's actual content.
      const tables = ['campaigns', 'world_entities', 'sessions', 'relationships', 'campaign_maps', 'quick_notes', 'random_tables'];
      const counts: Record<string, number> = {};
      await Promise.all(tables.map(async (t) => {
        const { count } = await admin.from(t).select('*', { count: 'exact', head: true }).eq('created_by', userId);
        counts[t] = count || 0;
      }));
      const [{ data: notes }, { data: history }] = await Promise.all([
        admin.from('admin_user_notes').select('id, created_at, author_email, body')
          .eq('user_id', userId).order('created_at', { ascending: false }).limit(50),
        admin.from('admin_audit_log').select('id, created_at, actor_email, action, details')
          .eq('target_user_id', userId).order('created_at', { ascending: false }).limit(30),
      ]);
      return json({ counts, notes: notes || [], history: history || [] });
    }

    if (action === 'set-admin') {
      const { userId, isAdmin } = body;
      if (!userId) return json({ error: 'userId is required' }, 400);
      if (userId === me.id) return json({ error: 'You cannot change your own admin status.' }, 400);
      const { error } = await admin.from('user_profiles')
        .update({ is_admin: !!isAdmin, updated_at: new Date().toISOString() }).eq('id', userId);
      if (error) return json({ error: error.message }, 400);
      await audit(isAdmin ? 'admin.grant' : 'admin.revoke', userId);
      return json({ ok: true });
    }

    if (action === 'set-plan') {
      const { userId, plan, expires } = body;
      if (!userId || !['free', 'plus', 'monthly', 'yearly', 'lifetime'].includes(plan)) {
        return json({ error: 'Invalid plan' }, 400);
      }
      if (expires && !Number.isFinite(Date.parse(expires))) return json({ error: 'Invalid expiry date' }, 400);
      const before = await profileOf(userId);
      // Lifetime never expires; free has no expiry either.
      const planExpires = (plan === 'lifetime' || plan === 'free') ? null : (expires || null);
      const { error } = await admin.from('user_profiles').update({
        plan, plan_expires_at: planExpires, updated_at: new Date().toISOString(),
      }).eq('id', userId);
      if (error) return json({ error: error.message }, 400);
      await audit('plan.set', userId, {
        from: before?.plan || null, to: plan, expires: planExpires, from_expires: before?.plan_expires_at || null,
        // A live subscription's webhook events will overwrite a manual change.
        has_subscription: !!before?.stripe_subscription_id,
      });
      return json({ ok: true });
    }

    if (action === 'delete-user') {
      const { userId, confirm } = body;
      if (!userId || confirm !== true) return json({ error: 'Confirmation required' }, 400);
      if (userId === me.id) return json({ error: 'You cannot delete your own admin account here.' }, 400);
      // Don't allow deleting another admin via this path.
      const target = await profileOf(userId);
      if (target?.is_admin) return json({ error: 'Cannot delete an admin account.' }, 400);
      const email = await emailOf(userId);

      // Stop billing first: a deleted account must never keep being charged.
      const stripeCancelled: string[] = [];
      if (stripe && target?.stripe_customer_id) {
        try {
          const subs = await stripe.subscriptions.list({ customer: target.stripe_customer_id, status: 'all', limit: 20 });
          for (const s of subs.data.filter((x) => ACTIVE_SUB.has(x.status))) {
            await stripe.subscriptions.cancel(s.id);
            stripeCancelled.push(s.id);
          }
        } catch (e) {
          return json({ error: `Could not cancel their Stripe subscription, so nothing was deleted: ${errMsg(e)}` }, 502);
        }
      } else if (target?.stripe_subscription_id) {
        return json({ error: 'They have a subscription but Stripe is not configured here; cancel it in Stripe first.' }, 400);
      }

      const deleted: Record<string, number> = {};
      for (const table of DELETE_ORDER) {
        const { data, error } = await admin.from(table).delete().eq('created_by', userId).select('id');
        if (error) return json({ error: `Failed deleting ${table}: ${error.message}` }, 500);
        deleted[table] = data?.length ?? 0;
      }
      await admin.from('user_profiles').delete().eq('id', userId);
      const { error: delErr } = await admin.auth.admin.deleteUser(userId);
      if (delErr) return json({ error: delErr.message }, 400);
      await audit('user.delete', userId, { deleted, stripe_cancelled: stripeCancelled, plan: target?.plan || null }, email);
      return json({ ok: true, deleted, stripe_cancelled: stripeCancelled });
    }

    // Suspending blocks sign-in (Supabase ban). It doesn't touch billing.
    if (action === 'user-suspend') {
      const { userId, suspended } = body;
      if (!userId) return json({ error: 'userId is required' }, 400);
      if (userId === me.id) return json({ error: 'You cannot suspend yourself.' }, 400);
      const target = await profileOf(userId);
      if (target?.is_admin) return json({ error: 'Revoke admin before suspending this account.' }, 400);
      const { data, error } = await admin.auth.admin.updateUserById(userId, { ban_duration: suspended ? '876000h' : 'none' });
      if (error) return json({ error: error.message }, 400);
      await audit(suspended ? 'user.suspend' : 'user.unsuspend', userId);
      // deno-lint-ignore no-explicit-any
      return json({ ok: true, banned_until: (data?.user as any)?.banned_until || null });
    }

    if (action === 'user-resend-confirmation') {
      const { userId } = body;
      if (!userId) return json({ error: 'userId is required' }, 400);
      const { data } = await admin.auth.admin.getUserById(userId);
      const u = data?.user;
      if (!u?.email) return json({ error: 'User not found' }, 404);
      if (u.email_confirmed_at) return json({ error: 'Their email is already confirmed.' }, 400);
      const anon = createClient(SUPABASE_URL, ANON_KEY);
      const { error } = await anon.auth.resend({ type: 'signup', email: u.email, options: { emailRedirectTo: APP_URL } });
      if (error) return json({ error: error.message }, 400);
      await audit('user.resend_confirmation', userId, {}, u.email);
      return json({ ok: true });
    }

    if (action === 'user-note-add') {
      const { userId } = body;
      const text = String(body.body || '').trim().slice(0, 2000);
      if (!userId || !text) return json({ error: 'userId and body are required' }, 400);
      const { data, error } = await admin.from('admin_user_notes')
        .insert({ user_id: userId, author_id: me.id, author_email: me.email, body: text })
        .select('id, created_at, author_email, body').single();
      if (error) return json({ error: error.message }, 400);
      await audit('note.add', userId, { note_id: data.id });
      return json({ note: data });
    }

    if (action === 'user-note-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      const { data } = await admin.from('admin_user_notes').delete().eq('id', body.id).select('user_id').maybeSingle();
      await audit('note.delete', data?.user_id || null, { note_id: body.id });
      return json({ ok: true });
    }

    // ---- Billing (Stripe) ---------------------------------------------------

    // Everything the Revenue page needs, as raw-ish rows; the client computes
    // MRR, totals and the reconciliation (src/lib/billingMetrics.js, tested).
    if (action === 'billing-overview') {
      const errors: Record<string, string> = {};
      // deno-lint-ignore no-explicit-any
      let subscriptions: any[] = [];
      // deno-lint-ignore no-explicit-any
      let charges: any[] = [];
      if (stripe) {
        const since = Math.floor(Date.now() / 1000) - 400 * 86400;
        await Promise.all([
          stripe.subscriptions.list({ status: 'all', limit: 100, expand: ['data.customer'] })
            .autoPagingToArray({ limit: 2000 })
            .then((rows) => { subscriptions = rows.map(shapeSub); })
            .catch((e) => { errors.subscriptions = errMsg(e); }),
          stripe.charges.list({ created: { gte: since }, limit: 100 })
            .autoPagingToArray({ limit: 3000 })
            .then((rows) => { charges = rows.map(shapeCharge); })
            .catch((e) => { errors.charges = errMsg(e); }),
        ]);
      }
      // Profiles that are paid or linked to Stripe, with their emails.
      const { data: profs } = await admin.from('user_profiles')
        .select('id, plan, plan_expires_at, stripe_customer_id, stripe_subscription_id, is_admin')
        .or('plan.neq.free,stripe_customer_id.not.is.null').limit(2000);
      const profiles = await Promise.all((profs || []).map(async (p) => ({ ...p, email: await emailOf(p.id) })));
      return json({
        configured: !!stripe,
        mode: stripe ? (IS_LIVE ? 'live' : 'test') : null,
        subscriptions,
        charges,
        profiles,
        errors,
        fetched_at: new Date().toISOString(),
      });
    }

    // One user's billing: Stripe customer, subscriptions, payments, invoices,
    // and what Stripe says their plan should be.
    if (action === 'billing-customer') {
      const { userId } = body;
      if (!userId) return json({ error: 'userId is required' }, 400);
      const profile = await profileOf(userId);
      if (!profile) return json({ error: 'Profile not found' }, 404);
      const base = { configured: !!stripe, mode: stripe ? (IS_LIVE ? 'live' : 'test') : null, profile };
      if (!stripe || !profile.stripe_customer_id) return json({ ...base, customer: null });
      try {
        const cust = await stripe.customers.retrieve(profile.stripe_customer_id, { expand: ['invoice_settings.default_payment_method'] });
        if ((cust as { deleted?: boolean }).deleted) return json({ ...base, customer: { id: profile.stripe_customer_id, deleted: true } });
        // deno-lint-ignore no-explicit-any
        const c = cust as any;
        const [{ subs, charges }, invoices] = await Promise.all([
          stripeStateOf(c.id),
          stripe.invoices.list({ customer: c.id, limit: 12 }),
        ]);
        let card = c.invoice_settings?.default_payment_method?.card || null;
        if (!card) {
          const pms = await stripe.paymentMethods.list({ customer: c.id, type: 'card', limit: 1 });
          card = pms.data[0]?.card || null;
        }
        return json({
          ...base,
          customer: {
            id: c.id,
            email: c.email || null,
            created: toISO(c.created),
            card: card ? { brand: card.brand, last4: card.last4, exp_month: card.exp_month, exp_year: card.exp_year } : null,
          },
          subscriptions: subs,
          charges,
          invoices: invoices.data.map((i) => ({
            id: i.id, number: i.number, status: i.status, amount_due: i.amount_due, amount_paid: i.amount_paid,
            currency: i.currency, created: toISO(i.created), hosted_invoice_url: i.hosted_invoice_url || null,
          })),
          stripe_plan: derivePlan(subs, charges),
        });
      } catch (e) {
        return json({ ...base, customer: null, error: errMsg(e) });
      }
    }

    // Set the profile's plan to what Stripe says (fixes a missed webhook).
    if (action === 'billing-sync') {
      const { userId } = body;
      if (!userId) return json({ error: 'userId is required' }, 400);
      needStripe();
      const profile = await profileOf(userId);
      if (!profile?.stripe_customer_id) return json({ error: 'No Stripe customer on file: their plan was set by hand.' }, 400);
      const { subs, charges } = await stripeStateOf(profile.stripe_customer_id);
      const next = derivePlan(subs, charges);
      const { error } = await admin.from('user_profiles')
        .update({ ...next, updated_at: new Date().toISOString() }).eq('id', userId);
      if (error) return json({ error: error.message }, 400);
      await audit('billing.sync', userId, {
        from: profile.plan, to: next.plan, from_expires: profile.plan_expires_at, expires: next.plan_expires_at,
      });
      return json({ ok: true, before: { plan: profile.plan, plan_expires_at: profile.plan_expires_at }, after: next });
    }

    if (action === 'billing-refund') {
      const { userId, chargeId, downgrade, confirm } = body;
      if (!userId || !chargeId || confirm !== true) return json({ error: 'userId, chargeId and confirmation are required' }, 400);
      const s = needStripe();
      const profile = await profileOf(userId);
      if (!profile?.stripe_customer_id) return json({ error: 'No Stripe customer on file.' }, 400);
      const charge = await s.charges.retrieve(chargeId);
      const chargeCustomer = typeof charge.customer === 'string' ? charge.customer : charge.customer?.id;
      if (chargeCustomer !== profile.stripe_customer_id) return json({ error: 'That payment does not belong to this user.' }, 400);
      if (charge.refunded) return json({ error: 'That payment is already fully refunded.' }, 400);
      const amount = charge.amount - (charge.amount_refunded || 0);
      // gmos_keep_plan tells stripe-webhook's charge.refunded handler not to move a
      // Lifetime buyer to Free when the admin left "move to Free" unchecked.
      const refund = await s.refunds.create(
        { charge: chargeId, reason: 'requested_by_customer', metadata: { admin_id: me.id, gmos_keep_plan: downgrade === true ? 'false' : 'true' } },
        { idempotencyKey: `admin-refund-${chargeId}-${charge.amount_refunded || 0}` },
      );
      if (downgrade === true) {
        await admin.from('user_profiles').update({
          plan: 'free', plan_expires_at: null, updated_at: new Date().toISOString(),
        }).eq('id', userId);
      }
      await audit('billing.refund', userId, {
        charge: chargeId, refund: refund.id, amount, currency: charge.currency, status: refund.status,
        downgraded: downgrade === true, from_plan: profile.plan,
      });
      return json({ ok: true, refund: { id: refund.id, status: refund.status, amount } });
    }

    if (action === 'billing-cancel') {
      const { userId, subscriptionId, when, confirm } = body;
      if (!userId || !subscriptionId || !['period_end', 'now', 'resume'].includes(when) || confirm !== true) {
        return json({ error: 'userId, subscriptionId, when and confirmation are required' }, 400);
      }
      const s = needStripe();
      const profile = await profileOf(userId);
      const sub = await s.subscriptions.retrieve(subscriptionId);
      const subCustomer = typeof sub.customer === 'string' ? sub.customer : sub.customer?.id;
      if (!profile?.stripe_customer_id || subCustomer !== profile.stripe_customer_id) {
        return json({ error: 'That subscription does not belong to this user.' }, 400);
      }
      let result;
      if (when === 'now') {
        result = await s.subscriptions.cancel(subscriptionId);
        // The webhook does this too; doing it here makes it immediate.
        await admin.from('user_profiles').update({
          plan: 'free', plan_expires_at: null, stripe_subscription_id: null, updated_at: new Date().toISOString(),
        }).eq('id', userId);
      } else {
        result = await s.subscriptions.update(subscriptionId, { cancel_at_period_end: when === 'period_end' });
      }
      await audit(`billing.cancel.${when}`, userId, { subscription: subscriptionId, status: result.status, period_end: periodEnd(result) });
      return json({ ok: true, subscription: shapeSub(result) });
    }

    // ---- Promo codes ----------------------------------------------------------
    if (action === 'promo-list') {
      const s = needStripe();
      const codes = await s.promotionCodes.list({ limit: 100, expand: ['data.coupon.applies_to'] });
      // Map product ids back to tier names for display.
      const productTier: Record<string, string> = {};
      await Promise.all(Object.entries(PRICE_BY_TIER).map(async ([tier, priceId]) => {
        try {
          const p = await s.prices.retrieve(priceId);
          productTier[typeof p.product === 'string' ? p.product : p.product.id] = tier;
        } catch { /* price missing: shown on Health */ }
      }));
      return json({
        mode: IS_LIVE ? 'live' : 'test',
        promos: codes.data.map((p) => {
          // deno-lint-ignore no-explicit-any
          const c: any = p.coupon;
          return {
            id: p.id,
            code: p.code,
            active: p.active,
            times_redeemed: p.times_redeemed,
            max_redemptions: p.max_redemptions ?? null,
            expires_at: toISO(p.expires_at),
            created: toISO(p.created),
            first_time_only: !!p.restrictions?.first_time_transaction,
            coupon: {
              id: c.id,
              percent_off: c.percent_off ?? null,
              amount_off: c.amount_off ?? null,
              currency: c.currency || null,
              duration: c.duration,
              duration_in_months: c.duration_in_months ?? null,
              valid: c.valid,
              applies_to: (c.applies_to?.products || []).map((id: string) => productTier[id] || id),
            },
          };
        }),
      });
    }

    if (action === 'promo-create') {
      const s = needStripe();
      const p = body.promo || {};
      const code = String(p.code || '').trim().toUpperCase();
      if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return json({ error: 'Code must be 3-40 letters, numbers, - or _.' }, 400);
      const percentOff = p.percentOff != null && p.percentOff !== '' ? Number(p.percentOff) : null;
      const amountOff = p.amountOff != null && p.amountOff !== '' ? Math.round(Number(p.amountOff) * 100) : null;
      if ((percentOff == null) === (amountOff == null)) return json({ error: 'Give either a percent or an amount off.' }, 400);
      if (percentOff != null && !(percentOff > 0 && percentOff <= 100)) return json({ error: 'Percent off must be 1-100.' }, 400);
      if (amountOff != null && !(amountOff > 0 && amountOff <= 100000)) return json({ error: 'Amount off must be more than 0.' }, 400);
      const duration = ['once', 'repeating', 'forever'].includes(p.duration) ? p.duration : 'once';
      const months = duration === 'repeating' ? Math.round(Number(p.durationInMonths)) : null;
      if (duration === 'repeating' && !(months! >= 1 && months! <= 36)) return json({ error: 'Months must be 1-36.' }, 400);
      const maxRedemptions = p.maxRedemptions ? Math.round(Number(p.maxRedemptions)) : null;
      if (maxRedemptions != null && !(maxRedemptions >= 1)) return json({ error: 'Max uses must be at least 1.' }, 400);
      const expiresAt = p.expiresAt ? Math.floor(Date.parse(p.expiresAt) / 1000) : null;
      if (expiresAt != null && !(expiresAt > Date.now() / 1000)) return json({ error: 'Expiry must be in the future.' }, 400);
      const tiers: string[] = Array.isArray(p.appliesTo) ? p.appliesTo.filter((t: string) => PRICE_BY_TIER[t]) : [];
      const products = await Promise.all(tiers.map(async (t) => {
        const price = await s.prices.retrieve(PRICE_BY_TIER[t]);
        return typeof price.product === 'string' ? price.product : price.product.id;
      }));
      const coupon = await s.coupons.create({
        name: code,
        ...(percentOff != null ? { percent_off: percentOff } : { amount_off: amountOff!, currency: 'usd' }),
        duration,
        ...(months ? { duration_in_months: months } : {}),
        ...(products.length ? { applies_to: { products } } : {}),
        metadata: { created_by_admin: me.id },
      });
      try {
        const promo = await s.promotionCodes.create({
          coupon: coupon.id,
          code,
          ...(maxRedemptions ? { max_redemptions: maxRedemptions } : {}),
          ...(expiresAt ? { expires_at: expiresAt } : {}),
          ...(p.firstTimeOnly ? { restrictions: { first_time_transaction: true } } : {}),
        });
        await audit('promo.create', null, {
          code, promo: promo.id, coupon: coupon.id, percent_off: percentOff, amount_off: amountOff, duration,
          months, max_redemptions: maxRedemptions, expires_at: toISO(expiresAt), applies_to: tiers, mode: IS_LIVE ? 'live' : 'test',
        });
        return json({ ok: true, id: promo.id });
      } catch (e) {
        // Don't leave an orphan coupon behind (e.g. the code was already taken).
        await s.coupons.del(coupon.id).catch(() => {});
        return json({ error: errMsg(e) }, 400);
      }
    }

    if (action === 'promo-set-active') {
      const s = needStripe();
      if (!body.id) return json({ error: 'id is required' }, 400);
      const promo = await s.promotionCodes.update(body.id, { active: !!body.active });
      await audit(body.active ? 'promo.activate' : 'promo.deactivate', null, { promo: promo.id, code: promo.code });
      return json({ ok: true });
    }

    // ---- Health -------------------------------------------------------------
    if (action === 'health') {
      const pk = Deno.env.get('STRIPE_PUBLISHABLE_KEY') || '';
      const out: Record<string, unknown> = {
        stripe: {
          configured: !!stripe,
          mode: stripe ? (IS_LIVE ? 'live' : 'test') : null,
          restricted_key: STRIPE_SECRET_KEY.startsWith('rk_'),
          webhook_secret_set: !!Deno.env.get('STRIPE_WEBHOOK_SECRET'),
          publishable_key_set: !!pk,
          publishable_key_matches: !pk || pk.startsWith(IS_LIVE ? 'pk_live_' : 'pk_test_'),
          price_overrides: ['MONTHLY', 'YEARLY', 'LIFETIME'].filter((t) => !!Deno.env.get(`STRIPE_PRICE_${t}`)),
        },
        required_events: REQUIRED_WEBHOOK_EVENTS,
        app_url: APP_URL,
      };
      const errors: Record<string, string> = {};
      if (stripe) {
        const [prices, hooks, failed] = await Promise.all([
          Promise.all(Object.entries(PRICE_BY_TIER).map(async ([tier, id]) => {
            try {
              const p = await stripe.prices.retrieve(id, { expand: ['product'] });
              // deno-lint-ignore no-explicit-any
              const prod: any = p.product;
              return {
                tier, id, ok: true, active: p.active, unit_amount: p.unit_amount, currency: p.currency,
                interval: p.recurring?.interval || null, livemode: p.livemode,
                product: prod?.name || null, product_active: prod?.active ?? null,
                statement_descriptor: prod?.statement_descriptor || null,
              };
            } catch (e) { return { tier, id, ok: false, error: errMsg(e) }; }
          })),
          stripe.webhookEndpoints.list({ limit: 20 })
            .then((r) => r.data.map((w) => ({
              id: w.id, url: w.url, status: w.status, enabled_events: w.enabled_events, api_version: w.api_version, livemode: w.livemode,
            })))
            .catch((e) => { errors.webhooks = errMsg(e); return null; }),
          // Events Stripe couldn't deliver to a webhook (last 30 days).
          stripe.events.list({ delivery_success: false, limit: 25, created: { gte: Math.floor(Date.now() / 1000) - 30 * 86400 } })
            .then((r) => r.data.map((e) => ({ id: e.id, type: e.type, created: toISO(e.created), pending: e.pending_webhooks })))
            .catch((e) => { errors.failed_events = errMsg(e); return null; }),
        ]);
        out.prices = prices;
        out.webhooks = hooks;
        out.failed_events = failed;
      }
      const since30 = new Date(Date.now() - 30 * 86400000).toISOString();
      const [{ data: recent }, { data: month }] = await Promise.all([
        admin.from('stripe_events').select('id, type, received_at').order('received_at', { ascending: false }).limit(25),
        admin.from('stripe_events').select('type').gte('received_at', since30).limit(5000),
      ]);
      const byType: Record<string, number> = {};
      (month || []).forEach((r) => { byType[r.type || 'unknown'] = (byType[r.type || 'unknown'] || 0) + 1; });
      out.events = { recent: recent || [], by_type_30d: byType };
      const { error: auditErr } = await admin.from('admin_audit_log').select('id', { head: true, count: 'exact' });
      out.audit_log_ready = !auditErr;
      out.errors = errors;
      return json(out);
    }

    // ---- Audit log ------------------------------------------------------------
    if (action === 'audit-list') {
      const limit = Math.min(200, Math.max(1, Number(body.limit) || 100));
      let q = admin.from('admin_audit_log').select('*').order('id', { ascending: false }).limit(limit);
      if (Number(body.before) > 0) q = q.lt('id', Number(body.before));
      if (typeof body.prefix === 'string' && /^[a-z._]{1,40}$/.test(body.prefix)) q = q.like('action', `${body.prefix}%`);
      if (typeof body.targetUserId === 'string' && body.targetUserId) q = q.eq('target_user_id', body.targetUserId);
      const { data, error } = await q;
      if (error) return json({ error: error.message }, 500);
      return json({ entries: data || [], hasMore: (data || []).length === limit });
    }

    // ---- Content ------------------------------------------------------------
    if (action === 'feedback-list') {
      const { data } = await admin.from('feedback').select('*').order('created_date', { ascending: false }).limit(500);
      return json({ feedback: data || [] });
    }

    if (action === 'feedback-status') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      const status = body.status === 'resolved' ? 'resolved' : 'open';
      await admin.from('feedback').update({ status }).eq('id', body.id);
      await audit('feedback.status', null, { id: body.id, status });
      return json({ ok: true });
    }

    if (action === 'feedback-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('feedback').delete().eq('id', body.id);
      await audit('feedback.delete', null, { id: body.id });
      return json({ ok: true });
    }

    if (action === 'newsletter-list') {
      const { data } = await admin.from('newsletter_subscribers')
        .select('id, email, source, created_at').order('created_at', { ascending: false }).limit(5000);
      return json({ subscribers: data || [] });
    }

    if (action === 'newsletter-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('newsletter_subscribers').delete().eq('id', body.id);
      await audit('newsletter.delete', null, { id: body.id });
      return json({ ok: true });
    }

    if (action === 'announcement-list') {
      const { data } = await admin.from('announcements').select('*').order('created_date', { ascending: false }).limit(200);
      return json({ announcements: data || [] });
    }

    if (action === 'announcement-save') {
      const a = body.announcement || {};
      const title = (a.title || '').trim();
      if (!title) return json({ error: 'title is required' }, 400);
      const row = {
        title: title.slice(0, 200),
        body: (a.body || '').slice(0, 2000) || null,
        level: ['info', 'warning', 'success'].includes(a.level) ? a.level : 'info',
        published: !!a.published,
      };
      const { data, error } = a.id
        ? await admin.from('announcements').update({ ...row, updated_date: new Date().toISOString() }).eq('id', a.id).select().single()
        : await admin.from('announcements').insert({ ...row, created_by: me.id }).select().single();
      if (error) return json({ error: error.message }, 400);
      await audit('announcement.save', null, { id: data.id, title: row.title, published: row.published });
      return json({ announcement: data });
    }

    if (action === 'announcement-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('announcements').delete().eq('id', body.id);
      await audit('announcement.delete', null, { id: body.id });
      return json({ ok: true });
    }

    if (action === 'changelog-list') {
      const { data } = await admin.from('changelog').select('*').order('version', { ascending: false }).limit(200);
      return json({ changelog: data || [] });
    }

    if (action === 'changelog-save') {
      const c = body.entry || {};
      const version = (c.version || '').trim();
      if (!version) return json({ error: 'version is required' }, 400);
      const entries = Array.isArray(c.entries)
        ? c.entries.filter((e: { text?: string }) => e && e.text).map((e: { type?: string; text: string }) => ({
            type: ['new', 'improved', 'fixed'].includes(e.type || '') ? e.type : 'new',
            text: String(e.text).slice(0, 500),
          }))
        : [];
      const row = { version: version.slice(0, 40), date: (c.date || '').slice(0, 60) || null, entries, published: c.published !== false };
      const { data, error } = c.id
        ? await admin.from('changelog').update({ ...row, updated_date: new Date().toISOString() }).eq('id', c.id).select().single()
        : await admin.from('changelog').insert({ ...row, created_by: me.id }).select().single();
      if (error) return json({ error: error.message }, 400);
      await audit('changelog.save', null, { id: data.id, version: row.version, published: row.published });
      return json({ entry: data });
    }

    if (action === 'changelog-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('changelog').delete().eq('id', body.id);
      await audit('changelog.delete', null, { id: body.id });
      return json({ ok: true });
    }

    if (action === 'set-accent') {
      const accent = body.accent;
      if (accent !== null && !/^#[0-9a-fA-F]{6}$/.test(String(accent || ''))) {
        return json({ error: 'Invalid color' }, 400);
      }
      await admin.from('app_settings').upsert({ id: 'global', accent: accent || null, updated_at: new Date().toISOString() });
      await audit('appearance.accent', null, { accent: accent || null });
      return json({ ok: true, accent: accent || null });
    }

    // Ask D20: who can use it, which model, and the monthly caps. Settings
    // only; no user content ever reaches this action or the audit trail.
    if (action === 'd20-settings-save') {
      const s = body.settings || {};
      const patch: Record<string, unknown> = { id: 'global', updated_at: new Date().toISOString() };
      if (s.d20_access !== undefined) {
        if (!['off', 'admins', 'everyone'].includes(s.d20_access)) return json({ error: 'Invalid access' }, 400);
        patch.d20_access = s.d20_access;
      }
      if (s.d20_model !== undefined) {
        if (!/^claude-[a-z0-9-]{3,60}$/.test(String(s.d20_model))) return json({ error: 'Invalid model id' }, 400);
        patch.d20_model = s.d20_model;
      }
      for (const k of ['d20_free_monthly', 'd20_plus_monthly']) {
        if (s[k] === undefined) continue;
        const n = Number(s[k]);
        if (!Number.isInteger(n) || n < 0 || n > 10000) return json({ error: `Invalid ${k}` }, 400);
        patch[k] = n;
      }
      const { error } = await admin.from('app_settings').upsert(patch);
      if (error) return json({ error: error.message }, 500);
      const { id: _id, updated_at: _u, ...changed } = patch;
      await audit('d20.settings', null, changed);
      return json({ ok: true });
    }

    // This month's D20 usage: totals by status and model, and the heaviest
    // users (ids and counts only), for cost tracking.
    if (action === 'd20-usage') {
      const start = new Date();
      start.setUTCDate(1);
      start.setUTCHours(0, 0, 0, 0);
      const rows: Array<Record<string, any>> = [];
      for (let from = 0; from < 50000; from += 1000) {
        const { data, error } = await admin.from('d20_usage')
          .select('user_id, model, status, input_tokens, output_tokens, cache_read_tokens, cache_write_tokens')
          .gte('created_at', start.toISOString()).order('id').range(from, from + 999);
        if (error) return json({ error: error.message }, 500);
        rows.push(...(data || []));
        if (!data || data.length < 1000) break;
      }
      const byModel: Record<string, { asks: number; input: number; output: number; cache_read: number; cache_write: number }> = {};
      const byStatus: Record<string, number> = {};
      const byUser: Record<string, number> = {};
      for (const r of rows) {
        const m = (byModel[r.model] ||= { asks: 0, input: 0, output: 0, cache_read: 0, cache_write: 0 });
        m.asks += 1;
        m.input += r.input_tokens || 0;
        m.output += r.output_tokens || 0;
        m.cache_read += r.cache_read_tokens || 0;
        m.cache_write += r.cache_write_tokens || 0;
        byStatus[r.status] = (byStatus[r.status] || 0) + 1;
        byUser[r.user_id] = (byUser[r.user_id] || 0) + 1;
      }
      const top = Object.entries(byUser).sort((a, b) => b[1] - a[1]).slice(0, 10);
      const emails: Record<string, string> = {};
      await Promise.all(top.map(async ([id]) => {
        const { data } = await admin.auth.admin.getUserById(id);
        if (data?.user?.email) emails[id] = data.user.email;
      }));
      return json({
        since: start.toISOString(),
        asks: rows.length,
        users: Object.keys(byUser).length,
        by_model: byModel,
        by_status: byStatus,
        top_users: top.map(([id, asks]) => ({ id, email: emails[id] || null, asks })),
      });
    }

    if (action === 'blog-list') {
      const { data } = await admin.from('blog_posts').select('*')
        .order('published_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false }).limit(200);
      return json({ posts: data || [] });
    }

    if (action === 'blog-save') {
      const p = body.post || {};
      const title = (p.title || '').trim();
      if (!title) return json({ error: 'title is required' }, 400);
      const slug = ((p.slug || title).toLowerCase().trim()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')).slice(0, 80);
      if (!slug) return json({ error: 'invalid slug' }, 400);
      const row = {
        slug,
        title: title.slice(0, 200),
        excerpt: (p.excerpt || '').slice(0, 500) || null,
        body: p.body || null,
        cover_image: (p.cover_image || '').slice(0, 500) || null,
        category: (p.category || 'GM Tips').slice(0, 60),
        author: (p.author || 'Trisden').slice(0, 80),
        published: !!p.published,
        published_at: p.published ? (p.published_at || new Date().toISOString()) : null,
        updated_at: new Date().toISOString(),
      };
      const { data, error } = p.id
        ? await admin.from('blog_posts').update(row).eq('id', p.id).select().single()
        : await admin.from('blog_posts').insert({ ...row, created_by: me.id }).select().single();
      if (error) return json({ error: error.message }, 400);
      await audit('blog.save', null, { id: data.id, slug, published: row.published });
      return json({ post: data });
    }

    if (action === 'blog-delete') {
      if (!body.id) return json({ error: 'id is required' }, 400);
      await admin.from('blog_posts').delete().eq('id', body.id);
      await audit('blog.delete', null, { id: body.id });
      return json({ ok: true });
    }

    return json({ error: 'Unknown action' }, 400);
  } catch (e) {
    if (e instanceof Response) return e;
    console.error('admin-api failed:', String(errMsg(e)).slice(0, 200));
    return json({ error: errMsg(e) }, 500);
  }
});
