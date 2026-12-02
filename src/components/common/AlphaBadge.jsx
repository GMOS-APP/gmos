import React from 'react';
import { cn } from '@/lib/utils';

// Small "ALPHA" tag for features that are still early/experimental. Filled accent
// (vs. BetaBadge's outline) signals "even earlier than beta".
export default function AlphaBadge({ className }) {
  return (
    <span
      className={cn(
        // Accent block tag, as on the marketing site.
        'inline-flex items-center rounded-none px-1.5 py-0.5 align-middle',
        'font-mono text-[10px] font-medium uppercase tracking-[0.12em] leading-none',
        'bg-amber-500 text-zinc-950',
        className,
      )}
    >
      Alpha
    </span>
  );
}
