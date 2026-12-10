import React from 'react';
import { Link } from 'react-router-dom';
import { MoreHorizontal, Trash2, Download, Lock } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';
import * as menuUI from '@/components/ui/dropdown-menu';

// shadcn primitives are untyped JS; any-typed aliases keep the typecheck ratchet flat.
const { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } = /** @type {any} */ (menuUI);

/**
 * One campaign on the welcome screen (moved unchanged from CampaignList).
 * @param {{ c: any, exporting: boolean, onExport: (e: any, c: any) => void, onDelete: (id: string) => void, readOnly?: boolean }} props
 */
export default function CampaignCard({ c, exporting, onExport, onDelete, readOnly = false }) {
  return (
    <Link
      to={createPageUrl('CampaignDashboard') + `?id=${c.id}`}
      className="group relative block p-4 sm:p-5 rounded-xl bg-white dark:bg-zinc-900/50 border border-zinc-200 dark:border-zinc-800/50 hover:border-zinc-300 dark:hover:border-amber-900/40 hover:bg-zinc-50 dark:hover:bg-zinc-900/70 dark:shadow-[inset_0_1px_0_hsl(0_0%_100%_/_0.04)] transition-all"
    >
      {/* Card menu */}
      <div className="absolute top-3 right-3" onClick={(e) => e.preventDefault()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-700 dark:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors">
              <MoreHorizontal className="w-4 h-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800">
            <DropdownMenuItem
              onClick={(e) => onExport(e, c)}
              disabled={exporting}
              className="text-zinc-700 dark:text-zinc-300 focus:text-zinc-900 dark:focus:text-zinc-100"
            >
              <Download className="w-3.5 h-3.5 mr-2" />
              {exporting ? 'Exporting…' : 'Export Backup'}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                if (window.confirm(`Delete "${c.name}"? This permanently removes the campaign and can't be undone.`)) {
                  onDelete(c.id);
                }
              }}
              className="text-red-600 dark:text-red-400 focus:text-red-600 dark:focus:text-red-400"
            >
              <Trash2 className="w-3.5 h-3.5 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Title + demo badge */}
      <div className="pr-8 mb-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors leading-snug">
            {c.name}
          </h3>
          {c.is_demo && (
            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-500 border border-zinc-300 dark:border-zinc-700 shrink-0">
              Demo
            </span>
          )}
          {readOnly && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/40 shrink-0">
              <Lock className="w-2.5 h-2.5" aria-hidden="true" />
              Read-only
            </span>
          )}
        </div>
      </div>

      {/* Setting / background snippet */}
      {(c.setting || c.background || c.description) && (
        <p className="text-xs text-zinc-500 dark:text-zinc-500 line-clamp-2 mb-3 leading-relaxed">
          {c.setting || c.background || c.description}
        </p>
      )}

      {/* Meta row */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-600 mt-auto">
        <span>Session #{c.current_session_number || 0}</span>
        <span className="w-1 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700 shrink-0" />
        <span className={cn(
          "flex items-center gap-1 capitalize",
          c.status === 'active' || !c.status ? 'text-emerald-600 dark:text-emerald-500' :
          c.status === 'paused' ? 'text-amber-600 dark:text-amber-500' :
          'text-zinc-500 dark:text-zinc-600'
        )}>
          <span className={cn(
            "w-1.5 h-1.5 rounded-full inline-block shrink-0",
            c.status === 'active' || !c.status ? 'bg-emerald-500' :
            c.status === 'paused' ? 'bg-amber-500' : 'bg-zinc-400'
          )} />
          {c.status || 'active'}
        </span>
      </div>
    </Link>
  );
}
