import React from 'react';
import { cn } from '@/lib/utils';

// Small "BETA" tag shown next to the GM/OS wordmark while the product is in beta.
export default function BetaBadge({ className }) {
  return (
    <span
      className={cn(
        // Same boxed mono tag as the marketing header.
        'inline-flex items-center rounded-none px-1.5 py-0.5 align-middle',
        'font-mono text-[10px] font-medium uppercase tracking-[0.12em] leading-none',
        'text-zinc-900 dark:text-zinc-200 border border-zinc-900 dark:border-zinc-400',
        className,
      )}
    >
      Beta
    </span>
  );
}
