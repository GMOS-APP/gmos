// stripe-webhook — server-to-server endpoint Stripe calls to keep
// user_profiles.plan in sync. Deploy with verify_jwt=false (no Supabase JWT).
// NO CORS gating: Stripe sends no Origin header and browsers never call this.
// The body MUST be read raw and signature-verified before it is trusted.
//
// Failure model: any database or Stripe error while handling an event returns
// 500, so Stripe retries it (for up to 3 days). An event id is recorded in
// stripe_events only AFTER it was handled successfully, so a failed or
// interrupted event is never deduped away. Every handler is idempotent (it sets
// state, never increments), so a retry or a concurrent duplicate is harmless.
//
// Events this endpoint must be subscribed to in the Stripe dashboard:
//   checkout.session.completed, checkout.session.async_payment_succeeded,
//   checkout.session.async_payment_failed, customer.subscription.updated,
//   customer.subscription.deleted, invoice.paid, invoice.payment_failed,
//   charge.refunded, charge.dispute.created
import { createClient } from 'npm:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@^17';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')!;
const WEBHOOK_SECRET = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;

// Recurring Prices by tier: both the sandbox and live IDs (see createCheckout.ts),
// plus any STRIPE_PRICE_* overrides, so events from either mode map correctly.
const MONTHLY_PRICES = new Set([
  'price_1TjUjMGuBN0ONk5zc5QSf2DL', // test
  'price_1Ui4IFKEXBWkZdPTIPCyKE83', // live
  Deno.env.get('STRIPE_PRICE_MONTHLY'),
].filter(Boolean));
const YEARLY_PRICES = new Set([
  'price_1TjqScGuBN0ONk5zZdZnU0Im', // test
  'price_1Ui4IcKEXBWkZdPTUpMOnYPS', // live
  Deno.env.get('STRIPE_PRICE_YEARLY'),
].filter(Boolean));

const stripe = new Stripe(STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
  httpClient: Stripe.createFetchHttpClient(),
});
const cryptoProvider = Stripe.createSubtleCryptoProvider();

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// #region billing-rules
// Pure plan decisions. Nothing in this region may use Deno, Stripe, Supabase or
// anything declared outside it: scripts/billing.test.mjs extracts the region,
// transpiles it and unit-tests it.

export type PlanChange =
  | { action: 'grant' }
  | { action: 'revoke' }
  | { action: 'none'; reason: string };

export type ProfileState = { plan?: string | null; stripe_subscription_id?: string | null } | null;

// Subscription statuses that carry GM/OS+. past_due keeps access while Stripe
// retries the card; when the retries run out Stripe moves the subscription to
// canceled or unpaid (per the dashboard's dunning setting) and that downgrades.
export const PLUS_SUB_STATUSES = ['active', 'trialing', 'past_due'];
// Statuses that mean no paid access. (paused only happens if a trial is set to
// pause instead of cancel when no card is on file; we cancel, but handle it.)
export const FREE_SUB_STATUSES = ['canceled', 'unpaid', 'incomplete', 'incomplete_expired', 'paused'];

// What a subscription's current status means for the user's plan.
// Lifetime is never touched by subscription events. A downgrade only applies to
// the subscription the profile tracks (or when it tracks none), so a late event
// for an old, ended subscription can't take away a newer one.
export function subscriptionPlanChange(
  status: string | null | undefined,
  subscriptionId: string | null | undefined,
  profile: ProfileState,
): PlanChange {
  if (profile?.plan === 'lifetime') return { action: 'none', reason: 'lifetime plan is never changed by subscription events' };
  if (status && PLUS_SUB_STATUSES.includes(status)) return { action: 'grant' };
  if (status && FREE_SUB_STATUSES.includes(status)) {
    const tracked = profile?.stripe_subscription_id;
    if (tracked && subscriptionId && tracked !== subscriptionId) {
      return { action: 'none', reason: 'event is for a subscription the profile no longer tracks' };
    }
    return { action: 'revoke' };
  }
  return { action: 'none', reason: `unhandled subscription status: ${status ?? 'none'}` };
}

