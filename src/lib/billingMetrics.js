// Pure billing maths for the admin Revenue page. Inputs are the compact rows
// admin-api's `billing-overview` returns (amounts in cents, ISO dates).

const DAY = 86400000;
export const ACTIVE_STATUSES = ['active', 'trialing', 'past_due'];
const PAID_PLANS = ['plus', 'monthly', 'yearly', 'lifetime'];

/** "$1,234.50" from cents. */
export function formatMoney(cents, currency = 'usd', { compact = false } = {}) {
  const v = (Number(cents) || 0) / 100;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: (currency || 'usd').toUpperCase(),
      maximumFractionDigits: compact && Math.abs(v) >= 1000 ? 0 : 2,
    }).format(v);
  } catch {
    return `$${v.toFixed(2)}`;
  }
}

/** Monthly value of one subscription in cents, after any ongoing discount. */
export function monthlyValue(sub) {
  if (!sub) return 0;
  let amount = Number(sub.amount) || 0;
  const d = sub.discount;
  // A one-off ("once") coupon doesn't lower recurring revenue.
  if (d && d.duration !== 'once') {
    if (d.percent_off) amount = amount * (1 - d.percent_off / 100);
    else if (d.amount_off) amount = Math.max(0, amount - d.amount_off);
  }
  const count = Number(sub.interval_count) || 1;
  const perMonth = {
    day: amount * (30 / count),
    week: amount * (52 / 12 / count),
    month: amount / count,
    year: amount / (12 * count),
  }[sub.interval || 'month'];
  return Math.round(perMonth ?? amount);
}

/**
 * MRR and subscriber counts. Past-due subscriptions count toward MRR but are
 * flagged; free trials haven't paid yet, so they're counted but not in MRR.
 */
export function summarizeSubscriptions(subs = []) {
  const live = subs.filter((s) => ACTIVE_STATUSES.includes(s.status));
  const mrr = live.filter((s) => s.status !== 'trialing').reduce((n, s) => n + monthlyValue(s), 0);
  const byTier = {};
  live.forEach((s) => { byTier[s.tier] = (byTier[s.tier] || 0) + 1; });
  return {
    mrr,
    arr: mrr * 12,
    active: live.length,
    byTier,
    trialing: live.filter((s) => s.status === 'trialing').length,
    pastDue: live.filter((s) => s.status === 'past_due'),
    cancelling: live.filter((s) => s.cancel_at_period_end),
  };
}

/** Churned subscriptions (ended) within the last `days`. */
export function recentlyCanceled(subs = [], { days = 30, now = Date.now() } = {}) {
  const since = now - days * DAY;
  return subs.filter((s) => {
    const t = Date.parse(s.ended_at || s.canceled_at || '');
    return !ACTIVE_STATUSES.includes(s.status) && Number.isFinite(t) && t >= since;
  });
}

const net = (c) => (c.status === 'succeeded' ? c.amount - (c.amount_refunded || 0) : 0);

/** Gross, refunds and net (cents) for charges in the last `days`, plus Lifetime sales. */
export function revenueTotals(charges = [], { days = 30, now = Date.now() } = {}) {
  const since = now - days * DAY;
  const inWindow = charges.filter((c) => Date.parse(c.created) >= since);
  const ok = inWindow.filter((c) => c.status === 'succeeded');
  const gross = ok.reduce((n, c) => n + c.amount, 0);
  const refunds = ok.reduce((n, c) => n + (c.amount_refunded || 0), 0);
  const lifetime = ok.filter((c) => c.kind === 'one_time' && !c.refunded);
  return {
    gross,
    refunds,
    net: gross - refunds,
    payments: ok.length,
    failed: inWindow.filter((c) => c.status === 'failed').length,
    lifetimeSales: lifetime.length,
    lifetimeRevenue: lifetime.reduce((n, c) => n + net(c), 0),
    disputed: inWindow.filter((c) => c.disputed).length,
  };
}

/**
 * Net revenue per bucket (oldest first) for the chart: daily for ≤ 31 days,
 * otherwise weekly. Each bucket splits subscription vs one-time money.
 */
export function revenueSeries(charges = [], { days = 90, now = Date.now() } = {}) {
  const size = days <= 31 ? 1 : 7;
  const buckets = Math.ceil(days / size);
  const end = new Date(now);
  end.setHours(0, 0, 0, 0);
  const endMs = end.getTime() + DAY; // exclusive: end of today
  const start = endMs - buckets * size * DAY;
  const out = Array.from({ length: buckets }, (_, i) => {
    const from = new Date(start + i * size * DAY);
    return {
      start: from.toISOString(),
      label: from.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      subscription: 0,
      oneTime: 0,
      refunds: 0,
    };
  });
  charges.forEach((c) => {
    if (c.status !== 'succeeded') return;
    const t = Date.parse(c.created);
    if (!(t >= start && t < endMs)) return;
    const b = out[Math.floor((t - start) / (size * DAY))];
    if (!b) return;
    b[c.kind === 'one_time' ? 'oneTime' : 'subscription'] += c.amount;
    b.refunds += c.amount_refunded || 0;
  });
  return out.map((b) => ({ ...b, net: b.subscription + b.oneTime - b.refunds }));
}

/**
 * Where the app's plan and Stripe disagree, or a plan needs attention.
 * Returns [{ key, severity: 'high'|'low', userId, email, message, fix? }].
 * fix: 'sync' (set the plan from Stripe) or 'free' (end a hand-granted plan).
 */
