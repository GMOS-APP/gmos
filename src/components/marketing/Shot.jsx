import React from 'react';

/**
 * Product screenshots for the marketing pages, served from public/marketing/.
 * Each has a light capture and, when `dark` is set, a dark-theme capture of the
 * same view that swaps in with the site theme. All come from the staged
 * showcase campaign, so they never show a real user's data.
 */
export const SHOTS = {
  workspace: { w: 1568, h: 744, dark: true, alt: 'The GM/OS desktop: a taskbar across the top, the campaign sidebar, and the Session, Relationship Map and Dashboard windows open and overlapping' },
  'session-prep': { w: 1568, h: 744, dark: true, alt: 'Session prep for "Under the Ninth Bell": the recap and a strong-start intro, filled in' },
  'relationship-map': { w: 1568, h: 744, dark: true, alt: 'Relationship map: the NPCs, factions, locations and threads of Harrowmere as a connected graph' },
  'npc-tracker': { w: 1568, h: 744, dark: true, alt: 'The NPC page for Mayor Odile Varr: key facts, race and class, appearance, traits and motives' },
  world: { w: 1568, h: 744, dark: true, alt: 'The world browser: NPCs, locations, factions and threads of Harrowmere as cards, with player visibility on each' },
};

export const hasShot = (name) => Boolean(SHOTS[name]);

/**
 * @param {{ name: string, className?: string, style?: React.CSSProperties,
 *           position?: string, eager?: boolean }} props
 */
export default function Shot({ name, className = '', style, position, eager = false }) {
  const s = SHOTS[name];
  if (!s) return null;
  /** @type {any} */
  const common = {
    width: s.w,
    height: s.h,
    alt: s.alt,
    decoding: 'async',
    loading: eager ? 'eager' : 'lazy',
    style: { ...(position ? { objectPosition: position } : null), ...style },
  };
  return (
    <>
      <img {...common} src={`/marketing/${name}-light.webp`} className={`mk-shot-light ${s.dark ? 'mk-has-dark' : ''} ${className}`} />
      {s.dark && <img {...common} src={`/marketing/${name}-dark.webp`} loading="lazy" className={`mk-shot-dark ${className}`} alt="" aria-hidden />}
    </>
  );
}
