import React, { useEffect, useState } from 'react';
import { Loader2, CreditCard, Ban, Mail, StickyNote, History, Trash2 } from 'lucide-react';
import { callAdmin, INPUT, CARD } from '@/lib/adminApi';
import { formatMoney, stripeUrl } from '@/lib/billingMetrics';
import { PLAN_LABELS } from '@/lib/plans';
import * as DialogParts from '@/components/ui/dialog';
import { ExtLink, ErrorNote, ConfirmButton, BUTTON, DANGER_BUTTON, fmtDate, fmtDateTime, ModeBadge } from './AdminKit';
import { cn } from '@/lib/utils';

// The shadcn dialog parts are untyped JS; alias them so the typecheck stays clean.
/** @type {any} */ const UI = DialogParts;
const { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } = UI;

const LIVE = ['active', 'trialing', 'past_due'];
const Label = ({ icon: Icon, children }) => (
  <p className="text-[11px] uppercase tracking-widest text-zinc-400 dark:text-zinc-600 mb-2 flex items-center gap-1.5">
    {Icon && <Icon className="w-3.5 h-3.5" />}{children}
  </p>
);

function chargeLabel(c) {
  if (c.status === 'failed') return 'Failed';
  if (c.refunded) return 'Refunded';
  if (c.amount_refunded > 0) return `Part refunded (${formatMoney(c.amount_refunded, c.currency)})`;
  if (c.disputed) return 'Disputed';
  return c.status === 'succeeded' ? 'Paid' : c.status;
}

/**
 * A typed-confirmation dialog for money actions (refund, cancel now).
 * @param {{ open: boolean, title: string, description: any, word: string, busy: boolean, onCancel: () => void, onConfirm: () => void, children?: any }} props
 */
function MoneyDialog({ open, title, description, word, busy, onCancel, onConfirm, children = null }) {
  const [typed, setTyped] = useState('');
  useEffect(() => { if (open) setTyped(''); }, [open]);
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onCancel(); }}>
      <DialogContent className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
        <DialogHeader>
          <DialogTitle className="text-zinc-900 dark:text-zinc-100">{title}</DialogTitle>
          <DialogDescription className="text-zinc-600 dark:text-zinc-400">{description}</DialogDescription>
        </DialogHeader>
        {children}
        <label className="text-xs text-zinc-500">Type <span className="font-mono font-bold">{word}</span> to confirm</label>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} autoFocus
          className={cn('px-3 py-2 text-sm', INPUT)} />
        <DialogFooter>
          <button onClick={onCancel} className="text-sm text-zinc-600 dark:text-zinc-400 px-3">Cancel</button>
          <button onClick={onConfirm} disabled={typed.trim().toUpperCase() !== word || busy}
            className="inline-flex items-center gap-1.5 rounded-md bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-sm font-semibold px-3 py-2">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />} {title}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Billing, account actions, private notes and the admin history for one user.
 * @param {{ user: any, notes: Array<any>|null, history: Array<any>|null, isSelf: boolean, onPatch: (fields: any) => void }} props
 */
