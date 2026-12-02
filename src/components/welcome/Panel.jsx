import React from 'react';
import { cn } from '@/lib/utils';

/**
 * A bordered welcome-screen section with a mono uppercase label.
 * @param {{ title: React.ReactNode, action?: React.ReactNode, className?: string, children?: React.ReactNode }} props
 */
export default function Panel({ title, action = null, className = '', children = null }) {
  return (
    <section className={cn('rounded-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50', className)}>
      <header className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-800">
        <h2 className="text-[11px] font-semibold uppercase tracking-widest text-zinc-500">{title}</h2>
        {action}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}
