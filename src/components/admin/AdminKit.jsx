import React from 'react';
import { ExternalLink, AlertTriangle } from 'lucide-react';
import { CARD } from '@/lib/adminApi';
import { cn } from '@/lib/utils';

// Small shared pieces for the admin console pages.

export function SectionTitle({ children, right = null, className = '' }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-2 mb-3', className)}>
      <h2 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 flex flex-wrap items-center gap-2">{children}</h2>
      {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
    </div>
  );
}

/** @param {{ icon?: any, label: string, value: any, hint?: any, tone?: 'default'|'warn'|'bad' }} props */
export function StatCard({ icon: Icon = null, label, value, hint = null, tone = 'default' }) {
  return (
    <div className={cn(CARD, 'p-4', tone === 'bad' && 'border-red-500/40', tone === 'warn' && 'border-amber-500/40')}>
      <div className="flex items-center gap-2 text-zinc-500 text-xs uppercase tracking-widest mb-1.5">
        {Icon && <Icon className="w-3.5 h-3.5 text-amber-500" />} {label}
      </div>
      <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tabular-nums">{value}</p>
      {hint && <p className="text-[11px] text-zinc-500 mt-0.5">{hint}</p>}
    </div>
  );
}

/** LIVE / TEST pill for the Stripe mode. */
export function ModeBadge({ mode }) {
  if (!mode) return null;
  const live = mode === 'live';
  return (
    <span className={cn('text-[10px] font-bold uppercase tracking-wider rounded px-1.5 py-0.5 border',
      live ? 'text-emerald-700 dark:text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
        : 'text-amber-700 dark:text-amber-400 border-amber-500/40 bg-amber-500/10')}>
      Stripe {live ? 'live' : 'test mode'}
    </span>
  );
}

export function ExtLink({ href, children, className = '' }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer"
      className={cn('inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:underline', className)}>
      {children}<ExternalLink className="w-3 h-3" />
    </a>
  );
}

export function ErrorNote({ children }) {
  if (!children) return null;
  return (
    <div className={cn(CARD, 'flex items-start gap-2 p-3 text-xs text-red-700 dark:text-red-400 border-red-500/30')}>
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

/**
 * Two-step button: the first click arms it ("Confirm?"), the second runs onConfirm.
 * Avoids browser confirm() pop-ups for small, reversible fixes.
 * @param {{ onConfirm: () => Promise<any>|void, children: any, confirmLabel?: string, className?: string, disabled?: boolean, title?: string }} props
 */
export function ConfirmButton({ onConfirm, children, confirmLabel = 'Confirm?', className = '', disabled = false, title = '' }) {
  const [armed, setArmed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!armed) return undefined;
    const t = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(t);
  }, [armed]);
  const click = async () => {
    if (!armed) { setArmed(true); return; }
    setBusy(true);
    try { await onConfirm(); } finally { setBusy(false); setArmed(false); }
  };
  return (
    <button type="button" onClick={click} disabled={disabled || busy} title={title}
      className={cn(className || BUTTON, armed && 'border-amber-500 text-amber-700 dark:text-amber-400')}>
      {busy ? '…' : armed ? confirmLabel : children}
    </button>
  );
}

export const BUTTON ='inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40';
export const DANGER_BUTTON = 'inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-md border border-red-500/40 text-red-700 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-40';

export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '—');
export const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—');
