import React, { useEffect, useMemo, useState } from 'react';
import { Users, Crown, BookOpen, Layers, Boxes, UserPlus, Sparkles, AlertTriangle, DollarSign, Wallet, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { callAdmin, CARD } from '@/lib/adminApi';
import { assessUsers, buildSignupTrend, summarizeSignups, normalizeAdminUser } from '@/lib/signupInsights';
import { cn } from '@/lib/utils';
import { formatMoney, summarizeSubscriptions, revenueTotals, reconcile, conversion, activeUsers } from '@/lib/billingMetrics';
import { ModeBadge } from './AdminKit';

function StatCard({ icon: Icon, label, value, hint = null }) {
  return (
    <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4">
      <div className="flex items-center gap-2 text-zinc-500 text-xs uppercase tracking-widest mb-1.5">
        <Icon className="w-3.5 h-3.5 text-amber-500" /> {label}
      </div>
      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">{value}</p>
      {hint && <p className="text-[11px] text-zinc-500 mt-0.5">{hint}</p>}
    </div>
  );
}

// Every page of users (admin-api pages them 200 at a time).
async function loadAllUsers() {
  const all = [];
  for (let page = 1; page <= 50; page += 1) {
    const { users, hasMore } = await callAdmin({ action: 'users', page });
    all.push(...(users || []).map(normalizeAdminUser));
    if (!hasMore) break;
  }
  return all;
}

// Series swatches: CSS classes so they follow the admin's accent and light/dark theme.
const SWATCH = { activated: 'bg-amber-500', notActivated: 'bg-zinc-300 dark:bg-zinc-600' };

/** @param {{ active?: boolean, payload?: Array<any> }} props */
function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const b = payload[0].payload;
  return (
    <div className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs shadow-sm">
      <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-0.5">{b.label}: {b.signups} signup{b.signups === 1 ? '' : 's'}</p>
      <p className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400"><span className={cn('w-2 h-2 rounded-sm', SWATCH.activated)} />{b.activated} made something</p>
      <p className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400"><span className={cn('w-2 h-2 rounded-sm', SWATCH.notActivated)} />{b.notActivated} demo only</p>
    </div>
  );
}

