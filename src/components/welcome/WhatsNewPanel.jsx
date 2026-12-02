import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Changelog } from '@/api/entities';
import Panel from './Panel';

/** The latest releases from the changelog; "See all" opens the What's new dialog. */
export default function WhatsNewPanel() {
  // Same query (and cache) as ChangelogDialog.
  const { data: releases = [] } = useQuery({
    queryKey: ['changelog'],
    queryFn: () => Changelog.filter({ published: true }, '-version', 30),
    staleTime: 300000,
  });
  if (!releases.length) return null;

  return (
    <Panel
      title="What’s new"
      action={(
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('gmos:open-changelog'))}
          className="text-xs text-amber-600 dark:text-amber-400 hover:underline">
          See all
        </button>
      )}
    >
      <ul className="space-y-3">
        {releases.slice(0, 3).map((r) => (
          <li key={r.version}>
            <p className="text-[11px] font-mono text-zinc-500">{r.date}</p>
            <p className="text-sm text-zinc-800 dark:text-zinc-200 leading-snug line-clamp-2">{r.entries?.[0]?.text}</p>
            {r.entries?.length > 1 && (
              <p className="text-xs text-zinc-500">+{r.entries.length - 1} more</p>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
