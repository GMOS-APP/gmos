import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, RefreshCw } from 'lucide-react';
import { callAdmin, INPUT, CARD } from '@/lib/adminApi';
import { formatMoney } from '@/lib/billingMetrics';
import { SectionTitle, ErrorNote, BUTTON, fmtDateTime } from './AdminKit';
import { cn } from '@/lib/utils';

const FILTERS = [
  { prefix: '', label: 'Everything' },
  { prefix: 'billing.', label: 'Billing' },
  { prefix: 'plan.', label: 'Plans' },
  { prefix: 'promo.', label: 'Promo codes' },
  { prefix: 'user.', label: 'Accounts' },
  { prefix: 'admin.', label: 'Admin access' },
  { prefix: 'note.', label: 'Notes' },
];

// Plain-English line for each action; falls back to the raw action name.
function summary(e) {
  const d = e.details || {};
  switch (e.action) {
    case 'billing.refund': return `Refunded ${formatMoney(d.amount, d.currency)}${d.downgraded ? ' and moved to Free' : ''}`;
    case 'billing.cancel.now': return 'Cancelled subscription immediately';
    case 'billing.cancel.period_end': return 'Set subscription to end at period end';
    case 'billing.cancel.resume': return 'Resumed subscription';
    case 'billing.sync': return `Matched plan to Stripe: ${d.from} → ${d.to}`;
    case 'plan.set': return `Plan ${d.from} → ${d.to}${d.expires ? ` until ${new Date(d.expires).toLocaleDateString()}` : ''}`;
    case 'promo.create': return `Created code ${d.code} (${d.percent_off != null ? `${d.percent_off}%` : formatMoney(d.amount_off)} off, ${d.mode})`;
    case 'promo.activate': return `Turned on code ${d.code}`;
    case 'promo.deactivate': return `Turned off code ${d.code}`;
    case 'user.delete': return `Deleted account${d.stripe_cancelled?.length ? ' and cancelled its subscription' : ''}`;
    case 'user.suspend': return 'Suspended sign-in';
    case 'user.unsuspend': return 'Lifted suspension';
    case 'user.resend_confirmation': return 'Resent confirmation email';
    case 'admin.grant': return 'Granted admin';
    case 'admin.revoke': return 'Revoked admin';
    case 'note.add': return 'Added a private note';
    case 'note.delete': return 'Deleted a private note';
    default: return e.action;
  }
}

export default function AuditAdmin() {
  const [rows, setRows] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [prefix, setPrefix] = useState('');
  const [error, setError] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);

  const load = (before = null) => callAdmin({ action: 'audit-list', prefix, before, limit: 100 })
    .then(({ entries, hasMore: more }) => {
      setRows((r) => (before ? [...(r || []), ...entries] : entries));
      setHasMore(more);
    })
    .catch((e) => { setError(e.message); setRows((r) => r || []); });

  useEffect(() => { setRows(null); setError(''); load(); }, [prefix]); // eslint-disable-line react-hooks/exhaustive-deps

  const more = async () => {
    setLoadingMore(true);
    try { await load(rows[rows.length - 1].id); } finally { setLoadingMore(false); }
  };

  return (
    <section>
      <SectionTitle right={(
        <>
          <select value={prefix} onChange={(e) => setPrefix(e.target.value)} className={cn('text-xs px-2 py-1.5', INPUT)} aria-label="Filter">
            {FILTERS.map((f) => <option key={f.prefix} value={f.prefix}>{f.label}</option>)}
          </select>
          <button onClick={() => { setRows(null); load(); }} className={BUTTON} title="Reload"><RefreshCw className="w-3.5 h-3.5" /></button>
        </>
      )}>Audit log</SectionTitle>
      <p className="text-xs text-zinc-500 -mt-2 mb-3">Every change made from this console: who did it, to whom, and when. Entries can’t be edited or deleted from here.</p>
      {error && <div className="mb-3"><ErrorNote>{error}</ErrorNote></div>}

      {rows === null ? (
        <div className={cn(CARD, 'flex justify-center py-8')}><Loader2 className="w-5 h-5 animate-spin text-zinc-400" /></div>
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-zinc-100 dark:bg-zinc-900/60 text-zinc-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left font-medium px-3 py-2">When</th>
                <th className="text-left font-medium px-3 py-2">What</th>
                <th className="text-left font-medium px-3 py-2">Account</th>
                <th className="text-left font-medium px-3 py-2">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/70">
              {rows.map((e) => (
                <tr key={e.id} className="bg-white dark:bg-transparent align-top">
                  <td className="px-3 py-2 whitespace-nowrap text-zinc-500">{fmtDateTime(e.created_at)}</td>
                  <td className="px-3 py-2">
                    <div className="text-zinc-800 dark:text-zinc-200">{summary(e)}</div>
                    <div className="text-[10px] font-mono text-zinc-400">{e.action}</div>
                  </td>
                  <td className="px-3 py-2 truncate max-w-[220px]">
                    {e.target_user_id ? (
                      <Link to={`/admin/users?user=${encodeURIComponent(e.target_user_id)}`} className="hover:underline">{e.target_email || e.target_user_id}</Link>
                    ) : <span className="text-zinc-400">—</span>}
                  </td>
                  <td className="px-3 py-2 text-zinc-500 truncate max-w-[200px]">{e.actor_email}</td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={4} className="px-3 py-6 text-center text-zinc-400">Nothing logged yet.</td></tr>}
            </tbody>
          </table>
          {hasMore && (
            <div className="border-t border-zinc-200 dark:border-zinc-800 p-2 text-center">
              <button onClick={more} disabled={loadingMore} className="text-xs text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 inline-flex items-center gap-1.5">
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Load more
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
