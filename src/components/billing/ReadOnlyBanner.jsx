import React from 'react';
import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { useUpgrade } from '@/components/billing/UpgradeProvider';

/** "Both are" / "All 3 are" — every own campaign is read-only, not just the extras. */
export function readOnlyCopy({ count, limit, toDelete }) {
  const all = count === 2 ? 'Both' : `All ${count}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  return {
    title: 'Over the Free campaign limit: read-only',
    body: `Your Free plan includes ${plural(limit, 'campaign')} and you have ${count}. ${all} are read-only until you upgrade to GM/OS+ or delete ${plural(toDelete, 'campaign')}. You can still open and export them. Your demo campaign isn't affected.`,
  };
}

// Persistent reminder (not dismissible) shown on the campaign list and on every
// page of a read-only campaign. See readOnlyState() in src/lib/plans.js.
export default function ReadOnlyBanner({ state, showManage = false }) {
  const { openUpgrade } = useUpgrade() || {};
  if (!state?.over) return null;
  const { title, body } = readOnlyCopy(state);
  return (
    <div role="status" data-read-only-banner className="border-b border-amber-500/40 bg-amber-500/10 px-4 py-2.5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-start gap-2.5 min-w-0 flex-1 basis-80">
          <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-sm text-zinc-800 dark:text-zinc-200">
            <span className="font-semibold">{title}.</span> {body}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          {showManage && (
            <Link to={createPageUrl('CampaignList')} className="text-sm font-medium px-3 py-1.5 rounded-md border border-zinc-300 dark:border-zinc-600 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              Manage campaigns
            </Link>
          )}
          {openUpgrade && (
            <button type="button" onClick={() => openUpgrade('read-only')} className="text-sm font-semibold px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white">
              Upgrade
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
