import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { ArrowLeft, CreditCard } from 'lucide-react';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { Button } from '@/components/ui/button';
import PricingTiers from '@/components/billing/PricingTiers';
import CheckoutModal from '@/components/billing/CheckoutModal';
import ManageSubscriptionSheet from '@/components/billing/ManageSubscriptionSheet';
import { PLAN_LABELS, PAID_TIERS, LIFETIME_GUARANTEE_DAYS } from '@/lib/plans';
import { usePlusOffer } from '@/components/billing/UpgradeProvider';
import { track } from '@/lib/analytics';

export default function Upgrade() {
  const navigate = useNavigate();
  const { plan, isPlus } = useAuth();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const [checkoutTier, setCheckoutTier] = useState(null);
  const [manageOpen, setManageOpen] = useState(false);

  const canceled = params.get('checkout') === 'cancel';
  const { trialDays } = usePlusOffer();

  // /Upgrade?plan=monthly (e.g. picked on the pricing page before signing in) → checkout.
  const wanted = params.get('plan');
  useEffect(() => {
    if (!isPlus && PAID_TIERS.some((t) => t.id === wanted)) setCheckoutTier(wanted);
  }, [wanted, isPlus]);

  // Checkout opens in a modal (Stripe embedded checkout); billing management in
  // a slide-out. Both stay inside GM/OS.
  const handleSelect = (tier) => {
    track('checkout_started', { tier });
    setCheckoutTier(tier);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-3xl mx-auto">
      <button
        onClick={() => navigate(createPageUrl('CampaignList'))}
        className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to campaigns
      </button>

      <h1 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-1">
        {isPlus ? 'Your plan' : 'Upgrade GM/OS'}
      </h1>
      <p className="text-sm text-zinc-500 dark:text-zinc-500 mb-8">
        {isPlus
          ? `You're on the ${PLAN_LABELS[plan] || plan} plan — thank you for supporting GM/OS.`
          : trialDays
            ? `Free includes 1 campaign with every GM tool. Any paid plan adds unlimited campaigns and Ask D20, the AI co-GM: Monthly and Yearly are free for the first ${trialDays} days.`
            : 'Free includes 1 campaign with every GM tool. Any paid plan adds unlimited campaigns and Ask D20, the AI co-GM.'}
      </p>

      {canceled && (
        <div className="mb-6 text-xs text-zinc-600 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-2">
          Checkout canceled — no charge was made.
        </div>
      )}

      {isPlus && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 px-4 py-3">
          <p className="text-xs text-zinc-600 dark:text-zinc-400">
            {plan === 'lifetime'
              ? 'View your receipts and payment history.'
              : 'Update your card, switch plan, or cancel anytime.'}
          </p>
          <Button
            onClick={() => setManageOpen(true)}
            variant="outline"
            className="dark:bg-zinc-950 dark:border-zinc-700 flex-shrink-0"
          >
            <CreditCard className="w-4 h-4 mr-1.5" />
            {plan === 'lifetime' ? 'Billing & receipts' : 'Manage subscription'}
          </Button>
        </div>
      )}

      <PricingTiers
        onSelect={isPlus ? undefined : handleSelect}
        currentPlan={plan}
        loadingTier={checkoutTier}
        ctaLabel="Upgrade"
        trialDays={isPlus ? null : trialDays}
      />

      <CheckoutModal
        tier={checkoutTier}
        onClose={() => setCheckoutTier(null)}
        onUpgraded={() => toast({ title: 'Welcome to GM/OS+', description: 'Unlimited campaigns are unlocked.' })}
      />
      <ManageSubscriptionSheet open={manageOpen} onOpenChange={setManageOpen} />

      {!isPlus && (
        <p className="mt-6 text-xs text-zinc-500 dark:text-zinc-500 leading-relaxed text-center max-w-xl mx-auto">
          By subscribing, you agree that <strong>monthly and yearly plans renew automatically</strong> at the
          then-current price until you cancel — cancel anytime from Manage&nbsp;billing.
          {trialDays ? <> A free trial needs a card; you’re charged when it ends unless you cancel before then.</> : null}{' '}
          Lifetime is a one-time payment with a {LIFETIME_GUARANTEE_DAYS}-day money-back guarantee.
          Payments are processed securely by Stripe. See our{' '}
          <Link to={createPageUrl('Terms')} className="text-amber-600 dark:text-amber-400 hover:underline">Terms</Link>{' '}
          and{' '}
          <Link to={createPageUrl('PrivacyPolicy')} className="text-amber-600 dark:text-amber-400 hover:underline">Privacy Policy</Link>.
        </p>
      )}
    </div>
  );
}
