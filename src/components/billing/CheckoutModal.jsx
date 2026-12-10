import React, { useEffect, useRef, useState } from 'react';
import { Loader2, CheckCircle2 } from 'lucide-react';
import * as dialogUI from '@/components/ui/dialog';
import { functions } from '@/api/entities';
import { useAuth } from '@/lib/AuthContext';
import { loadStripeJs } from '@/lib/stripeJs';
import { Link } from 'react-router-dom';
import { PAID_TIERS, renewalNote } from '@/lib/plans';
import { createPageUrl } from '@/utils';
import { track } from '@/lib/analytics';

// shadcn primitives are untyped JS; any-typed aliases keep the typecheck ratchet flat.
const { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } = /** @type {any} */ (dialogUI);

/**
 * Stripe's embedded Checkout inside a GM/OS modal, so upgrading never leaves the
 * app. If the server can't do embedded checkout (no publishable key configured),
 * it returns a hosted-checkout URL instead and we fall back to redirecting.
 * After payment, waits for the webhook to flip the plan, then closes.
 *
 * @param {{ tier: string|null, onClose: () => void, onUpgraded?: () => void }} props
 */
export default function CheckoutModal({ tier, onClose, onUpgraded }) {
  const { plan, refreshProfile } = useAuth();
  const mountRef = useRef(null);
  const [phase, setPhase] = useState('loading'); // loading | ready | done | error
  const [error, setError] = useState('');
  const [trialDays, setTrialDays] = useState(0);
  const open = !!tier;
  // AuthContext and the parent recreate these each render; keep the latest in refs.
  const refreshRef = useRef(refreshProfile);
  refreshRef.current = refreshProfile;
  const doneRef = useRef({ onClose, onUpgraded });
  doneRef.current = { onClose, onUpgraded };
  const label = PAID_TIERS.find((t) => t.id === tier)?.name || '';

  // Start a session and mount Stripe's form.
  useEffect(() => {
    if (!tier) return undefined;
    let checkout = null;
    let cancelled = false;
    setPhase('loading');
    setError('');
    setTrialDays(0);
    (async () => {
      try {
        const { data } = await functions.invoke('createCheckout', { tier, embedded: true });
        if (cancelled) return;
        const days = tier === 'lifetime' ? 0 : Number(data?.trialDays) || 0; // a trial applies to subscriptions only
        setTrialDays(days);
        if (data?.url) { window.location.href = data.url; return; } // fallback: hosted page
        if (!data?.clientSecret || !data?.publishableKey) throw new Error('Checkout is unavailable right now.');
        const StripeCtor = await loadStripeJs();
        if (cancelled) return;
        const stripe = StripeCtor(data.publishableKey);
        checkout = await stripe.initEmbeddedCheckout({
          fetchClientSecret: async () => data.clientSecret,
          onComplete: () => {
            track('checkout_completed', { tier, embedded: true });
            track(days > 0 ? 'trial_started' : 'purchase', { tier, source: 'embedded' });
            setPhase('done');
          },
        });
        if (cancelled) { checkout.destroy(); return; }
        checkout.mount(mountRef.current);
        setPhase('ready');
      } catch (e) {
        if (!cancelled) { setError(e.message || 'Could not start checkout.'); setPhase('error'); }
      }
    })();
    return () => { cancelled = true; try { checkout?.destroy(); } catch { /* already gone */ } };
  }, [tier]);

  // After payment the webhook updates the plan; poll the profile until it lands.
  useEffect(() => {
    if (phase !== 'done') return undefined;
    refreshRef.current();
    const t = setInterval(() => refreshRef.current(), 1500);
    const stop = setTimeout(() => clearInterval(t), 30000);
    return () => { clearInterval(t); clearTimeout(stop); };
  }, [phase]);

  const activated = phase === 'done' && plan !== 'free';
  useEffect(() => {
    if (!activated) return undefined;
    const t = setTimeout(() => { doneRef.current.onUpgraded?.(); doneRef.current.onClose(); }, 1800);
    return () => clearTimeout(t);
  }, [activated]);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{trialDays ? `Start your ${trialDays}-day free trial · ${label}` : `Upgrade to GM/OS+ · ${label}`}</DialogTitle>
          <DialogDescription>
            {trialDays ? 'Nothing is charged today. ' : 'Secure payment by Stripe. '}
            {renewalNote(tier, trialDays)}
            {tier !== 'lifetime' && ' Cancel anytime from Manage subscription.'}{' '}
            <Link to={createPageUrl('Terms')} target="_blank" rel="noopener" className="underline hover:text-zinc-900 dark:hover:text-zinc-100">Terms</Link>
          </DialogDescription>
        </DialogHeader>

        {phase === 'loading' && (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Opening secure checkout…
          </div>
        )}
        {phase === 'error' && (
          <p className="py-10 text-center text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
        {phase === 'done' && (
          <div className="flex flex-col items-center gap-3 py-14 text-center">
            {activated
              ? <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              : <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />}
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              {activated ? 'You’re on GM/OS+ — thank you!' : trialDays ? 'Trial started. Activating your plan…' : 'Payment received. Activating your plan…'}
            </p>
            {!activated && <p className="text-xs text-zinc-500">This usually takes a few seconds.</p>}
          </div>
        )}
        {/* Stripe mounts its iframe here; hidden while we show other states. */}
        <div ref={mountRef} className={phase === 'ready' ? 'min-h-[420px]' : 'hidden'} />
      </DialogContent>
    </Dialog>
  );
}
