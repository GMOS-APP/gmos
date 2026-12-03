import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { D20Head } from './D20';

// Natural 20: D20 pops in with the wow face and a burst of orange confetti for
// about a second, then leaves on its own. It never takes clicks (pointer-events:
// none), so it can't get in the way mid-session. Reduced motion: a static fade.
const CONFETTI = [
  [-120, -70, 200, 'var(--d20-signal)'], [-80, -120, -140, 'var(--d20-ink)'], [-30, -140, 90, 'var(--d20-signal)'],
  [40, -130, -60, 'var(--d20-signal)'], [95, -105, 160, 'var(--d20-ink)'], [130, -40, -200, 'var(--d20-signal)'],
  [-140, 10, 120, 'var(--d20-signal)'], [120, 40, 70, 'var(--d20-signal)'], [-60, 60, -90, 'var(--d20-ink)'], [70, 80, 140, 'var(--d20-signal)'],
];

/** @param {{ onDone: () => void }} props */
export default function CritBurst({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 1450);
    return () => clearTimeout(t);
  }, [onDone]);

  return createPortal(
    <div className="d20 d20-crit flex flex-col items-center" role="status" aria-live="polite">
      {CONFETTI.map(([dx, dy, rot, color], i) => (
        <span
          key={i}
          className="d20-confetti"
          style={/** @type {any} */ ({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--rot': `${rot}deg`, background: color, animationDelay: `${(i % 3) * 40}ms` })}
        />
      ))}
      <D20Head face="wow" size={120} />
      <span className="mt-1 font-black uppercase tracking-tight text-3xl text-amber-500 [font-stretch:75%] drop-shadow-sm">Critical!</span>
      <span className="sr-only">Natural 20</span>
    </div>,
    document.body,
  );
}