// Lifetime is a one-time Checkout payment. Grant it only once the money has
// cleared: payment_status 'paid' (cards; delayed methods report it through
// checkout.session.async_payment_succeeded) or 'no_payment_required' (a 100%
// promo code, so there is nothing to clear). 'unpaid' waits for the async event.
export function lifetimeCheckoutChange(
  session: { mode?: string | null; payment_status?: string | null } | null,
): PlanChange {
  if (session?.mode !== 'payment') return { action: 'none', reason: 'not a one-time payment checkout' };
  if (session.payment_status === 'paid' || session.payment_status === 'no_payment_required') return { action: 'grant' };
  return { action: 'none', reason: `payment not cleared yet (${session.payment_status ?? 'unknown'})` };
}

// A refund or dispute made in Stripe. Only the Lifetime payment itself can take
// Lifetime away: a full refund or any dispute of it moves the user to Free.
// Refunds of subscription charges never change the plan (the subscription's own
// events do). An admin-console refund marked "keep plan" leaves it in place.
export function chargeReversalChange(input: {
  kind: 'refund' | 'dispute';
  plan: string | null | undefined;
  isLifetimeCharge: boolean;
  fullyRefunded?: boolean;
  keepPlan?: boolean;
}): PlanChange {
  if (input.plan !== 'lifetime') return { action: 'none', reason: 'user is not on Lifetime' };
  if (!input.isLifetimeCharge) return { action: 'none', reason: 'not the Lifetime payment' };
  if (input.kind === 'refund') {
    if (!input.fullyRefunded) return { action: 'none', reason: 'partial refund' };
    if (input.keepPlan) return { action: 'none', reason: 'refunded from the admin console with "keep plan"' };
  }
  return { action: 'revoke' };
}
// #endregion billing-rules

const toISO = (unixSeconds?: number | null) =>
  unixSeconds ? new Date(unixSeconds * 1000).toISOString() : null;

// current_period_end lives on the subscription in older API versions but moved
// to the line items in newer ones — read whichever is present.
// deno-lint-ignore no-explicit-any
const periodEnd = (sub: any) =>
  toISO(sub?.current_period_end ?? sub?.items?.data?.[0]?.current_period_end);

// An id from a field that may hold the id or the expanded object.
// deno-lint-ignore no-explicit-any
const idOf = (v: any): string | null => (typeof v === 'string' ? v : v?.id ?? null);

// Map an active subscription price back to our tier name.
function tierFromPriceId(priceId?: string | null): 'monthly' | 'yearly' | null {
  if (priceId && MONTHLY_PRICES.has(priceId)) return 'monthly';
  if (priceId && YEARLY_PRICES.has(priceId)) return 'yearly';
  return null;
}

type Profile = { id: string; plan: string | null; stripe_subscription_id: string | null };
// deno-lint-ignore no-explicit-any
type StripeEvent = { id: string; type: string; data: { object: any } };

// A failed database call must fail the event (500 → Stripe retries), never be ignored.
function dbFailure(what: string, error: { code?: string; message?: string }): Error {
  return new Error(`${what} failed (${error.code ?? 'no code'}): ${error.message ?? 'unknown error'}`);
}

async function profileWhere(column: 'id' | 'stripe_customer_id', value: string): Promise<Profile | null> {
  const { data, error } = await admin
    .from('user_profiles').select('id, plan, stripe_subscription_id').eq(column, value).maybeSingle();
  if (error) throw dbFailure('user_profiles read', error);
  return (data as Profile | null) ?? null;
}

// Our user from event metadata, else by the Stripe customer saved on their profile.
// deno-lint-ignore no-explicit-any
async function resolveProfile(obj: any): Promise<Profile | null> {
  const fromMeta = obj?.metadata?.supabase_user_id || obj?.client_reference_id;
  if (fromMeta) {
    const p = await profileWhere('id', fromMeta);
    if (p) return p;
  }
  const customerId = idOf(obj?.customer);
  return customerId ? await profileWhere('stripe_customer_id', customerId) : null;
}