export default function UserAdminPanel({ user, notes: initialNotes, history, isSelf, onPatch }) {
  const [billing, setBilling] = useState(null);
  const [billingErr, setBillingErr] = useState('');
  const [error, setError] = useState('');
  const [notes, setNotes] = useState(initialNotes);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [refund, setRefund] = useState(null); // charge
  const [downgrade, setDowngrade] = useState(true);
  const [cancelNow, setCancelNow] = useState(null); // subscription
  const [notice, setNotice] = useState('');

  useEffect(() => { setNotes(initialNotes); }, [initialNotes]);

  const loadBilling = () => {
    setBillingErr('');
    return callAdmin({ action: 'billing-customer', userId: user.id })
      .then((b) => { setBilling(b); if (b.error) setBillingErr(b.error); })
      .catch((e) => setBillingErr(e.message || 'Could not load billing'));
  };
  useEffect(() => { setBilling(null); loadBilling(); }, [user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn, okMessage = '') => {
    setError(''); setNotice('');
    try {
      await fn();
      if (okMessage) setNotice(okMessage);
    } catch (e) {
      setError(e.message || 'Something went wrong');
    }
  };

  const mode = billing?.mode;
  const stripePlan = billing?.stripe_plan;
  const mismatch = stripePlan && (stripePlan.plan !== user.plan);
  const suspended = !!user.banned_until && Date.parse(user.banned_until) > Date.now();

  const sync = () => run(async () => {
    const r = await callAdmin({ action: 'billing-sync', userId: user.id });
    onPatch({ plan: r.after.plan, plan_expires_at: r.after.plan_expires_at });
    await loadBilling();
  }, 'Plan now matches Stripe.');

  const doRefund = () => run(async () => {
    setBusy(true);
    try {
      await callAdmin({ action: 'billing-refund', userId: user.id, chargeId: refund.id, downgrade, confirm: true });
      if (downgrade) onPatch({ plan: 'free', plan_expires_at: null });
      setRefund(null);
      await loadBilling();
    } finally { setBusy(false); }
  }, 'Refund sent. Stripe returns it to their card in 5–10 days.');

  const cancel = (sub, when) => run(async () => {
    setBusy(true);
    try {
      await callAdmin({ action: 'billing-cancel', userId: user.id, subscriptionId: sub.id, when, confirm: true });
      if (when === 'now') onPatch({ plan: 'free', plan_expires_at: null });
      setCancelNow(null);
      await loadBilling();
    } finally { setBusy(false); }
  }, when === 'resume' ? 'Subscription will renew as normal.' : when === 'now' ? 'Subscription cancelled.' : 'Subscription will end at the end of the period.');

  const suspend = () => run(async () => {
    const r = await callAdmin({ action: 'user-suspend', userId: user.id, suspended: !suspended });
    onPatch({ banned_until: r.banned_until || null });
  }, suspended ? 'They can sign in again.' : 'Suspended: they can’t sign in.');

  const resend = () => run(() => callAdmin({ action: 'user-resend-confirmation', userId: user.id }), 'Confirmation email sent.');

  const addNote = () => run(async () => {
    const text = draft.trim();
    if (!text) return;
    const { note } = await callAdmin({ action: 'user-note-add', userId: user.id, body: text });
    setNotes((n) => [note, ...(n || [])]);
    setDraft('');
  });
  const deleteNote = (id) => run(async () => {
    await callAdmin({ action: 'user-note-delete', id });
    setNotes((n) => (n || []).filter((x) => x.id !== id));
  });

  const subs = billing?.subscriptions || [];
  const charges = billing?.charges || [];
  const invoices = billing?.invoices || [];

  return (
    <div className="space-y-5">
      {error && <ErrorNote>{error}</ErrorNote>}
      {notice && <div className={cn(CARD, 'p-2.5 text-xs text-emerald-700 dark:text-emerald-400 border-emerald-500/30')}>{notice}</div>}

      {/* Billing */}
      <div>
        <Label icon={CreditCard}>Billing {mode && <ModeBadge mode={mode} />}</Label>
        {!billing && !billingErr ? (
          <div className="flex justify-center py-3"><Loader2 className="w-4 h-4 animate-spin text-zinc-400" /></div>
        ) : billingErr && !billing?.customer ? (
          <ErrorNote>{billingErr}</ErrorNote>
        ) : !billing?.configured ? (
          <p className="text-xs text-zinc-500">Stripe isn’t configured for the admin API.</p>
        ) : !billing.customer ? (
          <p className="text-xs text-zinc-500">
            Never started a checkout. Their {PLAN_LABELS[user.plan] || user.plan} plan {user.plan === 'free' ? 'is the default' : 'was given by hand'}.
          </p>
        ) : billing.customer.deleted ? (
          <p className="text-xs text-zinc-500">Their Stripe customer was deleted in Stripe.</p>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-zinc-600 dark:text-zinc-400">
              <span>Customer since {fmtDate(billing.customer.created)}</span>
              {billing.customer.card && (
                <span className="capitalize">{billing.customer.card.brand} •••• {billing.customer.card.last4} · exp {billing.customer.card.exp_month}/{String(billing.customer.card.exp_year).slice(-2)}</span>
              )}
              <ExtLink href={stripeUrl(mode, 'customer', billing.customer.id)}>Open in Stripe</ExtLink>
            </div>

            {mismatch && (
              <div className={cn(CARD, 'p-2.5 flex flex-wrap items-center gap-2 border-amber-500/40')}>
                <span className="text-zinc-700 dark:text-zinc-300 flex-1">
                  GM/OS says <b>{PLAN_LABELS[user.plan] || user.plan}</b>; Stripe says <b>{PLAN_LABELS[stripePlan.plan] || stripePlan.plan}</b>
                  {stripePlan.plan_expires_at ? ` until ${fmtDate(stripePlan.plan_expires_at)}` : ''}.
                </span>
                <ConfirmButton onConfirm={sync}>Match Stripe</ConfirmButton>
              </div>
            )}

            {/* Subscriptions */}
            {subs.length > 0 && (
              <ul className="space-y-1.5">
                {subs.map((s) => {
                  const live = LIVE.includes(s.status);
                  return (
                    <li key={s.id} className={cn(CARD, 'p-2.5 flex flex-wrap items-center gap-2')}>
                      <span className="font-medium text-zinc-800 dark:text-zinc-200">{s.tier} · {formatMoney(s.amount, s.currency)}/{s.interval === 'year' ? 'yr' : 'mo'}</span>
                      <span className={cn(s.status === 'past_due' ? 'text-red-600 dark:text-red-400' : 'text-zinc-500')}>
                        {s.status.replace('_', ' ')}
                        {live && (s.cancel_at_period_end ? ` · ends ${fmtDate(s.current_period_end)}` : ` · renews ${fmtDate(s.current_period_end)}`)}
                        {!live && s.ended_at ? ` · ended ${fmtDate(s.ended_at)}` : ''}
                      </span>
                      <span className="ml-auto flex flex-wrap gap-1.5">
                        {live && (s.cancel_at_period_end ? (
                          <ConfirmButton onConfirm={() => cancel(s, 'resume')}>Resume</ConfirmButton>
                        ) : (
                          <ConfirmButton onConfirm={() => cancel(s, 'period_end')} title="They keep access until the period ends, then it stops renewing">Cancel at period end</ConfirmButton>
                        ))}
                        {live && <button onClick={() => setCancelNow(s)} className={DANGER_BUTTON}>Cancel now</button>}
                        <ExtLink href={stripeUrl(mode, 'subscription', s.id)}>Stripe</ExtLink>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Payments */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-200 dark:divide-zinc-800">
              {charges.length === 0 && <p className="p-2.5 text-zinc-500">No payments yet.</p>}
              {charges.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center gap-2 px-2.5 py-2">
                  <span className="text-zinc-500 w-24">{fmtDate(c.created)}</span>
                  <span className="tabular-nums text-zinc-800 dark:text-zinc-200 w-16">{formatMoney(c.amount, c.currency)}</span>
                  <span className="text-zinc-500">{c.kind === 'one_time' ? 'Lifetime' : 'Subscription'}</span>
                  <span className={cn(c.status === 'failed' || c.disputed ? 'text-red-600 dark:text-red-400' : 'text-zinc-500')} title={c.failure_message || ''}>{chargeLabel(c)}</span>
                  <span className="ml-auto flex items-center gap-2">
                    {c.status === 'succeeded' && !c.refunded && (
                      <button onClick={() => { setDowngrade(c.kind === 'one_time'); setRefund(c); }} className={DANGER_BUTTON}>Refund</button>
                    )}
                    {c.receipt_url && <ExtLink href={c.receipt_url}>Receipt</ExtLink>}
                  </span>
                </div>
              ))}
            </div>

            {invoices.length > 0 && (
              <details>
                <summary className="cursor-pointer text-zinc-500">Invoices ({invoices.length})</summary>
                <ul className="mt-1.5 space-y-1">
                  {invoices.map((i) => (
                    <li key={i.id} className="flex items-center gap-2 text-zinc-600 dark:text-zinc-400">
                      <span className="w-24">{fmtDate(i.created)}</span>
                      <span className="font-mono">{i.number || i.id}</span>
                      <span>{formatMoney(i.amount_paid || i.amount_due, i.currency)}</span>
                      <span>{i.status}</span>
                      {i.hosted_invoice_url && <ExtLink href={i.hosted_invoice_url} className="ml-auto">View</ExtLink>}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        )}
      </div>

      {/* Account */}
      <div>
        <Label icon={Ban}>Account</Label>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {suspended && <span className="text-red-600 dark:text-red-400 font-semibold">Suspended: can’t sign in.</span>}
          {!user.is_admin && !isSelf && (
            <ConfirmButton onConfirm={suspend} className={suspended ? BUTTON : DANGER_BUTTON}
              title={suspended ? 'Let them sign in again' : 'Block sign-in. Billing is not affected: cancel their subscription separately.'}>
              <Ban className="w-3.5 h-3.5" /> {suspended ? 'Unsuspend' : 'Suspend sign-in'}
            </ConfirmButton>
          )}
          {user.provider === 'email' && !user.email_confirmed_at && (
            <ConfirmButton onConfirm={resend}><Mail className="w-3.5 h-3.5" /> Resend confirmation email</ConfirmButton>
          )}
          {(user.is_admin || isSelf) && <span className="text-zinc-500">Admin accounts can’t be suspended.</span>}
        </div>
      </div>

      {/* Private notes */}
      <div>
        <Label icon={StickyNote}>Private notes <span className="normal-case tracking-normal">· only admins see these</span></Label>
        <div className="flex gap-2 mb-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} maxLength={2000}
            placeholder="e.g. Refunded on request, emailed about the bug…" className={cn('flex-1 text-xs px-2.5 py-1.5', INPUT)} />
          <button onClick={addNote} disabled={!draft.trim()} className={cn(BUTTON, 'self-start')}>Add</button>
        </div>
        {notes === null ? (
          <Loader2 className="w-4 h-4 animate-spin text-zinc-400" />
        ) : notes.length === 0 ? (
          <p className="text-xs text-zinc-400">No notes yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {notes.map((n) => (
              <li key={n.id} className={cn(CARD, 'p-2 text-xs')}>
                <div className="flex items-center gap-2 text-zinc-400 mb-0.5">
                  {fmtDateTime(n.created_at)} · {n.author_email || 'admin'}
                  <ConfirmButton onConfirm={() => deleteNote(n.id)} confirmLabel="Delete?" title="Delete note"
                    className="ml-auto text-zinc-400 hover:text-red-500">
                    <Trash2 className="w-3.5 h-3.5" />
                  </ConfirmButton>
                </div>
                <p className="text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap break-words">{n.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* History */}
      {history && history.length > 0 && (
        <div>
          <Label icon={History}>Admin history</Label>
          <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400">
            {history.map((h) => (
              <li key={h.id} className="flex gap-2">
                <span className="text-zinc-400 w-28 shrink-0">{fmtDateTime(h.created_at)}</span>
                <span className="font-mono">{h.action}</span>
                <span className="truncate text-zinc-400">{h.actor_email}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <MoneyDialog
        open={!!refund}
        title="Refund payment"
        word="REFUND"
        busy={busy}
        onCancel={() => setRefund(null)}
        onConfirm={doRefund}
        description={refund && (
          <>Refund <b>{formatMoney(refund.amount - (refund.amount_refunded || 0), refund.currency)}</b> from {fmtDate(refund.created)} to {user.email}. This sends real money back and can’t be undone.</>
        )}
      >
        <label className="flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
          <input type="checkbox" checked={downgrade} onChange={(e) => setDowngrade(e.target.checked)} />
          Also move them to Free now
        </label>
        {refund?.kind !== 'one_time' && (
          <p className="text-xs text-zinc-500">A refund doesn’t stop the subscription. Cancel it as well if they shouldn’t be charged again.</p>
        )}
      </MoneyDialog>

      <MoneyDialog
        open={!!cancelNow}
        title="Cancel subscription now"
        word="CANCEL"
        busy={busy}
        onCancel={() => setCancelNow(null)}
        onConfirm={() => cancel(cancelNow, 'now')}
        description={cancelNow && (
          <>Ends {user.email}’s {cancelNow.tier} subscription immediately and moves them to Free. No refund is made for the rest of the period (refund a payment separately if you want to).</>
        )}
      />
    </div>
  );
}
