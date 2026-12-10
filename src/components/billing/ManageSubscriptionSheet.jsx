import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, CreditCard, ExternalLink, Receipt } from 'lucide-react';
import * as sheetUI from '@/components/ui/sheet';
import * as alertUI from '@/components/ui/alert-dialog';
import * as buttonUI from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { functions } from '@/api/entities';
import { useAuth } from '@/lib/AuthContext';
import { PLAN_LABELS } from '@/lib/plans';
import { formatMoney, formatBillingDate } from '@/lib/stripeJs';
import { track } from '@/lib/analytics';

// shadcn primitives are untyped JS; any-typed aliases keep the typecheck ratchet flat.
const { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } = /** @type {any} */ (sheetUI);
const {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} = /** @type {any} */ (alertUI);
const { Button } = /** @type {any} */ (buttonUI);

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/**
 * In-app "Manage subscription" slide-out: plan, renewal date, card on file,
 * cancel / resume, and recent invoices. Card updates (and the full portal) open
 * Stripe's own page in a pop-up, since card entry has to happen on Stripe.
 *
 * @param {{ open: boolean, onOpenChange: (v: boolean) => void }} props
 */
export default function ManageSubscriptionSheet({ open, onOpenChange }) {
  const { refreshProfile } = useAuth();
  const { toast } = useToast();
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(null); // 'cancel' | 'resume' | 'card' | 'portal'
  const [confirmCancel, setConfirmCancel] = useState(false);
  const refreshRef = useRef(refreshProfile);
  refreshRef.current = refreshProfile;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await functions.invoke('createBillingPortal', { action: 'status' });
      setStatus(data);
    } catch (e) {
      toast({ title: 'Could not load billing', description: e.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const setCancel = async (action) => {
    setBusy(action);
    try {
      await functions.invoke('createBillingPortal', { action });
      track(action === 'cancel' ? 'subscription_cancel' : 'subscription_resume');
      if (action === 'cancel') track('plan_canceled', { plan: status?.plan || 'unknown' });
      await load();
      refreshRef.current();
      toast({
        title: action === 'cancel' ? 'Subscription canceled' : 'Subscription resumed',
        description: action === 'cancel'
          ? 'You keep GM/OS+ until the end of your billing period.'
          : 'Your plan will renew as normal.',
      });
    } catch (e) {
      toast({ title: 'Something went wrong', description: e.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(null);
      setConfirmCancel(false);
    }
  };

  // Stripe's own pages (card update / full portal) in a centred pop-up; when it
  // closes, refresh what we show. Falls back to a new tab if pop-ups are blocked.
  const openStripePage = async (kind) => {
    setBusy(kind);
    const w = 520, h = 720;
    const left = window.screenX + Math.max(0, (window.outerWidth - w) / 2);
    const top = window.screenY + Math.max(0, (window.outerHeight - h) / 2);
    const popup = window.open('', 'gmos-billing', `width=${w},height=${h},left=${left},top=${top}`);
    try {
      const { data } = await functions.invoke('createBillingPortal', kind === 'card' ? { flow: 'payment_method_update' } : {});
      if (!data?.url) throw new Error('No billing link returned');
      if (popup && !popup.closed) {
        popup.opener = null;
        popup.location.href = data.url;
        const timer = setInterval(() => {
          if (popup.closed) { clearInterval(timer); load(); refreshRef.current(); }
        }, 800);
      } else {
        window.open(data.url, '_blank', 'noopener');
      }
    } catch (e) {
      popup?.close();
      toast({ title: 'Could not open billing', description: e.message || 'Please try again.', variant: 'destructive' });
    } finally {
      setBusy(null);
    }
  };

  const sub = status?.subscription;
  const plan = status?.plan || 'free';
  const isLifetime = plan === 'lifetime';
  const endDate = formatBillingDate(sub?.current_period_end || status?.plan_expires_at);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle>Manage subscription</SheetTitle>
          <SheetDescription>Your GM/OS+ plan, payment method and receipts.</SheetDescription>
        </SheetHeader>

        {loading && !status ? (
          <div className="flex items-center gap-2 py-12 text-sm text-zinc-500"><Loader2 className="w-4 h-4 animate-spin" /> Loading billing…</div>
        ) : status && (
          <div className="mt-6 space-y-6">
            {/* Plan */}
            <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
              <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-500">Plan</p>
              <p className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                GM/OS+ {PLAN_LABELS[plan] || capitalize(plan)}
                {sub?.amount != null && (
                  <span className="ml-2 text-sm font-normal text-zinc-500">{formatMoney(sub.amount, sub.currency)} / {sub.interval}</span>
                )}
              </p>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {isLifetime && 'Lifetime — paid once, never renews.'}
                {!isLifetime && sub && sub.status === 'trialing' && (sub.cancel_at_period_end
                  ? <>Free trial ends on <strong>{endDate}</strong>. You won’t be charged.</>
                  : <>Free trial until <strong>{endDate}</strong>. Your first payment is that day; cancel before then and you won’t be charged.</>)}
                {!isLifetime && sub && sub.status !== 'trialing' && (sub.cancel_at_period_end
                  ? <>Cancels on <strong>{endDate}</strong>. You keep GM/OS+ until then.</>
                  : <>Renews on <strong>{endDate}</strong>.</>)}
                {!isLifetime && !sub && plan !== 'free' && 'Your plan is active.'}
                {plan === 'free' && 'You’re on the Free plan.'}
              </p>

              {!isLifetime && sub && (
                <div className="mt-4">
                  {sub.cancel_at_period_end ? (
                    <Button onClick={() => setCancel('resume')} disabled={!!busy}>
                      {busy === 'resume' && <Loader2 className="w-4 h-4 animate-spin" />} Resume subscription
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => setConfirmCancel(true)} disabled={!!busy}>
                      Cancel subscription
                    </Button>
                  )}
                </div>
              )}
            </section>

            {/* Payment method */}
            <section className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-4">
              <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-500">Payment method</p>
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                  <CreditCard className="w-4 h-4 text-zinc-500" />
                  {!status.card && <span className="text-zinc-500">No card on file</span>}
                  {status.card?.brand === 'link' && 'Stripe Link'}
                  {status.card?.last4 && <>{capitalize(status.card.brand)} •••• {status.card.last4}
                    <span className="text-zinc-500">exp {String(status.card.exp_month).padStart(2, '0')}/{String(status.card.exp_year).slice(-2)}</span></>}
                </p>
                {!isLifetime && (
                  <Button variant="outline" size="sm" onClick={() => openStripePage('card')} disabled={!!busy}>
                    {busy === 'card' && <Loader2 className="w-4 h-4 animate-spin" />} Update card
                  </Button>
                )}
              </div>
            </section>

            {/* Invoices */}
            <section>
              <p className="text-[11px] font-medium uppercase tracking-widest text-zinc-500 mb-2">Receipts</p>
              {status.invoices?.length ? (
                <ul className="divide-y divide-zinc-200 dark:divide-zinc-800 border-y border-zinc-200 dark:border-zinc-800">
                  {status.invoices.map((inv) => (
                    <li key={inv.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <span className="flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <Receipt className="w-4 h-4 text-zinc-400" />
                        {formatBillingDate(inv.created)}
                        <span className="text-zinc-500">{formatMoney(inv.amount_paid, inv.currency)}</span>
                        {inv.status !== 'paid' && <span className="text-xs text-amber-600 dark:text-amber-400">{inv.status}</span>}
                      </span>
                      {inv.url && (
                        <a href={inv.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 hover:underline">
                          View <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-zinc-500">No receipts yet.</p>
              )}
            </section>

            <button
              type="button"
              onClick={() => openStripePage('portal')}
              disabled={!!busy}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              {busy === 'portal' ? <Loader2 className="w-3 h-3 animate-spin" /> : <ExternalLink className="w-3 h-3" />}
              Open the full Stripe billing portal
            </button>
          </div>
        )}

        <AlertDialog open={confirmCancel} onOpenChange={setConfirmCancel}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel your subscription?</AlertDialogTitle>
              <AlertDialogDescription>
                You keep GM/OS+ until <strong>{endDate}</strong>. After that you’re back on Free (one campaign) —
                nothing is deleted, and you can resubscribe anytime.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy === 'cancel'}>Keep subscription</AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => { e.preventDefault(); setCancel('cancel'); }}
                disabled={busy === 'cancel'}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                {busy === 'cancel' && <Loader2 className="w-4 h-4 animate-spin" />} Cancel at period end
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  );
}
