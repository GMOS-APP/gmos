import React, { useEffect, useState } from 'react';
import { Loader2, Plus, Copy, Check, RefreshCw } from 'lucide-react';
import { callAdmin, INPUT, CARD } from '@/lib/adminApi';
import { formatMoney, stripeUrl } from '@/lib/billingMetrics';
import { SectionTitle, ModeBadge, ExtLink, ErrorNote, ConfirmButton, BUTTON, fmtDate } from './AdminKit';
import { cn } from '@/lib/utils';

const TIERS = [{ id: 'monthly', label: 'Monthly' }, { id: 'yearly', label: 'Yearly' }, { id: 'lifetime', label: 'Lifetime' }];
const EMPTY = { code: '', kind: 'percent', value: '', duration: 'once', durationInMonths: '3', maxRedemptions: '', expiresAt: '', firstTimeOnly: false, appliesTo: [] };

function describe(c) {
  const off = c.percent_off != null ? `${c.percent_off}% off` : `${formatMoney(c.amount_off, c.currency)} off`;
  const how = c.duration === 'forever' ? 'every payment' : c.duration === 'repeating' ? `for ${c.duration_in_months} months` : 'the first payment';
  return `${off} ${how}`;
}

export default function PromosAdmin() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState('');
  const [showInactive, setShowInactive] = useState(false);

  const load = () => {
    setError('');
    return callAdmin({ action: 'promo-list' }).then(setData).catch((e) => { setError(e.message); setData({ promos: [] }); });
  };
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const toggleTier = (id) => setForm((f) => ({ ...f, appliesTo: f.appliesTo.includes(id) ? f.appliesTo.filter((t) => t !== id) : [...f.appliesTo, id] }));

  const create = async (e) => {
    e.preventDefault();
    setSaving(true); setError('');
    try {
      await callAdmin({
        action: 'promo-create',
        promo: {
          code: form.code,
          percentOff: form.kind === 'percent' ? form.value : null,
          amountOff: form.kind === 'amount' ? form.value : null,
          duration: form.duration,
          durationInMonths: form.durationInMonths,
          maxRedemptions: form.maxRedemptions || null,
          expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null,
          firstTimeOnly: form.firstTimeOnly,
          appliesTo: form.appliesTo,
        },
      });
      setForm(EMPTY);
      await load();
    } catch (err) {
      setError(err.message || 'Could not create the code');
    } finally { setSaving(false); }
  };

  const setActive = async (p, active) => {
    try {
      await callAdmin({ action: 'promo-set-active', id: p.id, active });
      setData((d) => ({ ...d, promos: d.promos.map((x) => (x.id === p.id ? { ...x, active } : x)) }));
    } catch (e) { setError(e.message); }
  };

  const copy = (code) => {
    navigator.clipboard?.writeText(code).then(() => { setCopied(code); setTimeout(() => setCopied(''), 1500); }).catch(() => {});
  };

  const mode = data?.mode;
  const promos = (data?.promos || []).filter((p) => showInactive || p.active);
  const inactiveCount = (data?.promos || []).filter((p) => !p.active).length;

  return (
    <section className="space-y-6">
      <SectionTitle right={<button onClick={load} className={BUTTON} title="Reload"><RefreshCw className="w-3.5 h-3.5" /></button>}>
        Promo codes <ModeBadge mode={mode} />
      </SectionTitle>
      <p className="text-xs text-zinc-500 -mt-2">Customers type these on the Stripe checkout page. Codes live in Stripe, so they also show in the Stripe Dashboard.</p>
      {error && <ErrorNote>{error}</ErrorNote>}

      <form onSubmit={create} className={cn(CARD, 'p-4 space-y-3 text-sm')}>
        <p className="font-medium text-zinc-900 dark:text-zinc-100">New code</p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1">
            <span className="text-xs text-zinc-500">Code</span>
            <input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '') }))}
              placeholder="LAUNCH20" maxLength={40} required className={cn('w-full px-2.5 py-1.5 font-mono', INPUT)} />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-zinc-500">Discount</span>
            <div className="flex gap-1.5">
              <input type="number" min="0.01" step="0.01" value={form.value} onChange={set('value')} required
                className={cn('w-full px-2.5 py-1.5', INPUT)} placeholder={form.kind === 'percent' ? '20' : '5.00'} />
              <select value={form.kind} onChange={set('kind')} className={cn('px-1.5 py-1.5', INPUT)} aria-label="Discount type">
                <option value="percent">% off</option>
                <option value="amount">$ off</option>
              </select>
            </div>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-zinc-500">Applies to subscription payments</span>
            <div className="flex gap-1.5">
              <select value={form.duration} onChange={set('duration')} className={cn('w-full px-1.5 py-1.5', INPUT)}>
                <option value="once">First payment only</option>
                <option value="repeating">For some months</option>
                <option value="forever">Every payment</option>
              </select>
              {form.duration === 'repeating' && (
                <input type="number" min="1" max="36" value={form.durationInMonths} onChange={set('durationInMonths')}
                  className={cn('w-16 px-2 py-1.5', INPUT)} aria-label="Months" />
              )}
            </div>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-zinc-500">Expires (optional)</span>
            <input type="date" value={form.expiresAt} onChange={set('expiresAt')} className={cn('w-full px-2.5 py-1.5', INPUT)} />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-zinc-500">Max uses (optional)</span>
            <input type="number" min="1" step="1" value={form.maxRedemptions} onChange={set('maxRedemptions')} placeholder="Unlimited"
              className={cn('w-full px-2.5 py-1.5', INPUT)} />
          </label>
          <div className="space-y-1 lg:col-span-2">
            <span className="text-xs text-zinc-500">Plans (none ticked = all plans)</span>
            <div className="flex flex-wrap gap-1.5">
              {TIERS.map((t) => (
                <button type="button" key={t.id} onClick={() => toggleTier(t.id)} aria-pressed={form.appliesTo.includes(t.id)}
                  className={cn(BUTTON, form.appliesTo.includes(t.id) && 'bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 border-transparent hover:bg-zinc-900 dark:hover:bg-zinc-100')}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400 self-end pb-1.5">
            <input type="checkbox" checked={form.firstTimeOnly} onChange={set('firstTimeOnly')} /> New customers only
          </label>
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" disabled={saving || !form.code || !form.value}
            className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-sm font-semibold px-3 py-1.5">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Create code
          </button>
          {mode === 'live' && <span className="text-xs text-zinc-500">Created in live mode: it works for real customers straight away.</span>}
        </div>
      </form>

      <div>
        <SectionTitle right={inactiveCount > 0 && (
          <label className="flex items-center gap-1.5 text-xs text-zinc-500">
            <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} /> Show {inactiveCount} turned off
          </label>
        )}>Codes</SectionTitle>
        {!data ? (
          <div className={cn(CARD, 'flex justify-center py-8')}><Loader2 className="w-5 h-5 animate-spin text-zinc-400" /></div>
        ) : (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-zinc-100 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left font-medium px-3 py-2">Code</th>
                  <th className="text-left font-medium px-3 py-2">Discount</th>
                  <th className="text-left font-medium px-3 py-2">Plans</th>
                  <th className="text-right font-medium px-3 py-2">Used</th>
                  <th className="text-left font-medium px-3 py-2">Expires</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
                {promos.map((p) => (
                  <tr key={p.id} className={cn('bg-white dark:bg-transparent', !p.active && 'opacity-50')}>
                    <td className="px-3 py-2">
                      <button onClick={() => copy(p.code)} className="inline-flex items-center gap-1.5 font-mono font-semibold text-zinc-900 dark:text-zinc-100" title="Copy">
                        {p.code} {copied === p.code ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3 text-zinc-400" />}
                      </button>
                      {p.first_time_only && <div className="text-[10px] text-zinc-400">new customers only</div>}
                    </td>
                    <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{describe(p.coupon)}</td>
                    <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">{p.coupon.applies_to.length ? p.coupon.applies_to.join(', ') : 'All'}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{p.times_redeemed}{p.max_redemptions ? ` / ${p.max_redemptions}` : ''}</td>
                    <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">{p.expires_at ? fmtDate(p.expires_at) : 'Never'}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap space-x-2">
                      <ConfirmButton onConfirm={() => setActive(p, !p.active)}>{p.active ? 'Turn off' : 'Turn on'}</ConfirmButton>
                      <ExtLink href={stripeUrl(mode, 'promo', p.id)} className="text-xs">Stripe</ExtLink>
                    </td>
                  </tr>
                ))}
                {promos.length === 0 && <tr><td colSpan={6} className="px-3 py-6 text-center text-zinc-400">No promo codes yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
