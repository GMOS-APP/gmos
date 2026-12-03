import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Changelog } from '@/api/entities';

const STORAGE_KEY = 'gmos_changelog_version';

const TYPE_STYLES = {
  new:      'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30',
  improved: 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border border-blue-500/30',
  fixed:    'bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30',
};

const TYPE_LABELS = {
  new:      'New',
  improved: 'Improved',
  fixed:    'Fixed',
};

export default function ChangelogDialog() {
  const [open, setOpen] = useState(false);
  const [unseenVersions, setUnseenVersions] = useState([]);

  const { data: releases = [] } = useQuery({
    queryKey: ['changelog'],
    queryFn: () => Changelog.filter({ published: true }, '-version', 30),
    staleTime: 300000,
  });
  const currentVersion = releases[0]?.version;

  useEffect(() => {
    if (!releases.length) return;
    let lastSeen = null;
    try { lastSeen = localStorage.getItem(STORAGE_KEY); } catch { /* ignore */ }
    if (lastSeen === currentVersion) return;
    // First visit on this browser: nothing is "new" yet, so mark it all seen without
    // a pop-up (the home screen's What's new panel still lists recent releases).
    if (!lastSeen) {
      try { localStorage.setItem(STORAGE_KEY, currentVersion); } catch { /* ignore */ }
      return;
    }
    const unseen = releases.filter((r) => r.version > lastSeen);
    if (unseen.length > 0) { setUnseenVersions(unseen); setOpen(true); }
  }, [releases, currentVersion]);

  // Other screens (the welcome screen's "See all") can open the full history.
  useEffect(() => {
    const onOpen = () => {
      if (!releases.length) return;
      setUnseenVersions(releases.slice(0, 10));
      setOpen(true);
    };
    window.addEventListener('gmos:open-changelog', onOpen);
    return () => window.removeEventListener('gmos:open-changelog', onOpen);
  }, [releases]);

  const dismiss = () => {
    try { localStorage.setItem(STORAGE_KEY, currentVersion); } catch { /* ignore */ }
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) dismiss(); }}>
      <DialogContent className="max-w-md bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {"What's new"}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="max-h-[60vh] pr-1">
          <div className="space-y-6 pb-1">
            {unseenVersions.map((release) => (
              <div key={release.version}>
                <div className="flex items-baseline gap-2 mb-3">
                  <span className="text-xs font-mono text-zinc-500">{release.date}</span>
                </div>
                <ul className="space-y-2">
                  {release.entries.map((entry, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${TYPE_STYLES[entry.type]}`}>
                        {TYPE_LABELS[entry.type]}
                      </span>
                      <span className="text-sm text-zinc-700 dark:text-zinc-300 leading-snug">{entry.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </ScrollArea>

        <div className="flex justify-end pt-1">
          <Button onClick={dismiss} className="bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold">
            Got it
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