export function reconcile({ profiles = [], subscriptions = [], charges = [], now = Date.now() } = {}) {
  const issues = [];
  const subById = new Map(subscriptions.map((s) => [s.id, s]));
  const byCustomer = new Map(profiles.filter((p) => p.stripe_customer_id).map((p) => [p.stripe_customer_id, p]));
  const liveSubs = subscriptions.filter((s) => ACTIVE_STATUSES.includes(s.status));

  profiles.forEach((p) => {
    if (p.is_admin) return;
    const base = { userId: p.id, email: p.email || null };
    if (['monthly', 'yearly', 'plus'].includes(p.plan)) {
      const customerSubs = liveSubs.filter((s) => s.customer && s.customer === p.stripe_customer_id);
      if (!p.stripe_subscription_id && !customerSubs.length) {
        // Granted by hand (a Stripe customer alone just means they opened checkout once).
        // The app doesn't enforce plan_expires_at, so flag expired grants.
        const exp = Date.parse(p.plan_expires_at || '');
        if (Number.isFinite(exp) && exp < now) {
          issues.push({ ...base, key: 'comp_expired', severity: 'high', fix: 'free',
            message: `Free ${p.plan} plan given by hand ended ${new Date(exp).toLocaleDateString()} but they still have it` });
        }
        return;
      }
      const sub = p.stripe_subscription_id ? subById.get(p.stripe_subscription_id) : null;
      if (!customerSubs.length && (!sub || !ACTIVE_STATUSES.includes(sub.status))) {
        issues.push({ ...base, key: 'paid_without_subscription', severity: 'high', fix: 'sync',
          message: `Has ${p.plan} in the app but no live Stripe subscription${sub ? ` (it's ${sub.status})` : ''}` });
      }
    }
    if (p.plan === 'lifetime' && p.stripe_customer_id) {
      const oneTime = charges.filter((c) => c.customer === p.stripe_customer_id && c.kind === 'one_time' && c.status === 'succeeded');
      if (oneTime.length && oneTime.every((c) => c.refunded)) {
        issues.push({ ...base, key: 'lifetime_refunded', severity: 'high', fix: 'sync',
          message: 'Has Lifetime but their Lifetime payment was refunded' });
      }
    }
  });

  liveSubs.forEach((s) => {
    const p = byCustomer.get(s.customer);
    if (!p) {
      issues.push({ key: 'orphan_subscription', severity: 'high', userId: null, email: s.email || null, subscriptionId: s.id,
        message: `Live ${s.tier} subscription in Stripe isn't linked to any GM/OS account` });
      return;
    }
    if (p.plan === 'lifetime') return;
    if (p.plan === 'free' || !PAID_PLANS.includes(p.plan)) {
      issues.push({ key: 'subscription_not_applied', severity: 'high', userId: p.id, email: p.email || s.email || null, fix: 'sync',
        message: `Pays for ${s.tier} in Stripe but is on Free in the app` });
    } else if (p.plan !== s.tier && p.plan !== 'plus') {
      issues.push({ key: 'tier_mismatch', severity: 'low', userId: p.id, email: p.email || null, fix: 'sync',
        message: `App says ${p.plan}, Stripe says ${s.tier}` });
    }
    if (s.status === 'past_due') {
      issues.push({ key: 'past_due', severity: 'low', userId: p.id, email: p.email || s.email || null,
        message: 'Latest payment failed; Stripe is retrying' });
    }
  });

  charges.forEach((c) => {
    if (c.kind !== 'one_time' || c.status !== 'succeeded' || c.refunded) return;
    const p = byCustomer.get(c.customer);
    if (p && p.plan !== 'lifetime' && !p.is_admin) {
      issues.push({ key: 'lifetime_not_applied', severity: 'high', userId: p.id, email: p.email || c.email || null, fix: 'sync',
        message: `Paid for Lifetime on ${new Date(c.created).toLocaleDateString()} but has ${p.plan} in the app` });
    }
  });

  // One row per user and problem.
  const seen = new Set();
  return issues.filter((i) => {
    const k = `${i.key}:${i.userId || i.subscriptionId || i.email}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).sort((a, b) => (a.severity === b.severity ? 0 : a.severity === 'high' ? -1 : 1));
}

/** Stripe Dashboard link for an object, in the right mode. */
export function stripeUrl(mode, kind, id) {
  const base = `https://dashboard.stripe.com/${mode === 'live' ? '' : 'test/'}`;
  const path = { customer: 'customers', subscription: 'subscriptions', charge: 'payments', invoice: 'invoices',
    promo: 'promotion_codes', coupon: 'coupons', webhook: 'webhooks', price: 'prices', event: 'events' }[kind];
  return path && id ? `${base}${path}/${id}` : base;
}

/** Required webhook events an endpoint is missing ('*' covers everything). */
export function missingWebhookEvents(endpoint, required = []) {
  const on = new Set(endpoint?.enabled_events || []);
  if (on.has('*')) return [];
  return required.filter((e) => !on.has(e));
}

/** Free → paid conversion among non-admin users. */
export function conversion(users = []) {
  const people = users.filter((u) => !u.is_admin);
  const paid = people.filter((u) => u.plan && u.plan !== 'free');
  const viaStripe = paid.filter((u) => u.stripe_customer_id);
  return { people: people.length, paid: paid.length, viaStripe: viaStripe.length, rate: people.length ? viaStripe.length / people.length : null };
}

/** Users active within 1 / 7 / 30 days (from last_active_at). */
export function activeUsers(users = [], now = Date.now()) {
  const within = (d) => users.filter((u) => {
    const t = Date.parse(u.last_active_at || '');
    return Number.isFinite(t) && now - t <= d * DAY;
  }).length;
  return { day: within(1), week: within(7), month: within(30) };
}
