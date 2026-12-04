import React from 'react';
import { cn } from '@/lib/utils';

// Dyson Logos' commercial map license asks for "Cartography by Dyson Logos"
// (or "Maps by Dyson Logos") wherever the map is used. Maps imported with the
// Dyson Logos importer are served from his WordPress file host.
const DYSON_HOSTS = ['rpgcharacters.wordpress.com', 'dysonlogos.blog', 'dysonlogos.files.wordpress.com'];

export function isDysonMap(url) {
  try {
    const u = new URL(url);
    // Also WordPress's image CDN (i0.wp.com/rpgcharacters.wordpress.com/…).
    return DYSON_HOSTS.includes(u.hostname) || (u.hostname.endsWith('.wp.com') && u.pathname.includes('rpgcharacters'));
  } catch { return false; }
}

/** "Cartography by Dyson Logos" for Dyson maps; renders nothing for other images. */
export default function MapCredit({ url, className = '' }) {
  if (!isDysonMap(url)) return null;
  return (
    <a
      href="https://dysonlogos.blog/maps/commercial-maps/"
      target="_blank"
      rel="noopener noreferrer"
      className={cn('text-[11px] text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 underline underline-offset-2', className)}
    >
      Cartography by Dyson Logos
    </a>
  );
}
