import React, { useEffect, useState, Suspense, lazy } from 'react';
import { applySavedRetro, isRetroSaved, setRetro } from '@/lib/retroTheme';
import './retro98.css';
import './retro98-elements.css';

// Loaded on demand: the minigame (and confetti) isn't needed until it's opened.
const DeepDelve = lazy(() => import('./DeepDelve'));

// Re-apply the hidden retro theme before the first paint of the app.
applySavedRetro();

const BOOT_MS = 1700;
const BLOCKS = 18;

// A short, skippable "starting up" splash shown when GM/OS 98 is switched on.
function RetroBoot({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, BOOT_MS);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <div className="r98-boot" role="status" aria-label="Starting GM/OS 98" onClick={onDone}>
      <div className="r98-boot-card">
        <div className="r98-boot-title">GM/OS 98</div>
        <div className="r98-boot-body">
          <div className="r98-boot-mark">GM<span>/</span>OS 98</div>
          <div style={{ marginTop: 6, fontSize: 12 }}>Starting up… rolling initiative for your desktop.</div>
          <div className="r98-boot-bar" aria-hidden>
            {Array.from({ length: BLOCKS }, (_, i) => (
              <i key={i} style={{ animationDelay: `${(i * (BOOT_MS - 300)) / BLOCKS}ms` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Listens for the global easter-egg event (dispatched by the command palette's
// hidden commands) and renders the matching surprise. Mounted once, app-wide.
//  - 'delve' → the Deep Delve minigame overlay
//  - 'retro' → toggles the GM/OS 98 theme (with a boot splash when turning on)
export default function EasterEggHost() {
  const [open, setOpen] = useState(false);
  const [booting, setBooting] = useState(false);

  useEffect(() => {
    const onEgg = (e) => {
      const what = e.detail || 'delve';
      if (what === 'delve') setOpen(true);
      if (what === 'retro') {
        const next = !isRetroSaved();
        setRetro(next);
        if (next) setBooting(true);
      }
    };
    window.addEventListener('gmos:easter-egg', onEgg);
    return () => window.removeEventListener('gmos:easter-egg', onEgg);
  }, []);

  return (
    <>
      {open && (
        <Suspense fallback={null}>
          <DeepDelve onClose={() => setOpen(false)} />
        </Suspense>
      )}
      {booting && <RetroBoot onDone={() => setBooting(false)} />}
    </>
  );
}
