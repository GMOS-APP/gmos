import React from 'react';
import { cn } from '@/lib/utils';
import './d20.css';

// D20, the GM/OS mascot: a CRT-headed robot balancing on one wheel, with a d20 on
// its chest. This file is the single source for the art (from the artist's kit);
// never inline the SVG anywhere else. Copy says "D20" and avoids pronouns.
//
// The face is the UI — each expression maps to a product state:
//   happy (success, welcome) · thinking (processing) · loading (sync) · error
//   (failures, 404) · wink (tips, easter eggs) · prompt (ready for input) ·
//   sleep (dark mode) · wow (natural 20)

/** @typedef {'happy'|'thinking'|'loading'|'error'|'wink'|'prompt'|'sleep'|'wow'} D20Face */

// Faces in the head's 64-unit frame (screen: x 11–53, y 13–45).
const STROKE_FACES = {
  happy: ['M19 28 q4 -5 8 0', 'M37 28 q4 -5 8 0', 'M24 36 q8 6 16 0'],
  wink: ['M19 28 q4 -5 8 0', 'M37 26 h8', 'M24 35 q8 6 16 0'],
  error: ['M19 22 l7 7 M26 22 l-7 7', 'M38 22 l7 7 M45 22 l-7 7', 'M24 39 q4 -3 8 0 q4 3 8 0'],
  sleep: ['M19 29 h8', 'M37 29 h8', 'M28 37 h8'],
  wow: ['M19 24 l4 4 l4 -4', 'M37 24 l4 4 l4 -4', 'M27 35 h10 v4 h-10 z'],
};

function Face({ face, sw, animate }) {
  const signal = 'var(--d20-signal)';
  if (face === 'thinking') {
    return (
      <g fill={signal}>
        <rect x="22" y="21" width="4" height="4" />
        <rect x="40" y="21" width="4" height="4" />
        <rect className={animate ? 'd20-dot' : undefined} x="23" y="34" width="4" height="4" />
        <rect className={animate ? 'd20-dot' : undefined} x="30" y="34" width="4" height="4" />
        <rect className={animate ? 'd20-dot' : undefined} x="37" y="34" width="4" height="4" />
      </g>
    );
  }
  if (face === 'loading') {
    return (
      <g>
        <rect x="18" y="26" width="28" height="7" fill="none" stroke={signal} strokeWidth={Math.min(sw, 1.6)} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect
            key={i}
            className={animate ? 'd20-seg' : undefined}
            style={animate ? { animationDelay: `${i * 0.25}s` } : undefined}
            x={19.8 + i * 5.1} y="27.8" width="3.9" height="3.4" fill={signal}
          />
        ))}
      </g>
    );
  }
  if (face === 'prompt') {
    return (
      <g stroke={signal} strokeWidth={sw} fill="none" strokeLinecap="square" strokeLinejoin="miter">
        <path d="M21.5 23.5 l5.5 4.5 l-5.5 4.5" />
        <path className={animate ? 'd20-cursor' : undefined} d="M31 34 h9.5" />
      </g>
    );
  }
  const [a, b, mouth] = STROKE_FACES[face] || STROKE_FACES.happy;
  const blink = animate && (face === 'happy' || face === 'wink');
  return (
    <g stroke={signal} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className={blink ? 'd20-blink' : undefined}>
        <path d={a} />
        <path d={b} />
      </g>
      <path d={mouth} />
    </g>
  );
}

// The 16px mark: arcs become pixel bars (small-size board).
function TinyHead({ face }) {
  const sleepy = face === 'sleep';
  return (
    <>
      <rect className="d20-shell" x="0" y="1" width="16" height="14" rx="3" />
      <rect x="2" y="3" width="12" height="9" rx="1" fill="var(--d20-screen)" />
      <g fill="var(--d20-signal)">
        {sleepy ? (
          <>
            <rect x="3.5" y="6" width="3" height="1" />
            <rect x="9.5" y="6" width="3" height="1" />
            <rect x="6" y="9.2" width="4" height="1" />
          </>
        ) : (
          <>
            <rect x="4" y="5" width="2" height="2" />
            <rect x="10" y="5" width="2" height="2" />
            <rect x="5" y="9" width="6" height="1.5" />
          </>
        )}
      </g>
    </>
  );
}

/**
 * D20's head on its own: loaders, the theme toggle, small marks.
 * @param {{ face?: D20Face, size?: number, animate?: boolean, boot?: boolean,
 *   title?: string, className?: string, style?: React.CSSProperties }} props
 */
export function D20Head({ face = 'happy', size = 64, animate = true, boot = false, title, className, style }) {
  const tiny = size <= 20;
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };
  if (tiny) {
    return (
      <svg viewBox="0 0 16 16" width={size} height={size} className={cn('d20 d20-tiny', className)} style={style} {...a11y}>
        <TinyHead face={face} />
      </svg>
    );
  }
  // Below ~40px the artist thickens the outline and strokes so the face survives.
  const small = size < 40;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn('d20', className)} style={style} {...a11y}>
      <g className={animate && face === 'error' ? 'd20-shake' : undefined}>
        <rect x="4" y="6" width="56" height="50" rx="8" fill="var(--d20-case)" stroke="var(--d20-ink)" strokeWidth={small ? 5 : 3} />
        <rect x="11" y="13" width="42" height="32" rx="3" fill="var(--d20-screen)" />
        {!small && <circle cx="52" cy="50.5" r="1.4" fill="var(--d20-ink)" />}
        <g className={boot && animate ? 'd20-bootface' : undefined}>
          <Face face={face} sw={small ? 4.5 : 3} animate={animate} />
        </g>
        {boot && animate && <rect className="d20-crt" x="11" y="13" width="42" height="32" rx="3" fill="var(--d20-crt)" />}
      </g>
    </svg>
  );
}