// deno-lint-ignore no-explicit-any
async function updateProfile(userId: string, fields: Record<string, any>) {
  const { error } = await admin.from('user_profiles')
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (error) throw dbFailure('user_profiles update', error);
}

// Ids only: never log emails, names or card details.
function note(event: StripeEvent, message: string, extra: Record<string, unknown> = {}) {
  console.log(`[stripe-webhook] ${event.type} ${event.id}: ${message}`, extra);
}

const FREE = { plan: 'free', plan_expires_at: null, stripe_subscription_id: null };

// Apply a subscription's current state to the profile.
// deno-lint-ignore no-explicit-any
async function applySubscription(event: StripeEvent, profile: Profile, sub: any, fallbackTier?: string) {
  const change = subscriptionPlanChange(sub?.status, sub?.id, profile);
  if (change.action === 'grant') {
    const tier = tierFromPriceId(sub.items?.data?.[0]?.price?.id)
      || (fallbackTier === 'monthly' || fallbackTier === 'yearly' ? fallbackTier : 'monthly');
    await updateProfile(profile.id, { plan: tier, plan_expires_at: periodEnd(sub), stripe_subscription_id: sub.id });
  } else if (change.action === 'revoke') {
    await updateProfile(profile.id, FREE);
  } else {
    note(event, `no plan change: ${change.reason}`, { subscription: sub?.id ?? null, status: sub?.status ?? null });
  }
}

// The Checkout Session (if any) a payment came from. Only Lifetime uses
// one-time (payment-mode) Checkout, so mode 'payment' identifies a Lifetime charge.
async function checkoutSessionForPayment(paymentIntentId: string | null) {
  if (!paymentIntentId) return null;
  const sessions = await stripe.checkout.sessions.list({ payment_intent: paymentIntentId, limit: 1 });
  return sessions.data[0] ?? null;
}

// Take Lifetime away after a full refund or a dispute of the Lifetime payment.
// deno-lint-ignore no-explicit-any
async function applyChargeReversal(event: StripeEvent, kind: 'refund' | 'dispute', charge: any) {
  let profile = await resolveProfile(charge);
  const session = await checkoutSessionForPayment(idOf(charge?.payment_intent));
  if (!profile && session?.client_reference_id) profile = await profileWhere('id', session.client_reference_id);
  if (!profile) return note(event, 'no matching profile', { charge: charge?.id ?? null });

  let keepPlan = false;
  if (kind === 'refund' && profile.plan === 'lifetime' && charge.refunded) {
    const refunds = await stripe.refunds.list({ charge: charge.id, limit: 100 });
    keepPlan = refunds.data.some((r: Stripe.Refund) => r.metadata?.gmos_keep_plan === 'true');
  }
  const change = chargeReversalChange({
    kind,
    plan: profile.plan,
    isLifetimeCharge: session?.mode === 'payment',
    fullyRefunded: charge?.refunded === true,
    keepPlan,
  });
  if (change.action === 'revoke') {
    await updateProfile(profile.id, { plan: 'free', plan_expires_at: null });
    note(event, `Lifetime revoked after ${kind}`, { charge: charge.id, user: profile.id });
  } else if (change.action === 'none') {
    note(event, `no plan change: ${change.reason}`, { charge: charge?.id ?? null });
  }
}

