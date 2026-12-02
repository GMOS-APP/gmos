import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, Repeat, Infinity as InfinityIcon, Wallet, Clock, AlertTriangle, UserMinus, Undo2, Loader2, RefreshCw, CheckCircle2 } from 'lucide-react';
import { callAdmin, CARD } from '@/lib/adminApi';
import {
  formatMoney, summarizeSubscriptions, recentlyCanceled, revenueTotals, revenueSeries, reconcile, stripeUrl,
} from '@/lib/billingMetrics';
import { SectionTitle, StatCard, ModeBadge, ExtLink, ErrorNote, ConfirmButton, BUTTON, fmtDate } from './AdminKit';
import { cn } from '@/lib/utils';

const RANGES = [{ days: 30, label: '30 days' }, { days: 90, label: '90 days' }, { days: 365, label: '12 months' }];
const SWATCH = { subscription: 'bg-amber-500', oneTime: 'bg-zinc-400 dark:bg-zinc-500' };

/** @param {{ active?: boolean, payload?: Array<any> }} props */
function RevenueTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const b = payload[0].payload;
  return (
    <div className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs shadow-sm">
      <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-0.5">{b.label}: {formatMoney(b.net)} net</p>
      <p className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400"><span className={cn('w-2 h-2 rounded-sm', SWATCH.subscription)} />{formatMoney(b.subscription)} subscriptions</p>
      <p className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400"><span className={cn('w-2 h-2 rounded-sm', SWATCH.oneTime)} />{formatMoney(b.oneTime)} Lifetime</p>
      {b.refunds > 0 && <p className="text-red-600 dark:text-red-400">−{formatMoney(b.refunds)} refunded</p>}
    </div>
  );
}

function RevenueChart({ charges, days }) {
  // Chart values in dollars so the axis reads naturally.
  const series = useMemo(() => revenueSeries(charges, { days }).map((b) => ({
    ...b, subscriptionUsd: b.subscription / 100, oneTimeUsd: b.oneTime / 100,
  })), [charges, days]);
  return (
    <div className={cn(CARD, 'p-4')}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-3">
        <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Payments per {days <= 31 ? 'day' : 'week'}</h3>
        <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="flex items-center gap-1.5"><span className={cn('w-2.5 h-2.5 rounded-sm', SWATCH.subscription)} />Subscriptions</span>
          <span className="flex items-center gap-1.5"><span className={cn('w-2.5 h-2.5 rounded-sm', SWATCH.oneTime)} />Lifetime</span>
        </div>
      </div>
      <div className="h-52 text-zinc-500 [&_.recharts-cartesian-grid_line]:stroke-zinc-200 dark:[&_.recharts-cartesian-grid_line]:stroke-zinc-800 [&_.recharts-text]:fill-zinc-500">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} margin={{ top: 4, right: 4, bottom: 0, left: -12 }} barCategoryGap="20%">
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} fontSize={11} />
            <YAxis tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v) => `$${v}`} />
            <Tooltip content={<RevenueTooltip />} cursor={{ fill: 'currentColor', fillOpacity: 0.08 }} />
            <Bar dataKey="subscriptionUsd" stackId="r" isAnimationActive={false}
              className="[&_path]:fill-amber-500 [&_path]:stroke-white dark:[&_path]:stroke-zinc-950 [&_path]:stroke-2" />
            <Bar dataKey="oneTimeUsd" stackId="r" radius={[4, 4, 0, 0]} isAnimationActive={false}
              className="[&_path]:fill-zinc-400 dark:[&_path]:fill-zinc-500 [&_path]:stroke-white dark:[&_path]:stroke-zinc-950 [&_path]:stroke-2" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function chargeStatus(c) {
  if (c.disputed) return { label: 'Disputed', cls: 'text-red-600 dark:text-red-400' };
  if (c.status === 'failed') return { label: 'Failed', cls: 'text-red-600 dark:text-red-400' };
  if (c.refunded) return { label: 'Refunded', cls: 'text-zinc-500' };
  if (c.amount_refunded > 0) return { label: 'Part refunded', cls: 'text-zinc-500' };
  if (c.status === 'pending') return { label: 'Pending', cls: 'text-amber-600 dark:text-amber-400' };
  return { label: 'Paid', cls: 'text-emerald-600 dark:text-emerald-400' };
}

const TH = 'text-left font-medium px-3 py-2';
const userLink = (id) => `/admin/users?user=${encodeURIComponent(id)}`;

