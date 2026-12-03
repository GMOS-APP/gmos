import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import D20 from '@/components/mascot/D20';
import BetaBadge from '@/components/common/BetaBadge';

// 404 — "Natural 1." The page failed its perception check. Roll the d20 to look
// for it (it's never found; a natural 20 at least finds the way home).
function verdict(roll, rolling, tries) {
  if (rolling) return { a: 'Rolling', b: '…', msg: 'D20 is searching the archives. Fingers crossed. D20 has no fingers.' };
  if (roll === 20) return { a: 'Natural', b: '20!', msg: 'Critical success. The page is still gone, but D20 found the way home.' };
  if (roll === 1) {
    return { a: 'Natural', b: '1.', msg: tries > 0 ? 'Another natural 1. D20 is starting to take this personally.' : "This page wandered off the map. D20 checked twice. It isn't here." };
  }
  return { a: 'Rolled', b: `${roll}.`, msg: roll >= 15 ? 'So close. D20 can almost smell the page from here. Roll again.' : 'Not enough. The page stays hidden. Try again, or take the safe road home.' };
}

function Die({ value }) {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden>
      <path d="M32 3 L57.11 17.5 L57.11 46.5 L32 61 L6.89 46.5 L6.89 17.5 Z" fill="#ff4d1c" stroke="#161512" strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 17.5 L46 40.4 L18 40.4 Z M32 17.5 L32 3 M32 17.5 L57.11 17.5 M32 17.5 L6.89 17.5 M46 40.4 L57.11 46.5 M46 40.4 L32 61 M18 40.4 L6.89 46.5 M18 40.4 L32 61" fill="none" stroke="#161512" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
      {value && (
        <text x="32" y="36" textAnchor="middle" dominantBaseline="middle" fontFamily="Archivo, sans-serif" fontWeight="850" fontSize={value.length > 1 ? 15 : 18} fill="#161512">{value}</text>
      )}
    </svg>
  );
}

export default function PageNotFound() {
  const [roll, setRoll] = useState(1);
  const [rolling, setRolling] = useState(false);
  const [tries, setTries] = useState(0);
  const timer = useRef(/** @type {ReturnType<typeof setTimeout> | undefined} */ (undefined));
  useEffect(() => () => clearTimeout(timer.current), []);

  const doRoll = () => {
    if (rolling) return;
    setRolling(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setRoll(1 + Math.floor(Math.random() * 20));
      setTries((t) => t + 1);
      setRolling(false);
    }, 700);
  };

  const v = verdict(roll, rolling, tries);
  const nat20 = !rolling && roll === 20;
  const face = rolling || (roll >= 15 && roll < 20) ? 'thinking' : nat20 ? 'happy' : 'error';
  const home = createPageUrl('CampaignList');

  return (
    <div className="min-h-screen bg-background text-zinc-900 dark:text-zinc-100 flex flex-col">
      <header className="flex items-center px-6 sm:px-10 h-16 border-b border-zinc-300 dark:border-zinc-800">
        <Link to={home} className="text-xl font-black tracking-tight">GM<span className="text-amber-500">/</span>OS</Link>
        <BetaBadge className="ml-2" />
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-6 sm:px-10 py-10 sm:py-16 grid gap-10 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-center">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-zinc-500">Error 404 · this page failed its perception check</p>
          <h1 className="mt-4 font-black uppercase leading-[0.86] tracking-tight [font-stretch:68%] text-[clamp(64px,11vw,160px)]">
            {v.a}<br /><span className="text-amber-500">{v.b}</span>
          </h1>
          <p className="mt-6 text-lg text-zinc-700 dark:text-zinc-300 max-w-md" aria-live="polite">{v.msg}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to={home}
              className="inline-flex items-center h-11 px-5 bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-900 font-bold hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              Back to the table
            </Link>
            <button
              type="button"
              onClick={doRoll}
              disabled={rolling}
              className="h-11 px-5 border border-zinc-900 dark:border-zinc-300 font-bold hover:bg-zinc-900/5 dark:hover:bg-zinc-100/10 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {nat20 ? 'Roll again for fun' : 'Roll to find the page'}
            </button>
            <span className="text-[11px] uppercase tracking-widest text-zinc-500">DC 20 · {tries} {tries === 1 ? 'roll' : 'rolls'}</span>
          </div>
        </div>

        <figure className="m-0">
          <div className="relative mx-auto w-full max-w-[280px] sm:max-w-sm aspect-[4/5] border border-zinc-900 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 flex items-end justify-center pb-6">
            <D20 pose={nat20 ? 'hello' : 'still'} face={face} height={420} className="max-h-[88%] w-auto" />
            <button
              type="button"
              onClick={doRoll}
              disabled={rolling}
              aria-label="Roll the d20"
              className="absolute right-[6%] bottom-[6%] w-[28%] aspect-square focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded-full"
            >
              <span key={tries + (rolling ? 'r' : '')} className={`absolute inset-0 block ${rolling ? 'd20-die-roll' : ''}`}>
                <Die value={rolling ? '' : String(roll)} />
              </span>
            </button>
          </div>
          <figcaption className="mt-3 text-center text-[11px] uppercase tracking-widest text-zinc-500">Fig. 404 · D20, moments after the roll. Click the die.</figcaption>
        </figure>
      </main>
    </div>
  );
}
