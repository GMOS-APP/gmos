import React from 'react';
import { Link } from 'react-router-dom';
import { CtaButton } from '@/components/layout/MarketingShell';

/** Breadcrumb, headline, lede and the primary call to action. */
export function PageHead({ crumbs = [], title, lede, cta = 'Get started free', note = 'FREE · 1 CAMPAIGN · NO CARD', ctaLocation }) {
  return (
    <header style={{ paddingBottom: 40, borderBottom: '1.5px solid var(--mk-line)' }}>
      {crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mk-label mk-muted" style={{ fontSize: 11, display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
          {crumbs.map((c, i) => (
            <React.Fragment key={c.label}>
              {i > 0 && <span aria-hidden>/</span>}
              {c.to ? <Link to={c.to} style={{ textDecoration: 'none' }}>{c.label}</Link> : <span>{c.label}</span>}
            </React.Fragment>
          ))}
        </nav>
      )}
      <h1 style={{ margin: 0, fontWeight: 850, fontStretch: '70%', fontSize: 'clamp(40px, 6.4vw, 88px)', lineHeight: 0.94, letterSpacing: '-0.03em', maxWidth: 1100 }}>{title}</h1>
      <div style={{ marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: '24px 48px', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        {lede && <p className="mk-lede" style={{ flex: '1 1 520px', maxWidth: 760 }}>{lede}</p>}
        {cta && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-start' }}>
            <CtaButton location={ctaLocation}>{cta}</CtaButton>
            {note && <span className="mk-mono mk-muted" style={{ fontSize: 12, letterSpacing: '0.06em' }}>{note}</span>}
          </div>
        )}
      </div>
    </header>
  );
}

/** Numbered link list: 01  Title  detail  → */
export function IndexList({ items }) {
  return (
    <ul className="mk-index">
      {items.map((it, i) => (
        <li key={it.to}>
          <Link to={it.to}>
            <span className="mk-mono mk-muted" style={{ fontSize: 13 }}>{String(i + 1).padStart(2, '0')}</span>
            <span>
              <span className="mk-index-title">{it.title}</span>
              {it.detail && <span className="mk-body" style={{ display: 'block', marginTop: 6, fontSize: 15 }}>{it.detail}</span>}
            </span>
            <span className="mk-index-arrow mk-mono" aria-hidden>→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Question-and-answer list (the same text feeds the page's FAQ JSON-LD). */
export function Faq({ items }) {
  return (
    <dl className="mk-faq">
      {items.map(({ q, a }) => (
        <div key={q}><dt>{q}</dt><dd>{a}</dd></div>
      ))}
    </dl>
  );
}

/** A spec grid: numbered cells with a title and a sentence each. */
export function Specs({ items }) {
  return (
    <div className="mk-specs">
      {items.map((b, i) => (
        <div key={b.title}>
          <span className="mk-label mk-muted" style={{ fontSize: 11 }}>{String(i + 1).padStart(2, '0')}</span>
          <h3 className="mk-h3" style={{ marginTop: 10 }}>{b.title}</h3>
          <p>{b.body}</p>
        </div>
      ))}
    </div>
  );
}
