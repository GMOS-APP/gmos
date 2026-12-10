import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, ArrowRight } from 'lucide-react';
import * as dialogUI from '@/components/ui/dialog';
import { functions } from '@/api/entities';
import { useAuth } from '@/lib/AuthContext';
import { PAID_TIERS, PLUS_BENEFITS, TRIAL_DAYS, renewalNote } from '@/lib/plans';
import { createPageUrl } from '@/utils';
import { track } from '@/lib/analytics';
import { loginHref } from '@/lib/postLogin';
import CheckoutModal from './CheckoutModal';
import { cn } from '@/lib/utils';

const { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } = /** @type {any} */ (dialogUI);

const UpgradeContext = createContext({
  /** @param {string} [_source] @param {string|null} [_tier] */
  openUpgrade: (_source, _tier) => {},
});

/**
 * GM/OS+ offer for the signed-in user: how many free-trial days they'd get on
 * Monthly/Yearly (0 once they've had a subscription). Server-decided.
 * Signed-out visitors are new customers, so they see the standard trial.
 * @returns {{ trialDays: number|null, isPlus: boolean, isAuthenticated: boolean }}
 */
export function usePlusOffer() {
  const { user, isAuthenticated, isPlus } = useAuth();
  const { data } = useQuery({
    queryKey: ['plus-offer', user?.id],
    queryFn: () => functions.invoke('createCheckout', { action: 'offer' }).then((r) => r.data),
    enabled: !!user?.id && !isPlus,
    staleTime: 10 * 60 * 1000,
    retry: false,
  });
  const trialDays = !isAuthenticated ? TRIAL_DAYS : (data && typeof data.trialDays === 'number' ? data.trialDays : null);
  return { trialDays, isPlus, isAuthenticated };
}

export const useUpgrade = () => useContext(UpgradeContext);

/** Compact plan picker: one click from anywhere in the app straight into checkout. */
function QuickUpgradeDialog({ open, onOpenChange, onPick, trialDays }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Get GM/OS<span className="text-amber-500">+</span></DialogTitle>
          <DialogDescription>
            {trialDays ? `Unlimited campaigns and Ask D20. Try Monthly or Yearly free for ${trialDays} days.` : 'Unlimited campaigns and Ask D20, your AI co-GM.'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {PAID_TIERS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onPick(t.id)}
              className={cn(
                'group w-full flex items-center gap-3 text-left rounded-sm border-[1.5px] px-3.5 py-3 transition-colors',
                t.highlight
                  ? 'border-amber-500 bg-amber-500/5 hover:bg-amber-500/10'
                  : 'border-zinc-300 dark:border-zinc-700 hover:border-zinc-900 dark:hover:border-zinc-400',
              )}
            >
              <span className="flex-1 min-w-0">
                <span className="flex items-baseline gap-2">
                  <span className="font-semibold text-zinc-900 dark:text-zinc-100">{t.name}</span>
                  <span className="text-sm text-zinc-600 dark:text-zinc-400">{t.price}{t.cadence === 'once' ? ' once' : t.cadence}</span>
                  {t.badge && <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">{t.badge}</span>}
                </span>
                <span className="block text-xs text-zinc-500 mt-0.5">{renewalNote(t.id, trialDays)}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-100 flex-shrink-0" />
            </button>
          ))}
        </div>
        <ul className="grid grid-cols-1 gap-1 pt-1">
          {PLUS_BENEFITS.slice(0, 3).map((b) => (
            <li key={b} className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
              <Check className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" /> {b}
            </li>
          ))}
        </ul>
        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
          Subscriptions cancel anytime from Manage subscription.{' '}
          <Link to={createPageUrl('Terms')} onClick={() => onOpenChange(false)} className="underline hover:text-zinc-900 dark:hover:text-zinc-100">Terms</Link>
        </p>
      </DialogContent>
    </Dialog>
  );
}

/**
 * App-wide "Get GM/OS+": any button can call openUpgrade(source[, tier]).
 * Signed out → sign in first, then straight back to checkout. Already Plus →
 * Account settings. Otherwise the quick plan picker, then Stripe checkout in a modal.
 */
export function UpgradeProvider({ children }) {
  const { isAuthenticated, isPlus } = useAuth();
  const { trialDays } = usePlusOffer();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [tier, setTier] = useState(null);

  const openUpgrade = useCallback((source = 'app', tierId = null) => {
    track('upgrade_opened', { source, tier: tierId || 'picker' });
    if (!isAuthenticated) {
      navigate(loginHref(`${createPageUrl('Upgrade')}${tierId ? `?plan=${tierId}` : ''}`));
      return;
    }
    if (isPlus) { navigate(createPageUrl('AccountSettings')); return; }
    if (tierId) setTier(tierId); else setPickerOpen(true);
  }, [isAuthenticated, isPlus, navigate]);

  const pick = (t) => {
    track('checkout_started', { tier: t, source: 'quick_upgrade', page: pathname });
    setPickerOpen(false);
    setTier(t);
  };

  const value = useMemo(() => ({ openUpgrade }), [openUpgrade]);
  return (
    <UpgradeContext.Provider value={value}>
      {children}
      {isAuthenticated && (
        <>
          <QuickUpgradeDialog open={pickerOpen && !isPlus} onOpenChange={setPickerOpen} onPick={pick} trialDays={trialDays} />
          {/* Stays mounted after the plan flips so it can show the thank-you. */}
          <CheckoutModal tier={tier} onClose={() => setTier(null)} />
        </>
      )}
    </UpgradeContext.Provider>
  );
}
