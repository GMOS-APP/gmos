import React from 'react';
import { cn } from '@/lib/utils';
import './d20.css';

// The mascot's d20 (from the 404 art). Single source for the die drawing, like
// D20.jsx for the robot. `rolling` tumbles it (blank faces, no number) while
// something is in progress (Ask D20 thinking). Reduced motion: it stays still.

/** @param {{ value?: string|number, rolling?: boolean, size?: number, className?: string, title?: string }} props */
export default function Die({ value = '', rolling = false, size, className, title }) {
  const shown = rolling ? '' : String(value);
  return (
    <span
      className={cn('d20 inline-block', rolling && 'd20-die-tumble', className)}
      style={size ? { width: size, height: size } : undefined}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <svg viewBox="0 0 64 64" className="w-full h-full block overflow-visible">
        <path d="M32 3 L57.11 17.5 L57.11 46.5 L32 61 L6.89 46.5 L6.89 17.5 Z" fill="var(--d20-signal)" stroke="var(--d20-ink)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M32 17.5 L46 40.4 L18 40.4 Z M32 17.5 L32 3 M32 17.5 L57.11 17.5 M32 17.5 L6.89 17.5 M46 40.4 L57.11 46.5 M46 40.4 L32 61 M18 40.4 L6.89 46.5 M18 40.4 L32 61" fill="none" stroke="var(--d20-ink)" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
        {shown && (
          <text x="32" y="36" textAnchor="middle" dominantBaseline="middle" fontFamily="Archivo, sans-serif" fontWeight="850" fontSize={shown.length > 1 ? 15 : 18} fill="var(--d20-ink)">{shown}</text>
        )}
      </svg>
    </span>
  );
}
