import React from 'react';
import { Check } from 'lucide-react';
import { useUpgrade, usePlusOffer } from '@/components/billing/UpgradeProvider';
import { PLUS_BENEFITS, PAID_TIERS } from '@/lib/plans';
import Panel from './Panel';

/** GM/OS+ offer on the home screen, for free users only. */
export default function PlusPanel() {
  const { openUpgrade } = useUpgrade();
  const { trialDays, isPlus, isAuthenticated } = usePlusOffer();
  if (!isAuthenticated || isPlus) return null;
  const from = PAID_TIERS.find((t) => t.id === 'monthly');

  return (
    <Panel title={<>GM/OS<span className="text-amber-500">+</span></>} className="border-amber-500/50 dark:border-amber-500/40">
      <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {trialDays ? `Try it free for ${trialDays} days` : 'Unlimited campaigns'}
      </p>
      <p className="text-xs text-zinc-500 mt-0.5">
        Then {from?.price}{from?.cadence}, or {PAID_TIERS.find((t) => t.id === 'lifetime')?.price} once for Lifetime. Cancel anytime.
      </p>
      <ul className="mt-3 space-y-1">
        {PLUS_BENEFITS.slice(0, 3).map((b) => (
          <li key={b} className="flex items-start gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <Check className="w-3.5 h-3.5 mt-px text-amber-500 flex-shrink-0" /> {b}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => openUpgrade('home_panel')}
        className="mt-4 w-full h-9 rounded-sm bg-amber-500 hover:bg-amber-400 text-zinc-950 text-sm font-bold transition-colors"
      >
        {trialDays ? 'Start free trial' : 'Get GM/OS+'}
      </button>
    </Panel>
  );
}
