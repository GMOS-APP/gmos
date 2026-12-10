import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import * as buttonUI from '@/components/ui/button';
import { useAuth } from '@/lib/AuthContext';
import { useUpgrade } from '@/components/billing/UpgradeProvider';
import { track } from '@/lib/analytics';

const { Button } = /** @type {any} */ (buttonUI);

/** localStorage key for "already shown/dismissed", one per user. */
export const nudgeKey = (userId) => `gmos_first_session_nudge_${userId || 'anon'}`;

/**
 * A gentle, dismissible GM/OS+ prompt shown once to a Free GM after they finish
 * their first session. It lives on the debrief tab only (never during the
 * session) and carries no D20 art. Either choice marks it as seen.
 */
export default function FirstSessionNudge() {
  const { user, isPlus } = useAuth();
  const { openUpgrade } = useUpgrade();
  const key = nudgeKey(user?.id);
  const [gone, setGone] = useState(() => {
    try { return localStorage.getItem(key) === '1'; } catch { return true; }
  });
  if (isPlus || gone || !user?.id) return null;

  const markSeen = () => {
    try { localStorage.setItem(key, '1'); } catch { /* ignore */ }
    setGone(true);
  };

  return (
    <div role="region" aria-label="GM/OS+" className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 px-4 py-3">
      <Sparkles className="w-4 h-4 text-amber-500 flex-shrink-0" aria-hidden="true" />
      <p className="flex-1 min-w-[14rem] text-sm text-zinc-700 dark:text-zinc-300">
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">Nice first session.</span>{' '}
        GM/OS+ adds unlimited campaigns and Ask D20, which can turn these notes into a debrief.
      </p>
      <Button
        size="sm"
        onClick={() => { track('first_session_nudge_clicked'); markSeen(); openUpgrade('first-session'); }}
        className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold"
      >
        See GM/OS+
      </Button>
      <button
        type="button"
        onClick={() => { track('first_session_nudge_dismissed'); markSeen(); }}
        aria-label="Dismiss"
        className="p-1 rounded text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
