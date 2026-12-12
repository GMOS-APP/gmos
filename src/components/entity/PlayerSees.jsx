import React from 'react';
import { Eye } from 'lucide-react';
import { isPlayerVisibleField, PLAYER_SEES_HINT } from '@/lib/playerVisibleFields';

/** The "Players see this" marker. Shown only when `show` is true. */
export function PlayerSeesBadge({ show = true }) {
  if (!show) return null;
  return (
    <span
      title={PLAYER_SEES_HINT}
      data-testid="player-sees"
      className="inline-flex items-center gap-1 text-[10px] font-semibold normal-case tracking-normal text-amber-700 dark:text-amber-400"
    >
      <Eye className="w-3 h-3" aria-hidden="true" />
      Players see
      <span className="sr-only"> this field once the entry is revealed</span>
    </span>
  );
}

/** Marker for a built-in type's field, driven by the shared list. */
export default function PlayerSees({ type, fieldKey }) {
  return <PlayerSeesBadge show={isPlayerVisibleField(type, fieldKey)} />;
}
