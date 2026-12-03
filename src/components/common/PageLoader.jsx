import React, { useEffect, useState } from 'react';
import { D20Head } from '@/components/mascot/D20';

// Suspense fallback for lazy-loaded pages: D20's thinking face stands in for a
// spinner. The line of text only appears if the wait passes ~600ms, so quick
// loads don't flash words.
export default function PageLoader() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 600);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="h-full min-h-[200px] w-full flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <D20Head face="thinking" size={48} />
      <span className={`text-[11px] uppercase tracking-widest text-zinc-500 transition-opacity duration-300 ${slow ? 'opacity-100' : 'opacity-0'}`}>
        Rolling for initiative…
      </span>
    </div>
  );
}
