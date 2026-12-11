import React, { useState, useEffect } from 'react';
import { useIsFetching, useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { LayoutGrid, Search, HelpCircle, AppWindow, X } from 'lucide-react';
import { Session } from '@/api/entities';
import AccountMenu, { PlusPill } from '@/components/layout/AccountMenu';
import { createPageUrl } from '@/utils';
import { useWindowManager, titleOf, iconOf } from '@/lib/WindowManager';
import { useWindowMode, setWindowModeEnabled } from '@/lib/useWindowMode';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog';
import TrayAudioPlayer from '@/components/layout/TrayAudioPlayer';
import TrayNotifications from '@/components/layout/TrayNotifications';
import TrayTools from '@/components/layout/TrayTools';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { D20Head } from '@/components/mascot/D20';
import { useD20Availability } from '@/lib/useD20';
import BetaBadge from '@/components/common/BetaBadge';
import { MOD_LABEL } from '@/lib/useHotkeys';
import { cn } from '@/lib/utils';
import { sessionMode, modeTargetSession } from '@/lib/sessionMode';

// System "modes" GM/OS can be in, worked out from the sessions (see lib/sessionMode).
const MODES = {
  prep: { label: 'PREP', dot: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' },
  session: { label: 'RUN', dot: 'bg-emerald-500 animate-pulse', text: 'text-emerald-600 dark:text-emerald-400' },
  debrief: { label: 'DEBRIEF', dot: 'bg-sky-500', text: 'text-sky-600 dark:text-sky-400' },
};

// Full-width OS taskbar: Start button, system state, breadcrumbs, and a
// clustered system tray (search, live activity, theme, clock).
export default function Taskbar({ campaign, currentPageName, startActive, onStart, onSearch }) {
  const fetching = useIsFetching();
  const navigate = useNavigate();
  const wm = useWindowManager();
  const windowModeOn = useWindowMode();
  const [now, setNow] = useState(() => new Date());
  const [explainerOpen, setExplainerOpen] = useState(false);

  // Toggle window mode; the very first time, pop a one-off explainer so people
  // know what just changed.
  const toggleWindowMode = () => {
    setWindowModeEnabled(!windowModeOn);
    try {
      if (localStorage.getItem('gmos_window_mode_explained') !== 'true') {
        localStorage.setItem('gmos_window_mode_explained', 'true');
        setExplainerOpen(true);
      }
    } catch { /* ignore */ }
  };

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Shares the command palette's cache (same queryKey), so no extra fetch.
  const { data: sessions = [] } = useQuery({
    queryKey: ['global-search-sessions', campaign?.id],
    queryFn: () => Session.filter({ campaign_id: campaign?.id }, '-session_number', 100),
    enabled: !!campaign?.id,
    staleTime: 30000,
  });

  const modeKey = sessionMode(campaign?.active_mode, sessions);
  const mode = MODES[modeKey];
  const time = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // Open windows through the manager when present; fall back to routing.
  const open = (url) => { if (wm) wm.openWindow(url); else navigate(url); };
  const { available: d20 } = useD20Availability();

  // Jump to the session that matches the mode: live, awaiting debrief, or next planned.
  const goToSession = () => {
    if (!campaign?.id) return;
    const target = modeTargetSession(modeKey, sessions);
    if (target) {
      open(createPageUrl('SessionPage') + `?id=${campaign.id}&session_id=${target.id}`);
    } else {
      open(createPageUrl('SessionBrowser') + `?campaign_id=${campaign.id}`);
    }
  };

  return (
    <header className="gm-taskbar flex items-center gap-1.5 sm:gap-2 h-12 sm:h-10 px-1.5 sm:px-2 border-b-[1.5px] border-zinc-950 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-950 flex-shrink-0 z-30 select-none">
      <button
        data-start-button
        data-tour="start"
        onClick={onStart}
        aria-label="Toggle menu"
        title="Toggle menu"
        className={cn(
          'flex items-center gap-1.5 h-10 sm:h-7 px-2.5 rounded-md text-[15px] font-extrabold tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
          startActive
            ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950'
            : 'text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'
        )}
      >
        <LayoutGrid className="w-4 h-4 text-amber-500" />
        {/* Phones: icon only, so the tray fits on a 320px screen. */}
        <span className="hidden sm:inline">GM<span className="text-amber-500">/</span>OS</span>
      </button>
      <BetaBadge className="hidden sm:inline-flex flex-shrink-0" />

      <button
        data-tour="mode"
        onClick={goToSession}
        title={modeKey === 'session' ? 'Session in progress — open it' : modeKey === 'debrief' ? 'Debrief the last session' : 'Prepping — open the next session'}
        className={cn(
          'flex items-center justify-center gap-1.5 h-9 sm:h-7 min-w-[32px] sm:min-w-0 px-1.5 rounded-md font-mono text-[11px] flex-shrink-0 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
          mode.text
        )}
      >
        <span className={cn('w-1.5 h-1.5 rounded-full', mode.dot)} />
        {/* The label fits from 360px (checked with DEBRIEF, the longest, and every tray button);
            narrower phones show the dot only. */}
        <span className="sr-only min-[360px]:not-sr-only">{mode.label}</span>
      </button>

      {wm
        ? <WindowStrip wm={wm} />
        : <span className="hidden sm:block flex-1 min-w-0 px-1 text-sm font-semibold text-zinc-700 dark:text-zinc-300 truncate">{titleOf(`/${currentPageName}`)}</span>}

      {/* System tray */}
      <div data-tour="tray" className="ml-auto flex items-center gap-0.5 pl-1 pr-1 rounded-sm border border-zinc-950/80 dark:border-zinc-700 bg-white dark:bg-zinc-900">
        <button
          data-tour="search"
          onClick={onSearch}
          title={`Search (${MOD_LABEL}K)`}
          aria-label="Search"
          data-tray-anim="search"
          className="h-10 w-9 sm:h-7 sm:w-7 flex items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
        >
          <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
        </button>
        <button
          onClick={() => open(createPageUrl('Help'))}
          title="Manual"
          aria-label="Manual"
          data-tray-anim="help"
          className="hidden h-10 w-9 sm:h-7 sm:w-7 sm:flex items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
        >
          <HelpCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
        </button>
        {d20 && campaign?.id && (
          <button
            onClick={() => open(`${createPageUrl('AskD20')}?campaign_id=${campaign.id}`)}
            title="Ask D20, your co-GM"
            aria-label="Ask D20"
            data-tray-anim="pop"
            className="h-10 w-9 sm:h-7 sm:w-7 flex items-center justify-center rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50"
          >
            <D20Head face="prompt" size={22} animate={false} className="sm:-m-0.5" />
          </button>
        )}
        <button
          onClick={toggleWindowMode}
          title={windowModeOn ? 'Window mode: on (click for full-screen pages)' : 'Window mode: off (click for floating windows)'}
          aria-label="Toggle desktop window mode"
          data-tray-anim="pop"
          aria-pressed={windowModeOn}
          className={cn(
            'hidden md:flex h-7 w-7 items-center justify-center rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/50',
            windowModeOn
              ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950'
              : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-700 dark:hover:text-zinc-300'
          )}
        >
          <AppWindow className="w-3.5 h-3.5" />
        </button>
        {/* Phones get one Tools button (a bottom sheet; TrayTools switches at md).
            Audio, theme and the clock are desktop-only; Manual and the theme
            toggle are in the menu drawer on phones. */}
        <span className="flex items-center"><TrayTools campaignId={campaign?.id} /></span>
        <span className="hidden md:block w-px h-4 bg-zinc-200 dark:bg-zinc-800 mx-0.5" />
        <span className="hidden md:flex items-center"><TrayAudioPlayer /></span>
        <TrayNotifications />
        {fetching > 0 && (
          <span className="hidden md:flex items-center gap-1 px-1.5 text-[10px] font-mono text-zinc-400 dark:text-zinc-600">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            sync
          </span>
        )}
        <ThemeToggle className="hidden md:flex h-7 w-7 items-center justify-center" />
        <span
          title={now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          className="hidden md:inline px-2 font-mono text-[11px] tabular-nums text-zinc-600 dark:text-zinc-400 cursor-default"
        >
          {time.split(':').map((part, i) => (
            <React.Fragment key={i}>{i > 0 && <span className="tray-colon">:</span>}{part}</React.Fragment>
          ))}
        </span>
      </div>
      <PlusPill source="taskbar" className="hidden sm:inline-flex flex-shrink-0" />
      <AccountMenu compact className="flex-shrink-0" />

      <Dialog open={explainerOpen} onOpenChange={setExplainerOpen}>
        <DialogContent className="sm:max-w-md dark:bg-zinc-900 dark:border-zinc-800">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
              <AppWindow className="w-5 h-5 text-amber-500" />
              {windowModeOn ? 'Window mode is on' : 'Window mode is off'}
            </DialogTitle>
            <DialogDescription className="text-zinc-500 dark:text-zinc-400">
              GM/OS works like a desktop operating system.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
            <p>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">Window mode on</span> — each
              page opens as a draggable, resizable window you can tile and stack, with your layout remembered per campaign.
            </p>
            <p>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">Window mode off</span> — pages
              open full-screen, one at a time, with plain back-and-forth navigation.
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-500">
              Toggle it any time from this <AppWindow className="inline w-3.5 h-3.5 align-text-bottom" /> tray
              button or from Settings → Preferences. The choice is remembered on this device.
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}

// Window buttons living in the top bar: one per open window. Click to
// focus/restore, click the active one to minimize, × to close.
function WindowStrip({ wm }) {
  if (!wm || !wm.windows.length) return <div className="flex-1 min-w-0" />;
  return (
    <div className="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto pl-1" style={{ scrollbarWidth: 'none' }}>
      {wm.windows.map((w) => {
        const active = wm.focusedId === w.id && !w.minimized;
        const AppIcon = iconOf(w.url);
        return (
          <button
            key={w.id}
            onClick={() => (active ? wm.minimizeWindow(w.id) : wm.focusWindow(w.id))}
            title={titleOf(w.url)}
            data-active={active}
            className={cn(
              'gm-taskbtn group relative flex items-center gap-1.5 h-9 sm:h-7 px-2 rounded-sm text-[11px] font-medium whitespace-nowrap transition-colors max-w-[160px] flex-shrink-0',
              // Active window = ink block, like the focused title bar and sidebar item.
              active
                ? 'bg-zinc-950 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950'
                : w.minimized
                  ? 'text-zinc-400 dark:text-zinc-600 hover:bg-zinc-200 dark:hover:bg-zinc-800/60'
                  : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800/60'
            )}
          >
            <AppIcon className={cn('w-3.5 h-3.5 shrink-0', active ? 'text-amber-500' : w.minimized ? 'text-zinc-400 dark:text-zinc-700' : 'text-zinc-500 dark:text-zinc-500')} />
            <span className="truncate">{titleOf(w.url)}</span>
            {/* running indicator, OS-dock style */}
            <span className={cn('absolute left-1/2 -translate-x-1/2 bottom-0 h-0.5 rounded-full transition-all',
              active ? 'w-4 bg-amber-500' : w.minimized ? 'w-0' : 'w-1.5 bg-zinc-400 dark:bg-zinc-600')} />
            {/* Close: a real 18px hit target (was a bare "×" glyph). Faint until the
                button is hovered or active, then full strength; red on hover. */}
            <span
              role="button"
              tabIndex={-1}
              aria-label={`Close ${titleOf(w.url)}`}
              title="Close"
              onClick={(e) => { e.stopPropagation(); wm.closeWindow(w.id); }}
              className={cn(
                'ml-0.5 -mr-1 inline-flex items-center justify-center w-[18px] h-[18px] rounded-sm transition-colors',
                'hover:bg-red-500 hover:text-white',
                active ? 'opacity-80 hover:opacity-100' : 'opacity-40 group-hover:opacity-100',
              )}
            >
              <X className="w-3 h-3" strokeWidth={2.5} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
