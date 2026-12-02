import { describe, it, expect } from 'vitest';
import {
  formatMoney, monthlyValue, summarizeSubscriptions, recentlyCanceled, revenueTotals, revenueSeries,
  reconcile, stripeUrl, missingWebhookEvents, conversion, activeUsers,
} from './billingMetrics';

const NOW = Date.parse('2026-12-02T12:00:00Z');
const daysAgo = (d) => new Date(NOW - d * 86400000).toISOString();
const sub = (o = {}) => ({
  id: 'sub_1', status: 'active', customer: 'cus_1', tier: 'monthly', amount: 399, currency: 'usd',
  interval: 'month', interval_count: 1, discount: null, cancel_at_period_end: false, created: daysAgo(40), ...o,
});
const charge = (o = {}) => ({
  id: 'ch_1', amount: 399, amount_refunded: 0, currency: 'usd', status: 'succeeded', refunded: false,
  created: daysAgo(2), customer: 'cus_1', kind: 'subscription', ...o,
});

describe('formatMoney', () => {
  it('formats cents as dollars', () => {
    expect(formatMoney(399)).toBe('$3.99');
    expect(formatMoney(123456)).toBe('$1,234.56');
    expect(formatMoney(123456, 'usd', { compact: true })).toBe('$1,235');
  });
});

describe('monthlyValue', () => {
  it('normalizes yearly to monthly and applies ongoing discounts only', () => {
    expect(monthlyValue(sub())).toBe(399);
    expect(monthlyValue(sub({ amount: 3799, interval: 'year' }))).toBe(317);
    expect(monthlyValue(sub({ discount: { percent_off: 50, duration: 'forever' } }))).toBe(200);
    expect(monthlyValue(sub({ discount: { percent_off: 50, duration: 'once' } }))).toBe(399);
    expect(monthlyValue(sub({ discount: { amount_off: 100, duration: 'repeating' } }))).toBe(299);
  });
});

describe('summarizeSubscriptions', () => {
  it('counts live subscriptions toward MRR and flags past-due and cancelling', () => {
    const s = summarizeSubscriptions([
      sub(),
      sub({ id: 'sub_2', tier: 'yearly', amount: 3799, interval: 'year', cancel_at_period_end: true }),
      sub({ id: 'sub_3', status: 'past_due' }),
      sub({ id: 'sub_4', status: 'canceled' }),
    ]);
    expect(s.active).toBe(3);
    expect(s.mrr).toBe(399 + 317 + 399);
    expect(s.arr).toBe(s.mrr * 12);
    expect(s.byTier).toEqual({ monthly: 2, yearly: 1 });
    expect(s.pastDue.map((x) => x.id)).toEqual(['sub_3']);
    expect(s.cancelling.map((x) => x.id)).toEqual(['sub_2']);
  });
  it('counts free trials as subscribers but not in MRR', () => {
    const s = summarizeSubscriptions([sub(), sub({ id: 'sub_t', status: 'trialing' })]);
    expect(s.active).toBe(2);
    expect(s.trialing).toBe(1);
    expect(s.mrr).toBe(399);
  });
});

describe('recentlyCanceled', () => {
  it('returns subscriptions that ended inside the window', () => {
    const rows = [
      sub({ id: 'a', status: 'canceled', ended_at: daysAgo(3) }),
      sub({ id: 'b', status: 'canceled', ended_at: daysAgo(60) }),
      sub({ id: 'c' }),
    ];
    expect(recentlyCanceled(rows, { days: 30, now: NOW }).map((s) => s.id)).toEqual(['a']);
  });
});

describe('revenueTotals', () => {
  it('sums gross, refunds and lifetime sales in the window', () => {
    const t = revenueTotals([
      charge(),
      charge({ id: 'ch_2', amount: 4999, kind: 'one_time' }),
      charge({ id: 'ch_3', amount: 4999, kind: 'one_time', amount_refunded: 4999, refunded: true }),
      charge({ id: 'ch_4', status: 'failed' }),
      charge({ id: 'ch_5', created: daysAgo(45) }),
    ], { days: 30, now: NOW });
    expect(t.gross).toBe(399 + 4999 + 4999);
    expect(t.refunds).toBe(4999);
    expect(t.net).toBe(399 + 4999);
    expect(t.payments).toBe(3);
    expect(t.failed).toBe(1);
    expect(t.lifetimeSales).toBe(1);
    expect(t.lifetimeRevenue).toBe(4999);
  });
});

describe('revenueSeries', () => {
  it('buckets weekly over 90 days with today in the last bucket', () => {
    const s = revenueSeries([charge({ created: new Date(NOW).toISOString() }), charge({ id: 'x', kind: 'one_time', amount: 4999, created: daysAgo(400) })], { days: 90, now: NOW });
    expect(s).toHaveLength(13);
    expect(s[12].subscription).toBe(399);
    expect(s.reduce((n, b) => n + b.oneTime, 0)).toBe(0);
  });
  it('buckets daily for 30 days and nets refunds', () => {
    const s = revenueSeries([charge({ amount_refunded: 100, created: daysAgo(1) })], { days: 30, now: NOW });
    expect(s).toHaveLength(30);
    expect(s.reduce((n, b) => n + b.net, 0)).toBe(299);
  });
});