function SignupTrend({ users }) {
  const trend = useMemo(() => buildSignupTrend(users, { days: 30 }), [users]);
  const max = Math.max(1, ...trend.map((b) => b.signups));
  return (
    <div className={cn(CARD, 'p-4')}>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 mb-3">
        <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">Signups per day, last 30 days</h3>
        <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400">
          <span className="flex items-center gap-1.5"><span className={cn('w-2.5 h-2.5 rounded-sm', SWATCH.activated)} />Made something of their own</span>
          <span className="flex items-center gap-1.5"><span className={cn('w-2.5 h-2.5 rounded-sm', SWATCH.notActivated)} />Demo only</span>
        </div>
      </div>
      <div className="h-48 text-zinc-500 [&_.recharts-cartesian-grid_line]:stroke-zinc-200 dark:[&_.recharts-cartesian-grid_line]:stroke-zinc-800 [&_.recharts-text]:fill-zinc-500">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={trend} margin={{ top: 4, right: 4, bottom: 0, left: -24 }} barCategoryGap="20%">
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={24} fontSize={11} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} domain={[0, max]} fontSize={11} />
            <Tooltip content={<TrendTooltip />} cursor={{ fill: 'currentColor', fillOpacity: 0.08 }} />
            <Bar dataKey="activated" stackId="s" isAnimationActive={false}
              className="[&_path]:fill-amber-500 [&_path]:stroke-white dark:[&_path]:stroke-zinc-950 [&_path]:stroke-2" />
            <Bar dataKey="notActivated" stackId="s" radius={[4, 4, 0, 0]} isAnimationActive={false}
              className="[&_path]:fill-zinc-300 dark:[&_path]:fill-zinc-600 [&_path]:stroke-white dark:[&_path]:stroke-zinc-950 [&_path]:stroke-2" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

const pct = (r) => (r == null ? '—' : `${Math.round(r * 100)}%`);

// At-a-glance counts across the app, plus signup health.
export default function OverviewAdmin() {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [billing, setBilling] = useState(null);

  useEffect(() => {
    callAdmin({ action: 'stats' }).then((s) => setStats(s.stats)).catch(() => {});
    callAdmin({ action: 'billing-overview' }).then(setBilling).catch(() => setBilling({ error: true }));
    loadAllUsers().then(setUsers).catch(() => setUsers([]));
  }, []);

  const signupStats = useMemo(() => {
    if (!users) return null;
    const people = users.filter((u) => !u.is_admin);
    const assessed = assessUsers(people);
    return {
      week: summarizeSignups(people, { days: 7 }),
      month: summarizeSignups(people, { days: 30 }),
      review: people.filter((u) => assessed.get(u.id)?.status === 'review').length,
      people,
    };
  }, [users]);

  const business = useMemo(() => {
    if (!billing || billing.error) return null;
    return {
      subs: summarizeSubscriptions(billing.subscriptions || []),
      month: revenueTotals(billing.charges || [], { days: 30 }),
      issues: reconcile({ profiles: billing.profiles, subscriptions: billing.subscriptions, charges: billing.charges }).filter((i) => i.severity === 'high').length,
    };
  }, [billing]);
  const conv = useMemo(() => (users ? conversion(users) : null), [users]);
  const actives = useMemo(() => (users ? activeUsers(users.filter((u) => !u.is_admin)) : null), [users]);

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2">Business <ModeBadge mode={billing?.mode} /></h2>
        {business ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Link to="/admin/revenue" className="block hover:opacity-90">
              <StatCard icon={DollarSign} label="MRR" value={formatMoney(business.subs.mrr, 'usd', { compact: true })}
                hint={`${business.subs.active} subscriber${business.subs.active === 1 ? '' : 's'}`} />
            </Link>
            <Link to="/admin/revenue" className="block hover:opacity-90">
              <StatCard icon={Wallet} label="Net · 30 days" value={formatMoney(business.month.net, 'usd', { compact: true })}
                hint={`${business.month.lifetimeSales} Lifetime · ${formatMoney(business.month.refunds)} refunded`} />
            </Link>
            <StatCard icon={TrendingUp} label="Paying users" value={conv ? pct(conv.rate) : '…'}
              hint={conv ? `${conv.viaStripe} of ${conv.people} pay · ${conv.paid - conv.viaStripe} given free` : ''} />
            <Link to="/admin/revenue" className="block hover:opacity-90">
              <StatCard icon={AlertTriangle} label="Billing issues" value={business.issues}
                hint={business.issues ? 'Plans that don’t match Stripe' : 'Plans match Stripe'} />
            </Link>
          </div>
        ) : (
          <p className="text-sm text-zinc-400 dark:text-zinc-600">{billing?.error ? 'Billing data unavailable.' : 'Loading…'}</p>
        )}
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3">Overview</h2>
        {stats ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <StatCard icon={Users} label="Users" value={stats.users}
              hint={actives ? `${actives.day} today · ${actives.week} this week · ${actives.month} this month` : null} />
            <StatCard icon={Crown} label="Paid plans" value={stats.plus}
              hint={stats.byPlan ? `${stats.byPlan.monthly || 0} mo · ${stats.byPlan.yearly || 0} yr · ${stats.byPlan.lifetime || 0} life${stats.comped ? ` · ${stats.comped} free` : ''}` : null} />
            <StatCard icon={BookOpen} label="Campaigns" value={stats.campaigns} />
            <StatCard icon={Layers} label="Sessions" value={stats.sessions} />
            <StatCard icon={Boxes} label="Entities" value={stats.entities} />
          </div>
        ) : (
          <p className="text-sm text-zinc-400 dark:text-zinc-600">Loading…</p>
        )}
      </div>

      <div>
        <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-3">Signups</h2>
        {signupStats ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <StatCard icon={UserPlus} label="Last 7 days" value={signupStats.week.signups}
                hint={`${signupStats.week.activated} made something`} />
              <StatCard icon={UserPlus} label="Last 30 days" value={signupStats.month.signups}
                hint={`${signupStats.month.activated} made something`} />
              <StatCard icon={Sparkles} label="Activation (30d)" value={pct(signupStats.month.rate)}
                hint="Built beyond the demo" />
              <Link to="/admin/users" className="block hover:opacity-90">
                <StatCard icon={AlertTriangle} label="To review" value={signupStats.review}
                  hint={signupStats.review ? 'Open Users to check them' : 'No warning signs'} />
              </Link>
            </div>
            <SignupTrend users={signupStats.people} />
          </div>
        ) : (
          <p className="text-sm text-zinc-400 dark:text-zinc-600">Loading…</p>
        )}
      </div>
    </section>
  );
}
