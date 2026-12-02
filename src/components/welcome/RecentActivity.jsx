import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, StickyNote } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { getEntityColors, getEntityTypeLabel } from '@/lib/entityColors';
import { relativeTime } from '@/lib/welcome';
import { cn } from '@/lib/utils';
import Panel from './Panel';

function describe(item) {
  const { kind, row, campaignId } = item;
  if (kind === 'entity') {
    const meta = getEntityColors(row.entity_type);
    return {
      to: createPageUrl('EntityDetail') + `?id=${row.id}&campaign_id=${campaignId}`,
      Icon: meta.Icon, iconClass: meta.text,
      title: row.name || 'Untitled', type: getEntityTypeLabel(row.entity_type),
    };
  }
  if (kind === 'session') {
    return {
      to: createPageUrl('SessionPage') + `?id=${campaignId}&session_id=${row.id}`,
      Icon: CalendarDays, iconClass: 'text-amber-600 dark:text-amber-400',
      title: `Session ${row.session_number ?? ''}${row.title ? ` · ${row.title}` : ''}`, type: 'Session',
    };
  }
  return {
    to: createPageUrl('CampaignNotes') + `?campaign_id=${campaignId}`,
    Icon: StickyNote, iconClass: 'text-zinc-500',
    title: (row.content || '').replace(/\s+/g, ' ').trim() || 'Note', type: 'Note',
  };
}

/**
 * Newest edits across every campaign.
 * @param {{ items: Array<any>, loading?: boolean }} props
 */
export default function RecentActivity({ items, loading = false }) {
  const now = new Date();
  return (
    <Panel title="Recent activity">
      {loading ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-7 rounded-sm bg-zinc-100 dark:bg-zinc-800/60 animate-pulse" />)}</div>
      ) : items.length === 0 ? (
        <p className="text-sm text-zinc-500">Nothing here yet — your latest edits will show up here.</p>
      ) : (
        <ul className="-my-1">
          {items.map((item) => {
            const d = describe(item);
            return (
              <li key={`${item.kind}-${item.id}`}>
                <Link to={d.to} className="group flex items-center gap-3 py-1.5 -mx-2 px-2 rounded-sm hover:bg-zinc-100 dark:hover:bg-zinc-800/60 transition-colors">
                  <d.Icon className={cn('w-4 h-4 shrink-0', d.iconClass)} />
                  <span className="min-w-0 flex-1 truncate text-sm text-zinc-800 dark:text-zinc-200 group-hover:text-zinc-950 dark:group-hover:text-white">
                    {d.title}
                  </span>
                  <span className="hidden sm:inline shrink-0 text-xs text-zinc-500 truncate max-w-[10rem]">
                    {d.type} · {item.campaign?.name}
                  </span>
                  <span className="shrink-0 w-16 text-right text-xs text-zinc-400 tabular-nums">{relativeTime(item.at, now)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
