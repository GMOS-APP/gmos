import React from 'react';
import { cn } from '@/lib/utils';
import D20 from '@/components/mascot/D20';
import { emptyStateCopy } from '@/lib/emptyStates';

/**
 * An empty screen with D20 for company: a themed headline, one practical line and
 * the screen's own actions (children). Copy comes from src/lib/emptyStates.js;
 * pass title/body to override.
 * @param {{ kind?: string | null, label?: string, title?: string, body?: React.ReactNode,
 *   children?: React.ReactNode, bordered?: boolean, className?: string }} props
 */
export default function EmptyState({ kind, label, title, body, children, bordered = true, className }) {
  const copy = emptyStateCopy(kind, label);
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-8 py-10 sm:py-12 px-6 text-center sm:text-left',
        bordered && 'border border-dashed border-zinc-300 dark:border-zinc-700 rounded-md',
        className,
      )}
    >
      <D20 height={132} className="shrink-0" />
      <div className="max-w-sm">
        <p className="text-2xl sm:text-3xl font-black uppercase leading-[0.95] tracking-tight text-zinc-900 dark:text-zinc-100 [font-stretch:72%]">
          {title || copy.title}
        </p>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{body || copy.body}</p>
        {children && <div className="mt-4 flex flex-wrap gap-2 justify-center sm:justify-start">{children}</div>}
      </div>
    </div>
  );
}