const D20_BADGE = (
  <>
    <path d="M152 195 L162.39 201 L162.39 213 L152 219 L141.61 213 L141.61 201 Z" fill="var(--d20-signal)" stroke="var(--d20-ink)" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M152 201 L158 210.6 L146 210.6 Z M152 201 L152 195 M152 201 L162.39 201 M152 201 L141.61 201 M158 210.6 L162.39 213 M158 210.6 L152 219 M146 210.6 L141.61 213 M146 210.6 L152 219" fill="none" stroke="var(--d20-ink)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
  </>
);

/**
 * D20, full body. `pose` sets the arms and motion; `face` overrides the screen.
 * Height is the main size; width follows the 212×360 art.
 * @param {{ pose?: 'idle'|'hello'|'still', face?: D20Face, height?: number,
 *   animate?: boolean, title?: string, className?: string, style?: React.CSSProperties }} props
 */
export default function D20({ pose = 'idle', face, height = 160, animate = true, title, className, style }) {
  const screenFace = face || (pose === 'hello' ? 'wink' : 'happy');
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true };
  const hello = pose === 'hello';
  const metal = 'var(--d20-metal)';
  const joint = 'var(--d20-case)';
  const width = Math.round((height * 212) / 360);
  return (
    <svg viewBox="14 16 212 360" width={width} height={height} className={cn('d20', className)} style={style} {...a11y}>
      <g className={animate && pose === 'idle' ? 'd20-sway' : undefined}>
        <g stroke="var(--d20-ink)" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
          {/* cable */}
          <path d="M56 116 C22 128 24 180 64 188" fill="none" strokeWidth="12" />
          <path d="M56 116 C22 128 24 180 64 188" fill="none" stroke={metal} strokeWidth="5" />
          {/* left arm */}
          <path d="M66 186 L52 228 L50 266" fill="none" strokeWidth="15" />
          <path d="M66 186 L52 228 L50 266" fill="none" stroke={metal} strokeWidth="7" />
          <circle cx="52" cy="228" r="8" fill={joint} />
          <path d="M39 266 q11 20 22 0" fill="none" strokeWidth="6" />
          {/* right arm: down, or raised and waving */}
          {hello ? (
            <>
              <path d="M174 186 L192 158" fill="none" strokeWidth="15" />
              <path d="M174 186 L192 158" fill="none" stroke={metal} strokeWidth="7" />
              <g className={animate ? 'd20-wave' : undefined}>
                <path d="M192 158 L198 120" fill="none" strokeWidth="15" />
                <path d="M192 158 L198 120" fill="none" stroke={metal} strokeWidth="7" />
                <path d="M186 120 q12 -20 24 0" fill="none" strokeWidth="6" />
              </g>
              <circle cx="192" cy="158" r="8" fill={joint} />
            </>
          ) : (
            <>
              <path d="M174 186 L188 228 L190 266" fill="none" strokeWidth="15" />
              <path d="M174 186 L188 228 L190 266" fill="none" stroke={metal} strokeWidth="7" />
              <circle cx="188" cy="228" r="8" fill={joint} />
              <path d="M179 266 q11 20 22 0" fill="none" strokeWidth="6" />
            </>
          )}
          {/* wheel */}
          <rect x="101" y="284" width="38" height="84" rx="19" fill="var(--d20-tread)" />
          <path d="M107 300 h26 M104 318 h32 M104 336 h32 M107 354 h26" fill="none" stroke="var(--d20-tread-line)" strokeWidth="3" />
          {/* legs and hips */}
          <path d="M95 266 V326" fill="none" strokeWidth="13" />
          <path d="M95 266 V326" fill="none" stroke={metal} strokeWidth="6" />
          <path d="M145 266 V326" fill="none" strokeWidth="13" />
          <path d="M145 266 V326" fill="none" stroke={metal} strokeWidth="6" />
          <circle cx="95" cy="326" r="8" fill={joint} />
          <circle cx="145" cy="326" r="8" fill={joint} />
          <rect x="86" y="244" width="68" height="32" rx="10" fill={metal} />
          {/* torso, neck, head */}
          <path d="M58 168 H182 L174 254 H66 Z" fill="var(--d20-case)" />
          <rect x="106" y="148" width="28" height="22" fill={metal} />
          <rect x="46" y="26" width="148" height="126" rx="13" fill="var(--d20-case)" />
          <rect x="62" y="42" width="116" height="88" rx="6" fill="var(--d20-screen)" />
          {/* chest vents */}
          <path d="M80 194 h40 M80 207 h40 M80 220 h40" />
        </g>
        {D20_BADGE}
        {/* The screen reuses the head's 64-unit face art. */}
        <svg x="62" y="42" width="116" height="88" viewBox="11 13 42 32" overflow="visible">
          <Face face={screenFace} sw={1.9} animate={animate} />
        </svg>
      </g>
    </svg>
  );
}
