import React, { useEffect, useState } from 'react';
import { SrdNotice, TrademarkNotice } from '@/components/legal/SrdNotice';
import { LazyGMNotice } from '@/components/legal/LazyGMAttribution';
import { Link, useLocation } from 'react-router-dom';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { track } from '@/lib/analytics';
import { useAuth } from '@/lib/AuthContext';
import { loginHref } from '@/lib/postLogin';
import { createPageUrl } from '@/utils';
import AccountMenu from '@/components/layout/AccountMenu';
import '@/components/marketing/marketing.css';

/** @type {Array<{ num: string, label: string, to: any, match: string|null }>} */
const NAV = [
  { num: '01', label: 'Features', to: '/features', match: '/features' },
  { num: '02', label: 'Compare', to: '/compare', match: '/compare' },
  { num: '03', label: 'Pricing', to: '/pricing', match: '/pricing' },
  { num: '04', label: 'Field notes', to: '/blog', match: '/blog' },
];

export function Wordmark({ size = 22 }) {
  return (
    <span className="mk-wordmark-text" style={{ fontSize: size }}>
      GM<span className="mk-accent">/</span>OS
    </span>
  );
}

/**
 * The primary call to action: ink block with an accent square. Signed-in
 * visitors get "Open GM/OS" instead of the sign-up pitch.
 * @param {{ to?: string, children?: React.ReactNode, location?: string }} props
 */
export function CtaButton({ to = '/login', children = null, location: where = 'marketing' }) {
  const { isAuthenticated } = useAuth();
  const signedIn = isAuthenticated && to === '/login';
  return (
    <Link to={signedIn ? '/' : to} className="mk-btn" onClick={() => track('get_started_clicked', { location: where, signed_in: signedIn })}>
      {signedIn ? 'Open GM/OS' : (children || 'Get started free')} <span className="mk-btn-dot" aria-hidden />
    </Link>
  );
}

/**
 * Numbered section heading, e.g. "01  IN USE".
 * @param {{ num?: string, children: React.ReactNode, id?: string, className?: string }} props
 */
export function SectionTitle({ num, children, id = undefined, className = '' }) {
  return (
    <h2 id={id} className={`mk-h2 ${className}`}>
      {num && <span className="mk-h2-num">{num}</span>}
      {children}
    </h2>
  );
}

/**
 * Public marketing chrome for the landing page, features, compare and the blog.
 * `width` wraps children in the standard column; pass null for full-bleed pages
 * that lay out their own sections (the landing page and the blog index).
 */