describe('reconcile', () => {
  const keys = (issues) => issues.map((i) => i.key).sort();

  it('is quiet when the app and Stripe agree', () => {
    expect(reconcile({
      profiles: [{ id: 'u1', plan: 'monthly', stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1' }],
      subscriptions: [sub()],
      charges: [charge()],
      now: NOW,
    })).toEqual([]);
  });

  it('flags a paid plan whose subscription ended', () => {
    const issues = reconcile({
      profiles: [{ id: 'u1', plan: 'monthly', stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1' }],
      subscriptions: [sub({ status: 'canceled' })],
      now: NOW,
    });
    expect(keys(issues)).toEqual(['paid_without_subscription']);
    expect(issues[0].fix).toBe('sync');
  });

  it('flags a live subscription that never reached the app, and orphans', () => {
    const issues = reconcile({
      profiles: [{ id: 'u1', plan: 'free', stripe_customer_id: 'cus_1' }],
      subscriptions: [sub(), sub({ id: 'sub_9', customer: 'cus_9', email: 'x@example.com' })],
      now: NOW,
    });
    expect(keys(issues)).toEqual(['orphan_subscription', 'subscription_not_applied']);
  });

  it('flags lifetime payments not applied and refunded lifetimes', () => {
    expect(keys(reconcile({
      profiles: [{ id: 'u1', plan: 'free', stripe_customer_id: 'cus_1' }],
      charges: [charge({ kind: 'one_time', amount: 4999 })],
      now: NOW,
    }))).toEqual(['lifetime_not_applied']);
    expect(keys(reconcile({
      profiles: [{ id: 'u1', plan: 'lifetime', stripe_customer_id: 'cus_1' }],
      charges: [charge({ kind: 'one_time', amount: 4999, refunded: true, amount_refunded: 4999 })],
      now: NOW,
    }))).toEqual(['lifetime_refunded']);
  });

  it('flags expired hand-granted plans but leaves current ones and admins alone', () => {
    const issues = reconcile({
      profiles: [
        { id: 'u1', plan: 'yearly', plan_expires_at: daysAgo(5) },
        { id: 'u2', plan: 'yearly', plan_expires_at: daysAgo(-30) },
        { id: 'u3', plan: 'monthly', stripe_customer_id: 'cus_3' },
        { id: 'u4', plan: 'monthly', is_admin: true, plan_expires_at: daysAgo(5) },
      ],
      now: NOW,
    });
    expect(issues.map((i) => `${i.key}:${i.userId}`)).toEqual(['comp_expired:u1']);
    expect(issues[0].fix).toBe('free');
  });

  it('flags tier mismatches and past-due as low severity, after high ones', () => {
    const issues = reconcile({
      profiles: [
        { id: 'u1', plan: 'monthly', stripe_customer_id: 'cus_1', stripe_subscription_id: 'sub_1' },
        { id: 'u2', plan: 'free', stripe_customer_id: 'cus_2' },
      ],
      subscriptions: [sub({ tier: 'yearly', status: 'past_due' }), sub({ id: 'sub_2', customer: 'cus_2' })],
      now: NOW,
    });
    expect(issues.map((i) => i.key)).toEqual(['subscription_not_applied', 'tier_mismatch', 'past_due']);
  });
});

describe('stripeUrl', () => {
  it('links to the right mode', () => {
    expect(stripeUrl('live', 'customer', 'cus_1')).toBe('https://dashboard.stripe.com/customers/cus_1');
    expect(stripeUrl('test', 'charge', 'ch_1')).toBe('https://dashboard.stripe.com/test/payments/ch_1');
    expect(stripeUrl('live', 'nope', 'x')).toBe('https://dashboard.stripe.com/');
  });
});

describe('missingWebhookEvents', () => {
  it('lists required events an endpoint does not send', () => {
    expect(missingWebhookEvents({ enabled_events: ['invoice.paid'] }, ['invoice.paid', 'checkout.session.completed']))
      .toEqual(['checkout.session.completed']);
    expect(missingWebhookEvents({ enabled_events: ['*'] }, ['invoice.paid'])).toEqual([]);
  });
});

describe('conversion and activeUsers', () => {
  const users = [
    { id: 'a', plan: 'monthly', stripe_customer_id: 'cus_a', last_active_at: daysAgo(0.5) },
    { id: 'b', plan: 'lifetime', last_active_at: daysAgo(3) },
    { id: 'c', plan: 'free', last_active_at: daysAgo(20) },
    { id: 'd', plan: 'free', last_active_at: null },
    { id: 'e', plan: 'lifetime', is_admin: true, last_active_at: daysAgo(0.1) },
  ];
  it('counts paying users through Stripe, excluding admins', () => {
    expect(conversion(users)).toEqual({ people: 4, paid: 2, viaStripe: 1, rate: 0.25 });
  });
  it('counts daily, weekly and monthly actives', () => {
    expect(activeUsers(users, NOW)).toEqual({ day: 2, week: 3, month: 4 });
  });
});
