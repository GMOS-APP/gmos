import React, { useEffect } from 'react';
// @ts-ignore -- virtual module provided by vite-plugin-pwa at build time
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RefreshCw, X } from 'lucide-react';

const HOUR = 60 * 60 * 1000;

/**
 * Registers the service worker and, when a new version of GM/OS has been
 * downloaded, offers a reload instead of forcing one. A forced reload could
 * throw away unsaved notes mid-session; the new version waits until the GM
 * clicks Reload (or opens GM/OS fresh, which always fetches the latest page).
 */
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Long-lived tabs: look for a new version hourly and whenever the tab
      // comes back into view.
      setInterval(() => registration.update().catch(() => {}), HOUR);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    },
  });

  // Escape dismisses it, like other notices.
  useEffect(() => {
    if (!needRefresh) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setNeedRefresh(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [needRefresh, setNeedRefresh]);

  if (!needRefresh) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed z-[300] bottom-4 left-4 right-4 sm:right-auto sm:max-w-sm flex items-center gap-3 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg px-4 py-3 text-sm text-zinc-800 dark:text-zinc-200"
    >
      <span className="flex-1">GM/OS has been updated. Reload to get the latest version.</span>
      <button
        type="button"
        onClick={() => updateServiceWorker(true)}
        className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs px-3 py-1.5"
      >
        <RefreshCw className="w-3.5 h-3.5" /> Reload
      </button>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        aria-label="Remind me later"
        title="Later"
        className="p-1 rounded text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