export default function RevenueAdmin() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [fixed, setFixed] = useState(() => new Set());

  const load = () => {
    setLoading(true); setError('');
    callAdmin({ action: 'billing-overview' })
      .then(setData)
      .catch((e) => setError(e.message || 'Could not load billing'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const emailByCustomer = useMemo(() => {
    const m = new Map();
    (data?.profiles || []).forEach((p) => { if (p.stripe_customer_id) m.set(p.stripe_customer_id, { email: p.email, id: p.id }); });
    return m;
  }, [data]);
  const subs = useMemo(() => summarizeSubscriptions(data?.subscriptions || []), [data]);
  const totals = useMemo(() => revenueTotals(data?.charges || [], { days }), [data, days]);
  const churned = useMemo(() => recentlyCanceled(data?.subscriptions || [], { days: 30 }), [data]);
  const issues = useMemo(() => (data ? reconcile({ profiles: data.profiles, subscriptions: data.subscriptions, charges: data.charges }) : []), [data]);
  const mode = data?.mode;

  const fix = async (issue) => {
    if (issue.fix === 'sync') await callAdmin({ action: 'billing-sync', userId: issue.userId });
    else if (issue.fix === 'free') await callAdmin({ action: 'set-plan', userId: issue.userId, plan: 'free' });
    setFixed((s) => new Set(s).add(`${issue.key}:${issue.userId}`));
  };

  const recentCharges = useMemo(() => {
    const since = Date.now() - days * 86400000;
    return (data?.charges || []).filter((c) => Date.parse(c.created) >= since).slice(0, 40);
  }, [data, days]);
  const liveSubs = useMemo(() => (data?.subscriptions || [])
    .filter((s) => ['active', 'trialing', 'past_due'].includes(s.status))
    .sort((a, b) => (b.created || '').localeCompare(a.created || '')), [data]);
  const who = (customer, fallback) => emailByCustomer.get(customer)?.email || fallback || customer || '—';

  return (
    <section className="space-y-6">
      <SectionTitle right={(
        <>
          {RANGES.map((r) => (
            <button key={r.days} onClick={() => setDays(r.days)} aria-pressed={days === r.days}
              className={cn(BUTTON, days === r.days && 'bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 border-transparent hover:bg-zinc-900 dark:hover:bg-zinc-100')}>
              {r.label}
            </button>
          ))}
          <button onClick={load} className={BUTTON} title="Reload from Stripe"><RefreshCw className={cn('w-3.5 h-3.5', loading && 'animate-spin')} /></button>
        </>
      )}>
        Revenue <ModeBadge mode={mode} />
        {mode && <ExtLink href={stripeUrl(mode, 'dashboard')} className="normal-case tracking-normal font-normal">Stripe</ExtLink>}
      </SectionTitle>

      {error && <ErrorNote>{error}</ErrorNote>}
      {data && !data.configured && <ErrorNote>Stripe isn’t configured for the admin API (STRIPE_SECRET_KEY is missing), so there’s no billing data.</ErrorNote>}
      {data?.errors && Object.entries(data.errors).map(([k, v]) => (
        <ErrorNote key={k}>Couldn’t load {k} from Stripe: {String(v)}</ErrorNote>
      ))}
      {mode === 'test' && (
        <div className={cn(CARD, 'p-3 text-xs text-amber-700 dark:text-amber-400 border-amber-500/40')}>
          The server is using a Stripe <b>test</b> key, so these are test payments, not real money.
        </div>
      )}

      {!data && loading ? (
        <div className={cn(CARD, 'flex justify-center py-10')}><Loader2 className="w-5 h-5 animate-spin text-zinc-400" /></div>
      ) : data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard icon={DollarSign} label="MRR" value={formatMoney(subs.mrr, 'usd', { compact: true })} hint={`${formatMoney(subs.arr, 'usd', { compact: true })} a year`} />
            <StatCard icon={Repeat} label="Subscribers" value={subs.active}
              hint={`${subs.byTier.monthly || 0} monthly · ${subs.byTier.yearly || 0} yearly${subs.trialing ? ` · ${subs.trialing} trial` : ''}`} />
            <StatCard icon={InfinityIcon} label={`Lifetime · ${RANGES.find((r) => r.days === days)?.label}`} value={totals.lifetimeSales}
              hint={`${formatMoney(totals.lifetimeRevenue)} kept`} />
            <StatCard icon={Wallet} label={`Net · ${RANGES.find((r) => r.days === days)?.label}`} value={formatMoney(totals.net, 'usd', { compact: true })}
              hint={`${totals.payments} payment${totals.payments === 1 ? '' : 's'} · ${formatMoney(totals.gross)} gross`} />
            <StatCard icon={Clock} label="Cancelling" value={subs.cancelling.length} hint="Ends at period end" tone={subs.cancelling.length ? 'warn' : 'default'} />
            <StatCard icon={AlertTriangle} label="Past due" value={subs.pastDue.length} hint="Card failed, Stripe retrying" tone={subs.pastDue.length ? 'bad' : 'default'} />
            <StatCard icon={UserMinus} label="Churned · 30 days" value={churned.length} hint="Subscriptions that ended" />
            <StatCard icon={Undo2} label={`Refunds · ${RANGES.find((r) => r.days === days)?.label}`} value={formatMoney(totals.refunds)}
              hint={`${totals.failed} failed${totals.disputed ? ` · ${totals.disputed} disputed` : ''}`} tone={totals.disputed ? 'bad' : 'default'} />
          </div>

          <RevenueChart charges={data.charges} days={days} />

          {/* App plan vs Stripe */}
          <div>
            <SectionTitle>Needs attention <span className="normal-case tracking-normal font-normal text-zinc-400">plans in GM/OS compared with Stripe</span></SectionTitle>
            {issues.length === 0 ? (
              <div className={cn(CARD, 'p-3 flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400')}>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Every paid plan matches Stripe.
              </div>
            ) : (
              <ul className={cn(CARD, 'divide-y divide-zinc-200 dark:divide-zinc-800')}>
                {issues.map((i) => {
                  const k = `${i.key}:${i.userId}`;
                  const done = fixed.has(k);
                  return (
                    <li key={`${i.key}:${i.userId || i.subscriptionId || i.email}`} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
                      <AlertTriangle className={cn('w-4 h-4 shrink-0', i.severity === 'high' ? 'text-red-500' : 'text-zinc-400')} />
                      <span className="text-zinc-800 dark:text-zinc-200 truncate max-w-[240px]">{i.email || 'Unknown'}</span>
                      <span className="text-zinc-500 text-xs flex-1 min-w-[200px]">{i.message}</span>
                      {i.userId && <Link to={userLink(i.userId)} className={BUTTON}>Open</Link>}
                      {i.subscriptionId && mode && <ExtLink href={stripeUrl(mode, 'subscription', i.subscriptionId)} className="text-xs">Stripe</ExtLink>}
                      {i.fix && i.userId && (done ? (
                        <span className="text-xs text-emerald-600 dark:text-emerald-400">Fixed</span>
                      ) : (
                        <ConfirmButton onConfirm={() => fix(i).catch((e) => setError(e.message))}
                          title={i.fix === 'sync' ? 'Set their plan to whatever Stripe says' : 'Move them to Free'}>
                          {i.fix === 'sync' ? 'Match Stripe' : 'Set to Free'}
                        </ConfirmButton>
                      ))}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Live subscriptions */}
          <div>
            <SectionTitle>Subscriptions <span className="normal-case tracking-normal font-normal text-zinc-400">({liveSubs.length})</span></SectionTitle>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-100 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider">
                  <tr><th className={TH}>Customer</th><th className={TH}>Plan</th><th className={TH}>Status</th><th className={TH}>Renews / ends</th><th className="px-3 py-2" /></tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
                  {liveSubs.map((s) => {
                    const owner = emailByCustomer.get(s.customer);
                    return (
                      <tr key={s.id} className="bg-white dark:bg-transparent">
                        <td className="px-3 py-2 truncate max-w-[240px]">
                          {owner ? <Link to={userLink(owner.id)} className="hover:underline">{owner.email}</Link> : (s.email || s.customer)}
                        </td>
                        <td className="px-3 py-2 whitespace-nowrap">{s.tier} · {formatMoney(s.amount, s.currency)}{s.discount ? <span className="text-[10px] text-amber-600 dark:text-amber-400 ml-1">promo</span> : null}</td>
                        <td className={cn('px-3 py-2', s.status === 'past_due' ? 'text-red-600 dark:text-red-400' : 'text-zinc-600 dark:text-zinc-400')}>
                          {s.status.replace('_', ' ')}{s.cancel_at_period_end ? ' · cancelling' : ''}
                        </td>
                        <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{fmtDate(s.current_period_end)}</td>
                        <td className="px-3 py-2 text-right"><ExtLink href={stripeUrl(mode, 'subscription', s.id)} className="text-xs">Stripe</ExtLink></td>
                      </tr>
                    );
                  })}
                  {liveSubs.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-zinc-400">No live subscriptions yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payments */}
          <div>
            <SectionTitle>Payments <span className="normal-case tracking-normal font-normal text-zinc-400">latest {recentCharges.length} in {RANGES.find((r) => r.days === days)?.label}</span></SectionTitle>
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-zinc-100 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider">
                  <tr><th className={TH}>Date</th><th className={TH}>Customer</th><th className={TH}>For</th><th className="text-right font-medium px-3 py-2">Amount</th><th className={TH}>Status</th><th className="px-3 py-2" /></tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
                  {recentCharges.map((c) => {
                    const st = chargeStatus(c);
                    const owner = emailByCustomer.get(c.customer);
                    return (
                      <tr key={c.id} className="bg-white dark:bg-transparent">
                        <td className="px-3 py-2 whitespace-nowrap text-zinc-600 dark:text-zinc-400">{fmtDate(c.created)}</td>
                        <td className="px-3 py-2 truncate max-w-[220px]">
                          {owner ? <Link to={userLink(owner.id)} className="hover:underline">{owner.email}</Link> : who(c.customer, c.email)}
                        </td>
                        <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{c.kind === 'one_time' ? 'Lifetime' : 'Subscription'}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatMoney(c.amount, c.currency)}</td>
                        <td className={cn('px-3 py-2 whitespace-nowrap', st.cls)} title={c.failure_message || ''}>{st.label}</td>
                        <td className="px-3 py-2 text-right"><ExtLink href={stripeUrl(mode, 'charge', c.id)} className="text-xs">Stripe</ExtLink></td>
                      </tr>
                    );
                  })}
                  {recentCharges.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-zinc-400">No payments in this period.</td></tr>}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-zinc-400 mt-2">Refunds and cancellations are done from a user’s page (Users → details), so they’re checked against that account and logged.</p>
          </div>
        </>
      )}
    </section>
  );
}
