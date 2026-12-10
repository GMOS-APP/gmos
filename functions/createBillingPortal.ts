// create-billing-portal — the billing backend for a signed-in user.
//   action 'portal' (default): a Stripe Customer Portal session URL. Optional
//     flow 'payment_method_update' deep-links straight to updating the card.
//   action 'status': plan, subscription state, renewal date, card on file and
//     recent invoices — powers the in-app "Manage subscription" slide-out.
//   action 'cancel' / 'resume': set or clear cancel_at_period_end on the user's
//     own subscription. The stripe-webhook keeps user_profiles in sync.
// Returns no_customer (400) for users who never checked out.
import { createClient } from 'npm:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@^17';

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
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')!;
const APP_URL = Deno.env.get('APP_URL') || 'https://gmos.app';

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
  httpClient: Stripe.createFetchHttpClient(),
});

Deno.serve(async (req) => {
  const CORS_HEADERS = cors(req.headers.get('Origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });
  const json = (b: unknown, status = 200) => Response.json(b, { status, headers: CORS_HEADERS });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Unauthorized' }, 401);

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: 'Unauthorized' }, 401);

    let body: { action?: string; flow?: string } = {};
    try { body = await req.json(); } catch { /* empty body = portal */ }
    const action = body.action || 'portal';

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
    const { data: profile } = await admin
      .from('user_profiles')
      .select('plan, plan_expires_at, stripe_customer_id, stripe_subscription_id')
      .eq('id', user.id).maybeSingle();
    const customerId = profile?.stripe_customer_id as string | undefined;
    const subId = profile?.stripe_subscription_id as string | undefined;

    // deno-lint-ignore no-explicit-any
    const cardOf = (pm: any) => {
      if (pm?.card) return { brand: pm.card.brand, last4: pm.card.last4, exp_month: pm.card.exp_month, exp_year: pm.card.exp_year };
      // Stripe Link wallets carry no card details.
      if (pm?.type === 'link') return { brand: 'link', last4: null, exp_month: null, exp_year: null };
      return null;
    };

    if (action === 'status') {
      const out: Record<string, unknown> = {
        plan: profile?.plan || 'free',
        plan_expires_at: profile?.plan_expires_at || null,
        subscription: null,
        card: null,
        invoices: [],
      };
      if (!customerId) return json(out);
      try {
        // The subscription (monthly/yearly) — only ever the user's own.
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(subId, { expand: ['default_payment_method'] });
          if (sub.customer === customerId) {
            const item = sub.items.data[0];
            // deno-lint-ignore no-explicit-any
            const anyItem = item as any, anySub = sub as any;
            out.subscription = {
              status: sub.status,
              cancel_at_period_end: sub.cancel_at_period_end,
              current_period_end: anyItem?.current_period_end ?? anySub.current_period_end ?? null,
              amount: item?.price?.unit_amount ?? null,
              currency: item?.price?.currency ?? 'usd',
              interval: item?.price?.recurring?.interval ?? null,
            };
            out.card = cardOf(sub.default_payment_method);
          }
        }
        if (!out.card) {
          const cust = await stripe.customers.retrieve(customerId, { expand: ['invoice_settings.default_payment_method'] });
          // deno-lint-ignore no-explicit-any
          out.card = cardOf((cust as any)?.invoice_settings?.default_payment_method);
        }
        if (!out.card) {
          // Neither the subscription nor the customer names a default: use the
          // payment method saved at checkout.
          const pms = await stripe.customers.listPaymentMethods(customerId, { limit: 1 });
          out.card = cardOf(pms.data[0]);
        }
        const invoices = await stripe.invoices.list({ customer: customerId, limit: 6 });
        out.invoices = invoices.data
          .filter((i) => i.status !== 'draft')
          .map((i) => ({
            id: i.id,
            number: i.number,
            created: i.created,
            amount_paid: i.amount_paid,
            currency: i.currency,
            status: i.status,
            url: i.hosted_invoice_url,
          }));
      } catch (e) {
        // A customer from the other Stripe mode: report the plan without billing details.
        if ((e as { code?: string }).code !== 'resource_missing') throw e;
      }
      return json(out);
    }

    if (action === 'cancel' || action === 'resume') {
      if (!customerId || !subId) return json({ error: 'no_subscription' }, 400);
      const sub = await stripe.subscriptions.retrieve(subId);
      if (sub.customer !== customerId) return json({ error: 'no_subscription' }, 400);
      const updated = await stripe.subscriptions.update(subId, { cancel_at_period_end: action === 'cancel' });
      return json({ ok: true, cancel_at_period_end: updated.cancel_at_period_end });
    }

    if (action !== 'portal') return json({ error: 'Unknown action' }, 400);
    if (!customerId) return json({ error: 'no_customer' }, 400);

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${APP_URL}/AccountSettings`,
      ...(body.flow === 'payment_method_update'
        ? { flow_data: { type: 'payment_method_update' as const } }
        : {}),
    });
    return json({ url: session.url });
  } catch (error) {
    // A customer from the other Stripe mode (or deleted) has no billing account here.
    if ((error as { code?: string }).code === 'resource_missing') return json({ error: 'no_customer' }, 400);
    console.error('create-billing-portal failed:', String((error as Error)?.message).slice(0, 200));
    return json({ error: (error as Error).message }, 500);
  }
});
