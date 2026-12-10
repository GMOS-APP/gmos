// create-checkout — starts a Stripe Checkout Session for a paid tier.
// Verifies the caller's JWT, then (service role) gets-or-creates their Stripe
// customer and persists stripe_customer_id. Monthly/yearly = subscription mode,
// lifetime = one-time payment mode. Only Free accounts can start a checkout:
// anyone on a paid plan gets a 409 { error, code: 'already_subscribed' } and
// changes or cancels through Manage subscription instead.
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

// Price IDs aren't secret. The defaults follow the key's mode, so swapping
// STRIPE_SECRET_KEY between test (sk_test_/rk_test_) and live (sk_live_/rk_live_)
// switches every price at once and a live key can never point at sandbox prices.
// The STRIPE_PRICE_* secrets still override when set.
const IS_LIVE = /^(sk|rk)_live_/.test(STRIPE_SECRET_KEY);
const TEST_PRICES = {
  monthly: 'price_1TjUjMGuBN0ONk5zc5QSf2DL',
  yearly: 'price_1TjqScGuBN0ONk5zZdZnU0Im',
  lifetime: 'price_1TjUjOGuBN0ONk5zbkrDfsB8',
};
// Live Prices in the Hook & Quill LLC account (founding-member rates).
const LIVE_PRICES = {
  monthly: 'price_1Ui4IFKEXBWkZdPTIPCyKE83', // $3.99 / month
  yearly: 'price_1Ui4IcKEXBWkZdPTUpMOnYPS', // $37.99 / year
  lifetime: 'price_1Ui4JLKEXBWkZdPTqtrZMKXS', // $49.99 once
};
const DEFAULT_PRICES = IS_LIVE ? LIVE_PRICES : TEST_PRICES;
const PRICE_BY_TIER: Record<string, string | undefined> = {
  monthly: Deno.env.get('STRIPE_PRICE_MONTHLY') || DEFAULT_PRICES.monthly,
  yearly: Deno.env.get('STRIPE_PRICE_YEARLY') || DEFAULT_PRICES.yearly,
  lifetime: Deno.env.get('STRIPE_PRICE_LIFETIME') || DEFAULT_PRICES.lifetime,
};

// Monthly and Yearly start with a free trial (card taken at checkout, first charge
// when it ends). One trial per customer: anyone who has ever had a subscription
// in this Stripe account pays from day one. Keep in step with TRIAL_DAYS in src/lib/plans.js.
const TRIAL_DAYS = 14;
// Keep in step with LIFETIME_GUARANTEE_DAYS in src/lib/plans.js and the Terms.
const LIFETIME_GUARANTEE_DAYS = 14;

// #region checkout-rules
// Pure checkout rules. Nothing in this region may use Deno, Stripe, Supabase or
// anything declared outside it: scripts/billing.test.mjs extracts the region,
// transpiles it and unit-tests it.

// Only Free accounts can start a checkout. Without this a subscriber could buy
// Lifetime and keep being billed for the subscription (or start a second one).
// Returns the message shown to the user, or null when checkout may go ahead.
export function checkoutRefusal(plan: string | null | undefined): string | null {
  const p = plan || 'free';
  if (p === 'free') return null;
  if (p === 'lifetime') {
    return 'You already have GM/OS+ Lifetime, so there is nothing more to buy. Your receipts are under Billing & receipts in Account settings.';
  }
  if (p === 'monthly' || p === 'yearly') {
    const label = p === 'monthly' ? 'Monthly' : 'Yearly';
    return `You're already on GM/OS+ ${label}. To switch plans or cancel, open Manage subscription in Account settings.`;
  }
  return 'Your account already has GM/OS+, so there is nothing to buy.';
}

// "$3.99" from a Stripe unit_amount in the currency's minor unit.
export function formatPrice(unitAmount: number | null | undefined, currency: string | null | undefined): string | null {
  if (typeof unitAmount !== 'number' || !currency) return null;
  try {
    const fmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() });
    const digits = fmt.resolvedOptions().maximumFractionDigits ?? 2;
    return fmt.format(unitAmount / 10 ** digits);
  } catch {
    return null;
  }
}

