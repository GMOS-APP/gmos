import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';

const VISIBILITY_LABELS = {
  players_know:    { label: 'Known',   icon: Eye,    color: 'text-emerald-600 dark:text-emerald-400' },
  players_suspect: { label: 'Rumored', icon: EyeOff, color: 'text-amber-600 dark:text-amber-400' },
};

/**
 * One revealed entity, as players see it (shared by the public player page and
 * the GM's in-app Player View preview).
 * @param {{ entity: any, meta?: {icon?: any, accent?: string, bg?: string}, onOpen: (e: any) => void }} props
 */
export default function RevealedCard({ entity, meta = {}, onOpen }) {
  const Icon = meta.icon || Eye;
  const vis = VISIBILITY_LABELS[entity.visibility];
  const VisIcon = vis?.icon;
  return (
    <button
      type="button"
      onClick={() => onOpen(entity)}
      className="group text-left flex gap-3 p-3 rounded-sm border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:border-zinc-900 dark:hover:border-zinc-500 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
    >
      <div className={cn('w-9 h-9 rounded-sm flex items-center justify-center flex-shrink-0', meta.bg)}>
        <Icon className={cn('w-4 h-4', meta.accent)} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 mb-0.5">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">{entity.name}</p>
          {vis && VisIcon && (
            <span className={cn('flex items-center gap-0.5 text-[10px] font-medium flex-shrink-0', vis.color)}>
              <VisIcon className="w-2.5 h-2.5" /> {vis.label}
            </span>
          )}
        </div>
        {entity.summary && <p className="text-xs text-zinc-500 line-clamp-2 leading-snug">{entity.summary}</p>}
      </div>
    </button>
  );
}