async function handleEvent(event: StripeEvent) {
  const obj = event.data.object;

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const profile = await resolveProfile(obj);
      if (!profile) return note(event, 'no matching profile', { session: obj.id });
      if (obj.mode === 'payment') {
        // Lifetime — one-time payment, no subscription, never expires.
        const change = lifetimeCheckoutChange(obj);
        if (change.action === 'grant') await updateProfile(profile.id, { plan: 'lifetime', plan_expires_at: null });
        else note(event, `Lifetime not granted: ${change.action === 'none' ? change.reason : change.action}`, { session: obj.id });
      } else if (obj.mode === 'subscription' && obj.subscription) {
        const sub = await stripe.subscriptions.retrieve(idOf(obj.subscription)!);
        await applySubscription(event, profile, sub, obj.metadata?.tier);
      }
      return;
    }

    case 'checkout.session.async_payment_failed':
      // A delayed payment method (e.g. bank debit) failed: Lifetime was never granted.
      return note(event, 'async payment failed; Lifetime not granted', { session: obj.id });

    case 'customer.subscription.updated': {
      const profile = await resolveProfile(obj);
      if (!profile) return note(event, 'no matching profile', { subscription: obj.id });
      return await applySubscription(event, profile, obj);
    }

    case 'customer.subscription.deleted': {
      const profile = await resolveProfile(obj);
      if (!profile) return note(event, 'no matching profile', { subscription: obj.id });
      return await applySubscription(event, profile, { ...obj, status: 'canceled' });
    }

    case 'invoice.paid': {
      // Renewal — refresh expiry (and tier, in case of a monthly↔yearly switch).
      // Newer API versions move the subscription id under parent.subscription_details.
      const subId = idOf(obj.subscription ?? obj.parent?.subscription_details?.subscription);
      if (!subId) return;
      const profile = await resolveProfile(obj);
      if (!profile) return note(event, 'no matching profile', { invoice: obj.id });
      const sub = await stripe.subscriptions.retrieve(subId);
      return await applySubscription(event, profile, sub);
    }

    case 'invoice.payment_failed':
      // Intentionally no downgrade — Stripe retries (past_due keeps access); the
      // eventual customer.subscription.updated/deleted handles the downgrade.
      return;

    case 'charge.refunded':
      return await applyChargeReversal(event, 'refund', obj);

    case 'charge.dispute.created': {
      const charge = await stripe.charges.retrieve(idOf(obj.charge)!);
      console.warn(`[stripe-webhook] dispute opened ${event.id}`, { dispute: obj.id, charge: charge.id, reason: obj.reason ?? null });
      return await applyChargeReversal(event, 'dispute', charge);
    }

    default:
      return;
  }
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const sig = req.headers.get('stripe-signature');
  const body = await req.text();
  if (!sig) return new Response('Missing signature', { status: 400 });

  let event: StripeEvent;
  try {
    event = await stripe.webhooks.constructEventAsync(body, sig, WEBHOOK_SECRET, undefined, cryptoProvider) as unknown as StripeEvent;
  } catch (err) {
    console.error('stripe-webhook signature check failed:', String((err as Error)?.message).slice(0, 200));
    return new Response(`Invalid signature: ${(err as Error).message}`, { status: 400 });
  }

  // Idempotency: skip events already handled successfully.
  const { data: seen, error: seenErr } = await admin
    .from('stripe_events').select('id').eq('id', event.id).maybeSingle();
  if (seenErr) {
    console.error(`[stripe-webhook] ${event.type} ${event.id}: stripe_events read failed`, { code: seenErr.code ?? null, message: seenErr.message });
    return new Response('Database error', { status: 500 });
  }
  if (seen) return new Response('ok (already processed)', { status: 200 });

  try {
    await handleEvent(event);
  } catch (err) {
    // Not recorded as processed, so Stripe's retry runs it again.
    console.error(`[stripe-webhook] ${event.type} ${event.id}: handler failed`, { message: (err as Error).message });
    return new Response('Handler error', { status: 500 });
  }

  // Record it only now that it succeeded. 23505 = a concurrent delivery got
  // there first, which is fine. Any other failure → 500 so Stripe retries; the
  // handlers are idempotent, so running the event again is safe.
  const { error: markErr } = await admin.from('stripe_events').insert({ id: event.id, type: event.type });
  if (markErr && markErr.code !== '23505') {
    console.error(`[stripe-webhook] ${event.type} ${event.id}: stripe_events insert failed`, { code: markErr.code ?? null, message: markErr.message });
    return new Response('Database error', { status: 500 });
  }
  return new Response('ok', { status: 200 });
});
