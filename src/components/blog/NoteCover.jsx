import React from 'react';
import { coverStyle } from '@/lib/fieldNotes';

/**
 * A field note's typographic cover, generated from its series and part, so
 * every post has a designed cover without anyone making one. A post with a
 * cover_image shows that image with its title on a paper strip instead.
 *
 * @param {{ note: any, size?: 'feature'|'card', className?: string }} props
 */
export default function NoteCover({ note, size = 'card', className = '' }) {
  const fn = note?.fn;
  const feature = size === 'feature';
  const ratio = feature ? '16 / 10' : '3 / 4';
  const pad = feature ? 28 : 18;
  const style = feature ? 'accent' : coverStyle(fn);
  const partLabel = fn && fn.parts > 1 ? `${fn.part}/${fn.parts}` : null;
  const title = fn?.short || note?.title || '';

  if (note?.cover_image) {
    return (
      <div className={`mk-cover mk-cover-paper ${className}`} style={{ aspectRatio: ratio }} aria-hidden>
        <img src={note.cover_image} alt="" loading="lazy" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
        <span className="mk-cover-big" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, background: '#ECEAE4', fontSize: feature ? '9cqw' : '15cqw' }}>{title}</span>
      </div>
    );
  }

  const meta = (
    <span className="mk-cover-meta">
      <span>{feature ? `Field notes · ${fn?.seriesCode || 'FN'}` : fn?.seriesCode}</span>
      {partLabel && <span>{feature ? `Part ${partLabel}` : partLabel}</span>}
    </span>
  );
  const foot = <span className="mk-cover-meta"><span>{fn?.series || note?.category || 'Field notes'}</span></span>;

  // Sized to the cover's own width (container units), stepping down for long
  // titles so every title fits without breaking inside a word.
  const len = title.length;
  const bigSize = feature
    ? (len > 34 ? '9cqw' : len > 20 ? '11cqw' : '14cqw')
    : (len > 26 ? '15cqw' : len > 16 ? '18cqw' : '22cqw');

  return (
    <div
      className={`mk-cover mk-cover-${style === 'number' ? 'paper' : style} ${className}`}
      style={{ aspectRatio: ratio, padding: pad }}
      aria-hidden
    >
      {meta}
      {style === 'number' ? (
        <span className="mk-cover-num" style={{ fontSize: '48cqw' }}>{String(fn?.part ?? 1).padStart(2, '0')}</span>
      ) : (
        <span className="mk-cover-big" style={{ fontSize: bigSize }}>{title}</span>
      )}
      {foot}
    </div>
  );
}