// The line shown above Checkout's pay button: renewal terms for subscriptions,
// one-time terms for Lifetime. Amounts come from the Stripe Price; if it
// couldn't be read the wording still holds, just without the amount.
export function checkoutTermsText(o: {
  mode: 'subscription' | 'payment';
  price: string | null;
  interval?: string | null;
  intervalCount?: number | null;
  trialDays?: number;
  guaranteeDays: number;
  termsUrl: string;
}): string {
  if (o.mode === 'payment') {
    const what = o.price ? `One-time payment of ${o.price}.` : 'One-time payment.';
    return `${what} No subscription and nothing renews. ${o.guaranteeDays}-day money-back guarantee. Terms: ${o.termsUrl}`;
  }
  const interval = o.interval || 'month';
  const count = o.intervalCount && o.intervalCount > 1 ? o.intervalCount : 1;
  const cadence = count > 1 ? `every ${count} ${interval}s` : `every ${interval}`;
  const rate = o.price ? (count > 1 ? `${o.price} ${cadence}` : `${o.price}/${interval}`) : null;
  const renews = rate ? `renews automatically at ${rate}` : `renews automatically ${cadence}`;
  const lead = o.trialDays
    ? `Nothing is charged during your ${o.trialDays}-day free trial. After it, your plan ${renews} until you cancel.`
    : `Your plan ${renews} until you cancel.`;
  return `${lead} Cancel anytime in Account settings. Terms: ${o.termsUrl}`;
}
// #endregion checkout-rules

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
  httpClient: Stripe.createFetchHttpClient(),
});

// True if this customer has never had a subscription (any status) in this Stripe account.
async function trialEligible(customerId?: string | null): Promise<boolean> {
  if (!customerId) return true;
  try {
    const subs = await stripe.subscriptions.list({ customer: customerId, status: 'all', limit: 1 });
    return subs.data.length === 0;
  } catch (e) {
    // A customer from the other mode or since deleted: treat as new.
    if ((e as { code?: string }).code === 'resource_missing') return true;
    throw e;
  }
}