export default function MarketingShell({ children, width = 'default' }) {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  // Signed in, "Pricing" goes to the in-app plans page (the landing page isn't shown to members).
  const nav = isAuthenticated
    ? NAV.map((item) => (item.label === 'Pricing' ? { ...item, to: createPageUrl('Upgrade') } : item))
    : NAV;
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => { setMenuOpen(false); }, [pathname]);

  /** @returns {'page' | undefined} */
  const current = (item) => (item.match && pathname.startsWith(item.match) ? 'page' : undefined);

  return (
    <div className="mk">
      <header className="mk-header">
        <div className="mk-wrap mk-header-row">
          <Link to="/" className="mk-wordmark" aria-label="GM/OS home">
            <Wordmark />
            <span className="mk-beta">BETA</span>
          </Link>
          <nav className="mk-nav" aria-label="Main">
            {nav.map((item) => (
              <Link key={item.num} to={item.to} aria-current={current(item)}>
                <span className="mk-nav-num">{item.num}</span> {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            className="mk-btn-line mk-menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mk-menu"
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
          <span className="mk-theme"><ThemeToggle className="" /></span>
          {isAuthenticated
            ? <AccountMenu compact />
            : <Link to={loginHref(pathname)} className="mk-btn-line mk-header-signin">Sign in →</Link>}
        </div>
        <div id="mk-menu" className="mk-menu-panel" data-open={menuOpen}>
          <nav className="mk-wrap" aria-label="Menu">
            {nav.map((item) => (
              <Link key={item.num} to={item.to} aria-current={current(item)} onClick={() => setMenuOpen(false)}>
                <span className="mk-nav-num">{item.num}</span> {item.label}
              </Link>
            ))}
            {isAuthenticated ? <Link to="/">Open GM/OS →</Link> : <Link to={loginHref(pathname)}>Sign in →</Link>}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {width === null ? children : (
          <div className={`mk-wrap ${width === 'narrow' ? 'mk-wrap-narrow' : ''}`} style={{ paddingTop: 56, paddingBottom: 72 }}>
            {children}
          </div>
        )}
      </main>

      <footer className="mk-section" style={{ overflow: 'hidden' }}>
        <div className="mk-wrap" style={{ paddingTop: 48, paddingBottom: 32 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 32, flexWrap: 'wrap' }}>
            <p aria-hidden style={{ margin: 0, fontWeight: 900, fontStretch: '62%', fontSize: 'clamp(88px, 16vw, 232px)', lineHeight: 0.8, letterSpacing: '-0.04em' }}>
              GM<span className="mk-accent">/</span>OS
            </p>
            <CtaButton location="footer_cta" />
          </div>
          <nav aria-label="Footer" className="mk-label" style={{ marginTop: 36, paddingTop: 16, borderTop: '1px solid var(--mk-rule)', display: 'flex', gap: '4px 24px', flexWrap: 'wrap', fontSize: 11, letterSpacing: '0.08em' }}>
            <Link to="/features" className="mk-monolink" style={{ textDecoration: 'none' }}>Features</Link>
            <Link to="/compare" className="mk-monolink" style={{ textDecoration: 'none' }}>Compare</Link>
            <Link to="/pricing" className="mk-monolink" style={{ textDecoration: 'none' }}>Pricing</Link>
            <Link to="/blog" className="mk-monolink" style={{ textDecoration: 'none' }}>Field notes</Link>
            <Link to="/Help" className="mk-monolink" style={{ textDecoration: 'none' }}>User manual</Link>
            <Link to="/About" className="mk-monolink" style={{ textDecoration: 'none' }}>About &amp; Attributions</Link>
            <Link to="/PrivacyPolicy" className="mk-monolink" style={{ textDecoration: 'none' }}>Privacy</Link>
            <Link to="/Terms" className="mk-monolink" style={{ textDecoration: 'none' }}>Terms</Link>
            <span className="mk-muted" style={{ marginLeft: 'auto', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>GM/OS · by Trisden · © {new Date().getFullYear()} Hook &amp; Quill LLC</span>
          </nav>
          <p className="mk-muted" style={{ margin: '18px 0 0', fontSize: 12, lineHeight: 1.6, maxWidth: 760 }}>
            <LazyGMNotice linkClassName="underline underline-offset-2" />{' '}
            <SrdNotice linkClassName="underline underline-offset-2 break-all" />{' '}
            <Link to="/About#attributions" className="underline underline-offset-2">All attributions</Link>
          </p>
          <div className="mk-muted" style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.6, maxWidth: 760 }}>
            <TrademarkNotice showNamed className="m-0" />
          </div>
        </div>
      </footer>
    </div>
  );
}

// Closing call to action for the feature and comparison pages.
export function MarketingCTA({ heading = 'Ready to run your best sessions?', sub = 'Start free — one campaign, every GM tool, no credit card.' }) {
  return (
    <section style={{ marginTop: 72, paddingTop: 40, borderTop: '1.5px solid var(--mk-line)', display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <div style={{ maxWidth: 560 }}>
        <h2 className="mk-h2" style={{ marginBottom: 12 }}>{heading}</h2>
        <p className="mk-lede" style={{ fontSize: 17 }}>{sub}</p>
      </div>
      <CtaButton location="marketing_cta" />
    </section>
  );
}
