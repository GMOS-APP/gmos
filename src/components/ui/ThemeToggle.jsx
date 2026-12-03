import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { D20Head } from '@/components/mascot/D20';

export default function ThemeToggle({ className }) {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [swapped, setSwapped] = useState(false);

  const toggle = () => {
    setSwapped(true);
    setTimeout(() => setSwapped(false), 500);
    const next = !isDark;
    setIsDark(next);
    localStorage.setItem('theme', next ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', next);
    document.body.style.background = '';
  };

  return (
    <button
      onClick={toggle}
      data-tray-anim="theme"
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={cn(
        "relative p-1.5 rounded-md text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors",
        className
      )}
    >
      {/* D20 is awake in light mode and dozes off in dark mode. Keyed so the new
          face remounts and spins in (only after a click). */}
      <D20Head
        key={isDark ? 'sleep' : 'awake'}
        face={isDark ? 'sleep' : 'happy'}
        size={18}
        className={cn(swapped && 'tray-swap')}
      />
      {isDark && <span aria-hidden className="absolute -top-0.5 right-0 text-[8px] leading-none font-bold text-amber-500 d20-zz">z</span>}
    </button>
  );
}
