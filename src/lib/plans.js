// Single source of truth for plan/tier presentation and the free-tier limit.
// Entitlement is binary in the app (isPlus = plan !== 'free' in AuthContext);
// these tiers map to the Stripe Prices created in the dashboard.

export const FREE_CAMPAIGN_LIMIT = 1;

// Free trial on the subscriptions (Stripe trial: card at checkout, first charge
// after the trial; one per customer — create-checkout enforces it) and the
// money-back window on Lifetime (refunded by hand from the admin console).
export const TRIAL_DAYS = 14;
export const LIFETIME_GUARANTEE_DAYS = 14;

// The free entry point — shown as the first pricing column on the landing page.
export const FREE_TIER = {
  id: 'free',
  name: 'Free',
  price: '$0',
  cadence: 'forever',
  blurb: 'Every GM tool on one campaign. No card required.',
};

// Reassurance shown beneath the pricing grid.
export const RISK_REVERSAL = `No credit card to start · ${TRIAL_DAYS} days free on Monthly and Yearly · cancel anytime · export your data whenever.`;

// Paid tiers offered at checkout. `id` is passed to the create-checkout function.
export const PAID_TIERS = [
  {
    id: 'monthly',
    name: 'Monthly',
    price: '$3.99',
    regularPrice: '$5.99',
    cadence: '/mo',
    interval: 'month',
    blurb: 'Billed monthly. Cancel anytime.',
    offer: `${TRIAL_DAYS} days free`,
  },
  {
    id: 'yearly',
    name: 'Yearly',
    price: '$37.99',
    regularPrice: '$57.99',
    cadence: '/yr',
    interval: 'year',
    blurb: 'Best value — save 20% vs monthly.',
    badge: 'Save 20%',
    highlight: true,
    offer: `${TRIAL_DAYS} days free`,
  },
  {
    id: 'lifetime',
    name: 'Lifetime',
    price: '$49.99',
    regularPrice: '$99.99',
    cadence: 'once',
    blurb: 'Pay once, keep it forever. Half price during beta.',
    badge: 'Save $50',
    offer: `${LIFETIME_GUARANTEE_DAYS}-day money-back guarantee`,
  },
];

/**
 * The renewal terms shown next to every buy button, derived from the tier so
 * the picker, checkout and pricing cards never drift apart.
 * Subscriptions: "Free for 14 days, then $3.99/month until you cancel."
 * Lifetime: "One-time payment, no renewal. 14-day money-back guarantee."
 * @param {string} tierId @param {number|null} [trialDays] days free (0/null = none)
 */
export function renewalNote(tierId, trialDays = 0) {
  const tier = PAID_TIERS.find((t) => t.id === tierId);
  if (!tier) return '';
  if (tier.id === 'lifetime') return `One-time payment, no renewal. ${LIFETIME_GUARANTEE_DAYS}-day money-back guarantee.`;
  const price = `${tier.price}/${tier.interval}`;
  return trialDays ? `Free for ${trialDays} days, then ${price} until you cancel.` : `${price}, renews until you cancel.`;
}

// Founding-member framing shown above the pricing grid during beta.
// No price-lock promise: renewals are at the then-current price (Terms §Billing).
export const BETA_PRICING_NOTE = 'Prices rise at launch.';

// Human label for a stored plan value.
export const PLAN_LABELS = {
  free: 'Free',
  plus: 'Plus',
  monthly: 'Monthly',
  yearly: 'Yearly',
  lifetime: 'Lifetime',
};

// What every paid tier unlocks. The honest pitch: every GM tool is on Free for
// one campaign; GM/OS+ lifts the campaign cap and adds Ask D20, the AI co-GM
// (each ask has a real running cost, which is why it's the one paid perk).
// Battle Map, Player View sharing and D&D Beyond import are NOT plan-gated (Free
// has them too), so they're listed as "on every campaign", never as Plus-only.
// The first three are shown in the compact upgrade picker and welcome panel.
export const PLUS_BENEFITS = [
  'Unlimited campaigns',
  'Ask D20, your AI co-GM: NPCs, encounters and ideas on demand',
  'Every GM tool on every campaign: Battle Map, Player View, D&D Beyond import',
  'Full export & backup for every campaign',
  'Support an independent developer',
];

// True when an error (from a campaign insert or the import function) is the
// free-tier campaign-limit signal raised by the enforce_free_campaign_limit
// trigger, so callers can show the upgrade prompt instead of a generic failure.
export function isCampaignLimitError(error) {
  if (!error) return false;
  if (error.hint === 'CAMPAIGN_LIMIT_REACHED') return true;
  const msg = error.message || error.error || (typeof error === 'string' ? error : '');
  return /CAMPAIGN_LIMIT_REACHED/.test(msg) || /Free plan is limited to 1 campaign/i.test(msg);
}

// Over the Free limit => read-only. When a Free account has more own (non-demo)
// campaigns than FREE_CAMPAIGN_LIMIT (e.g. after a trial or subscription ends),
// every one of them is read-only: view, export and delete only. The demo never
// counts and stays editable. Deleting down to the limit or upgrading unlocks
// them. The database enforces the same rule (public.campaign_locked + the
// read_only_over_limit_* policies); this mirrors it for the UI.
export function readOnlyState(plan, campaigns = []) {
  const own = (campaigns || []).filter((c) => c && !c.is_demo);
  const over = (plan || 'free') === 'free' && own.length > FREE_CAMPAIGN_LIMIT;
  return {
    over,
    count: own.length,
    limit: FREE_CAMPAIGN_LIMIT,
    toDelete: over ? own.length - FREE_CAMPAIGN_LIMIT : 0,
    lockedIds: new Set(over ? own.map((c) => c.id) : []),
  };
}