Deno.serve(async (req) => {
  const CORS_HEADERS = cors(req.headers.get('Origin'));
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS_HEADERS });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });

    const userClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return Response.json({ error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });

    const body = await req.json().catch(() => ({}));
    const { tier, embedded } = body;

    // 'offer': what the app should advertise to this user (trial or not).
    if (body.action === 'offer') {
      const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
      const { data: profile } = await admin
        .from('user_profiles').select('plan, stripe_customer_id').eq('id', user.id).maybeSingle();
      const eligible = (profile?.plan || 'free') === 'free' && await trialEligible(profile?.stripe_customer_id);
      return Response.json({ trialDays: eligible ? TRIAL_DAYS : 0 }, { headers: CORS_HEADERS });
    }

    // Embedded checkout (a modal inside GM/OS) needs the publishable key, which
    // must match the secret key's mode; without it we fall back to redirecting.
    const PUBLISHABLE_KEY = Deno.env.get('STRIPE_PUBLISHABLE_KEY') || '';
    const useEmbedded = embedded === true && PUBLISHABLE_KEY.startsWith(IS_LIVE ? 'pk_live_' : 'pk_test_');
    if (!['monthly', 'yearly', 'lifetime'].includes(tier)) {
      return Response.json({ error: 'Invalid tier' }, { status: 400, headers: CORS_HEADERS });
    }
    const priceId = PRICE_BY_TIER[tier];
    if (!priceId) {
      return Response.json({ error: 'Price not configured for tier' }, { status: 500, headers: CORS_HEADERS });
    }

    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    // Get-or-create the Stripe customer (service role bypasses the no-UPDATE RLS).
    const { data: profile, error: profileError } = await admin
      .from('user_profiles').select('plan, stripe_customer_id').eq('id', user.id).maybeSingle();
    if (profileError) throw new Error('Could not load your account. Please try again.');

    // Only Free accounts can buy: a paid plan is changed or canceled through
    // Manage subscription (the Stripe billing portal), never a second checkout.
    const refusal = checkoutRefusal(profile?.plan);
    if (refusal) return Response.json({ error: refusal, code: 'already_subscribed' }, { status: 409, headers: CORS_HEADERS });

    let customerId = profile?.stripe_customer_id as string | undefined;
    // A customer saved under the other mode (e.g. a test-mode customer after
    // switching to the live key) or since deleted can't be used: start fresh.
    if (customerId) {
      try {
        const existing = await stripe.customers.retrieve(customerId);
        if ((existing as { deleted?: boolean }).deleted) customerId = undefined;
      } catch (e) {
        if ((e as { code?: string }).code === 'resource_missing') customerId = undefined;
        else throw e;
      }
    }
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { supabase_user_id: user.id },
      });
      customerId = customer.id;
      // The webhook maps refunds and disputes back to the user through this
      // column, so a failed save must stop the checkout.
      const { error: saveError } = await admin.from('user_profiles')
        .update({ stripe_customer_id: customerId, updated_at: new Date().toISOString() })
        .eq('id', user.id);
      if (saveError) throw new Error('Could not save your billing details. Please try again.');
    }

    const mode = tier === 'lifetime' ? 'payment' : 'subscription';
    const trial = mode === 'subscription' && await trialEligible(customerId);

    // Renewal / one-time terms shown above the pay button, from the Price itself.
    let price: Stripe.Price | null = null;
    try {
      price = await stripe.prices.retrieve(priceId);
    } catch {
      price = null; // the text falls back to wording without the amount
    }
    const termsText = checkoutTermsText({
      mode,
      price: formatPrice(price?.unit_amount, price?.currency),
      interval: price?.recurring?.interval ?? (tier === 'yearly' ? 'year' : 'month'),
      intervalCount: price?.recurring?.interval_count ?? 1,
      trialDays: trial ? TRIAL_DAYS : 0,
      guaranteeDays: LIFETIME_GUARANTEE_DAYS,
      termsUrl: `${APP_URL}/Terms`,
    });

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode,
      line_items: [{ price: priceId, quantity: 1 }],
      client_reference_id: user.id,
      metadata: { supabase_user_id: user.id, tier },
      ...(mode === 'subscription'
        ? {
          subscription_data: {
            metadata: { supabase_user_id: user.id, tier },
            ...(trial
              ? { trial_period_days: TRIAL_DAYS, trial_settings: { end_behavior: { missing_payment_method: 'cancel' as const } } }
              : {}),
          },
          // Always take a card, so the plan carries on after the trial.
          payment_method_collection: 'always' as const,
        }
        : {}),
      allow_promotion_codes: true,
      custom_text: { submit: { message: termsText } },
      // Card statements read "<account prefix>* GMOS" for the one-time Lifetime
      // payment. Subscriptions can't take a per-charge suffix; their descriptor
      // ("HOOK & QUILL GMOS") is set on the Monthly/Yearly products in Stripe.
      ...(mode === 'payment' ? { payment_intent_data: { statement_descriptor_suffix: 'GMOS' } } : {}),
      ...(useEmbedded
        ? {
          ui_mode: 'embedded' as const,
          redirect_on_completion: 'if_required' as const,
          return_url: `${APP_URL}/AccountSettings?checkout=success`,
        }
        : {
          success_url: `${APP_URL}/AccountSettings?checkout=success`,
          cancel_url: `${APP_URL}/Upgrade?checkout=cancel`,
        }),
    });

    if (useEmbedded) {
      return Response.json({ clientSecret: session.client_secret, publishableKey: PUBLISHABLE_KEY, trialDays: trial ? TRIAL_DAYS : 0 }, { headers: CORS_HEADERS });
    }
    return Response.json({ url: session.url, trialDays: trial ? TRIAL_DAYS : 0 }, { headers: CORS_HEADERS });
  } catch (error) {
    console.error('create-checkout failed:', String((error as Error)?.message).slice(0, 200));
    return Response.json({ error: (error as Error).message }, { status: 500, headers: CORS_HEADERS });
  }
});
