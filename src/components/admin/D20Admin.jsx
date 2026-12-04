import React, { useEffect, useState } from 'react';
import { Sparkles, Users, DollarSign, AlertTriangle } from 'lucide-react';
import { callAdmin, CARD, INPUT } from '@/lib/adminApi';
import { Setting } from '@/api/entities';
import { SectionTitle, StatCard, ErrorNote, ConfirmButton } from '@/components/admin/AdminKit';
import { D20Head } from '@/components/mascot/D20';
import { estimateCost, D20_PRICES } from '@/lib/d20';
import { cn } from '@/lib/utils';

const ACCESS = [
  { id: 'off', label: 'Off', hint: 'Hidden everywhere; the function refuses every ask.' },
  { id: 'admins', label: 'Admins only', hint: 'For trying it out on demo campaigns.' },
  { id: 'everyone', label: 'Everyone', hint: 'Free and Plus, within their monthly caps.' },
];
const usd = (n) => (n == null ? '—' : n < 0.01 && n > 0 ? '<$0.01' : `$${n.toFixed(2)}`);

// Ask D20: who can use it, which Claude model, the monthly caps, and what this
// month has cost. Usage rows hold token counts only, never user content.
export default function D20Admin() {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [usage, setUsage] = useState(null);
  const [error, setError] = useState('');

  const load = () => {
    Setting.filter({ id: 'global' }).then((rows) => {
      const r = rows?.[0] || {};
      const s = {
        d20_access: r.d20_access || 'admins',
        d20_model: r.d20_model || 'claude-haiku-5-5',
        d20_free_monthly: r.d20_free_monthly ?? 15,
        d20_plus_monthly: r.d20_plus_monthly ?? 300,
      };
      setSaved(s);
      setForm(s);
    }).catch((e) => setError(e.message));
    callAdmin({ action: 'd20-usage' }).then(setUsage).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const dirty = form && saved && JSON.stringify(form) !== JSON.stringify(saved);
  const save = async () => {
    setError('');
    try {
      await callAdmin({ action: 'd20-settings-save', settings: { ...form, d20_free_monthly: Number(form.d20_free_monthly), d20_plus_monthly: Number(form.d20_plus_monthly) } });
      load();
    } catch (e) { setError(e.message || 'Could not save'); }
  };

  const models = Object.entries(usage?.by_model || {});
  const totalCost = models.reduce((sum, [m, u]) => sum + (estimateCost(u, m) || 0), 0);
  const failed = (usage?.by_status?.error || 0) + (usage?.by_status?.refused || 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <D20Head face={saved?.d20_access === 'off' ? 'sleep' : 'happy'} size={44} />
        <div>
          <h1 className="text-lg font-bold text-zinc-900 dark:text-zinc-100">Ask D20</h1>
          <p className="text-xs text-zinc-500">The co-GM assistant. The Anthropic key is a Supabase secret (ANTHROPIC_API_KEY) set in the dashboard, never here.</p>
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={Sparkles} label="Asks this month" value={usage?.asks ?? '—'} />
        <StatCard icon={Users} label="People asking" value={usage?.users ?? '—'} />
        <StatCard icon={DollarSign} label="Est. cost" value={usage ? usd(totalCost) : '—'} hint={usage?.asks ? `${usd(totalCost / usage.asks)} per ask` : null} />
        <StatCard icon={AlertTriangle} label="Errors / refusals" value={usage ? failed : '—'} tone={failed ? 'warn' : 'default'} />
      </div>

      {form && (
        <div className={cn(CARD, 'p-4 space-y-4')}>
          <SectionTitle>Settings</SectionTitle>
          <div>
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5">Who can use D20</p>
            <div className="grid sm:grid-cols-3 gap-2">
              {ACCESS.map((a) => (
                <button key={a.id} type="button" onClick={() => setForm({ ...form, d20_access: a.id })}
                  aria-pressed={form.d20_access === a.id}
                  className={cn('text-left rounded-md border p-2.5', form.d20_access === a.id ? 'border-amber-500 bg-amber-500/10' : 'border-zinc-300 dark:border-zinc-700')}>
                  <p className="text-sm font-semibold">{a.label}</p>
                  <p className="text-[11px] text-zinc-500">{a.hint}</p>
                </button>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <label className="text-xs text-zinc-600 dark:text-zinc-400">Model
              <select value={form.d20_model} onChange={(e) => setForm({ ...form, d20_model: e.target.value })} className={cn(INPUT, 'mt-1 w-full h-9 px-2 text-sm')}>
                {Object.keys(D20_PRICES).map((m) => <option key={m} value={m}>{m}</option>)}
                {!D20_PRICES[form.d20_model] && <option value={form.d20_model}>{form.d20_model}</option>}
              </select>
            </label>
            <label className="text-xs text-zinc-600 dark:text-zinc-400">Free asks / month
              <input type="number" min={0} max={10000} value={form.d20_free_monthly} onChange={(e) => setForm({ ...form, d20_free_monthly: e.target.value })} className={cn(INPUT, 'mt-1 w-full h-9 px-2 text-sm')} />
              <span className="mt-1 block text-[11px] text-zinc-500">0 makes D20 a GM/OS+ perk: Free users see an upgrade prompt. Admins always get the Plus allowance.</span>
            </label>
            <label className="text-xs text-zinc-600 dark:text-zinc-400">Plus asks / month
              <input type="number" min={0} max={10000} value={form.d20_plus_monthly} onChange={(e) => setForm({ ...form, d20_plus_monthly: e.target.value })} className={cn(INPUT, 'mt-1 w-full h-9 px-2 text-sm')} />
            </label>
          </div>
          <div className="flex items-center gap-2">
            <ConfirmButton onConfirm={save} disabled={!dirty} confirmLabel="Save changes?">Save</ConfirmButton>
            {dirty && <button type="button" onClick={() => setForm(saved)} className="text-xs text-zinc-500 hover:underline">Discard</button>}
          </div>
        </div>
      )}

      {usage && (
        <div className={cn(CARD, 'p-4')}>
          <SectionTitle>This month by model</SectionTitle>
          {models.length === 0 ? <p className="text-sm text-zinc-500">No asks yet this month.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-[11px] uppercase tracking-widest text-zinc-500">
                <th className="py-1">Model</th><th>Asks</th><th>Input</th><th>Output</th><th>Cache read</th><th>Est. cost</th>
              </tr></thead>
              <tbody>
                {models.map(([m, u]) => (
                  <tr key={m} className="border-t border-zinc-200 dark:border-zinc-800 tabular-nums">
                    <td className="py-1.5 font-mono text-xs">{m}</td><td>{u.asks}</td><td>{u.input.toLocaleString()}</td>
                    <td>{u.output.toLocaleString()}</td><td>{u.cache_read.toLocaleString()}</td><td>{usd(estimateCost(u, m))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {usage.top_users?.length > 0 && (
            <>
              <SectionTitle className="mt-5">Most asks</SectionTitle>
              <ul className="text-sm space-y-1">
                {usage.top_users.map((u) => (
                  <li key={u.id} className="flex justify-between gap-2"><span className="truncate">{u.email || u.id}</span><span className="tabular-nums">{u.asks}</span></li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
