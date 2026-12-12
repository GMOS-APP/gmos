import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import MarketingShell, { CtaButton, SectionTitle } from '@/components/layout/MarketingShell';
import Shot from '@/components/marketing/Shot';
import FieldNotesBand from '@/components/marketing/FieldNotesBand';
import { Specs } from '@/components/marketing/PageParts';
import { FREE_TIER, PAID_TIERS, BETA_PRICING_NOTE, RISK_REVERSAL, LIFETIME_GUARANTEE_DAYS } from '@/lib/plans';
import { HOME_PAGE, HOME_D20, HOME_FAQ as FAQ, homeJsonLd } from '@/lib/seoPages';
import { loginHref } from '@/lib/postLogin';
import { createPageUrl } from '@/utils';
import { track } from '@/lib/analytics';
import { useSeo } from '@/lib/useSeo';
import D20, { D20Head } from '@/components/mascot/D20';


// Fig. 1 callouts: positions are percentages of the workspace screenshot.
const CALLOUTS = [
  { n: 1, x: 2.9, y: 2.2, term: 'Start', text: 'every page, one click away.' },
  { n: 2, x: 9.4, y: 2.2, term: 'Mode', text: 'Prep, Run or Debrief.' },
  { n: 3, x: 12.1, y: 50, term: 'Campaign', text: 'world, maps, sessions.' },
  { n: 4, x: 30.6, y: 19.5, term: 'Windows', text: 'drag, resize, snap.' },
  { n: 5, x: 60.6, y: 32.4, term: 'Focus', text: "the window you're using.", hot: true },
  { n: 6, x: 78.3, y: 2.2, term: '⌘K', text: 'search, create, roll.' },
];

const FIGURES = [
  { name: 'session-prep', fig: 2, position: '25% 40%', title: 'Guided session prep.', body: "Sly Flourish's Lazy GM prep steps, from recap and strong start to rewards — saved to the session.", to: '/features/session-prep' },
  { name: 'relationship-map', fig: 3, position: '28% 50%', title: 'Relationship map.', body: 'Allies, rivals, faction ties and threads as a graph. Click a node to open it.', to: '/features/relationship-map' },
  { name: 'npc-tracker', fig: 4, position: '22% 30%', title: 'Every NPC, linked.', body: 'Twelve entity types with their own fields. Mark anything GM-only.', to: '/features/npc-tracker' },
  { name: 'world', fig: 5, position: '55% 30%', title: 'Your world, in one place.', body: 'NPCs, locations, factions, lore — searchable and filterable by type.', to: '/features' },
];

const COMPARE_ROWS = [
  ['Guided session prep', 'Lazy GM method', 'Rarely', '○'],
  ['Initiative & dice', 'Built in', 'Separate tools', '○'],
  ['Live shared battle map', 'Real-time', 'Separate VTT', '○'],
  ['Player view, secrets hidden', 'Per-entity', 'Limited', '◐'],
  ['Any tabletop RPG', 'D&D 5e + custom types', 'Often D&D-only', '◐'],
  ['AI that knows your campaign', 'Ask D20 (GM/OS+)', 'Copy-paste into a chatbot', '○'],
];

const PRICE_NOTES = { free: 'One campaign, every GM tool', monthly: 'Unlimited campaigns + Ask D20', yearly: 'Billed once a year', lifetime: 'Pay once, forever' };

export default function LandingPage() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView({ block: 'start' });
  }, [hash]);

  useSeo({
    title: HOME_PAGE.title,
    description: HOME_PAGE.description,
    path: HOME_PAGE.path,
    jsonLd: homeJsonLd(),
  });

  return (
    <MarketingShell width={null}>
      {/* Hero */}
      <section className="mk-wrap" style={{ paddingTop: 64, paddingBottom: 40, display: 'flex', flexWrap: 'wrap', gap: '40px 48px', alignItems: 'flex-end' }}>
        <div style={{ flex: '3 1 560px', minWidth: 0 }}>
          <p className="mk-label mk-muted" style={{ margin: '0 0 24px', letterSpacing: '0.14em' }}>Model GM/OS — the game master&apos;s operating system</p>
          <h1 className="mk-display">Prep less.<br />Run <span className="mk-accent">better.</span></h1>
        </div>
        <div style={{ flex: '2 1 320px', minWidth: 0 }}>
          <p className="mk-lede">
            {HOME_PAGE.lede}
          </p>
          <div style={{ marginTop: 28, display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <CtaButton location="hero" />
            <span className="mk-mono mk-muted" style={{ fontSize: 12, letterSpacing: '0.06em' }}>FREE · 1 CAMPAIGN · NO CARD</span>
          </div>
        </div>
      </section>

      {/* Fig. 1 — the workspace, annotated */}
      <section className="mk-wrap" style={{ paddingTop: 16, paddingBottom: 72 }}>
        <div className="mk-figbar mk-label mk-muted" style={{ fontSize: 11, letterSpacing: '0.14em' }}>
          <span>Fig. 1 — The workspace, mid-prep</span>
          <span>Example campaign: The Drowned Bell of Harrowmere</span>
        </div>
        <figure style={{ margin: 0 }}>
          <div className="mk-frame">
            <Shot name="workspace" eager />
            {CALLOUTS.map((c) => (
              <span key={c.n} className={`mk-callout ${c.hot ? 'mk-callout-hot' : ''}`} style={{ left: `${c.x}%`, top: `${c.y}%` }} aria-hidden>{c.n}</span>
            ))}
          </div>
          <figcaption>
            <ol className="mk-legend">
              {CALLOUTS.map((c) => (
                <li key={c.n}><span className="mk-mono" style={{ fontWeight: 700 }}>{c.n} </span><strong>{c.term}</strong> — {c.text}</li>
              ))}
            </ol>
          </figcaption>
        </figure>
      </section>

      {/* 01 In use */}
      <section className="mk-section">
        <div className="mk-wrap mk-pad">
          <SectionTitle num="01">In use</SectionTitle>
          <div className="mk-grid-figs">
            {FIGURES.map((f) => (
              <figure key={f.name} style={{ margin: 0 }}>
                <Link to={f.to} aria-label={f.title} className="mk-frame mk-frame-crop" style={{ display: 'block' }}>
                  <Shot name={f.name} position={f.position} />
                </Link>
                <figcaption className="mk-figcap">
                  <span className="mk-mono mk-muted" style={{ fontSize: 12 }}>FIG. {f.fig}</span>
                  <span><strong style={{ fontSize: 18 }}>{f.title}</strong> <span className="mk-body">{f.body}</span></span>
                </figcaption>
              </figure>
            ))}
          </div>
          <p className="mk-body" style={{ margin: '28px 0 0', fontSize: 16, lineHeight: 1.6 }}>
            Also inside: <Link to="/features/initiative-tracker">initiative with live HP</Link>, inline dice,
            a <Link to="/features/dm-screen">GM screen</Link>, a <Link to="/features/battle-map">live battle map</Link>{' '}
            <span className="mk-tag">ALPHA</span>, a <Link to="/features/player-view">player view you control</Link>, maps,
            random tables and full export. It&apos;s keyboard-driven too: ⌘K for everything.{' '}
            <Link to="/features" className="mk-link">All features →</Link>
          </p>

          {/* Ask D20, the GM/OS+ perk (part of "In use", so the section numbers keep matching the header menu) */}
          <div id="ask-d20" className="mk-d20">
            <div className="mk-d20-intro">
              <div>
                <h3 className="mk-d20-title">{HOME_D20.title} <span className="mk-tag">GM/OS+</span></h3>
                <p className="mk-lede">{HOME_D20.lede}</p>
              </div>
              <D20 pose="hello" height={140} />
            </div>
            <Specs items={HOME_D20.items} />
            <p className="mk-mono mk-muted" style={{ margin: '14px 0 0', fontSize: 11, lineHeight: 1.6 }}>{HOME_D20.fine}</p>
            <a href="#pricing" className="mk-monolink" style={{ marginTop: 14 }}>See GM/OS+ plans →</a>
          </div>
        </div>
      </section>

      {/* 02 Compare + 03 Price list */}
      <section className="mk-section">
        <div className="mk-wrap mk-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 48 }}>
          <div style={{ flex: '1 1 480px', minWidth: 0 }}>
            <SectionTitle num="02">Against the usual stack</SectionTitle>
            <div className="mk-table-wrap">
              <table className="mk-table">
                <thead>
                  <tr><th scope="col">Spec</th><th scope="col" className="mk-th-us">GM/OS</th><th scope="col">Typical tools</th></tr>
                </thead>
                <tbody>
                  {COMPARE_ROWS.map(([spec, us, them, mark]) => (
                    <tr key={spec}>
                      <td>{spec}</td>
                      <td><span className="mk-accent" aria-hidden>●</span> {us}</td>
                      <td className="mk-td-them"><span aria-hidden>{mark}</span> {them}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link to="/compare" className="mk-monolink" style={{ marginTop: 14 }}>vs World Anvil, Kanka, LegendKeeper, Notion, Obsidian →</Link>
          </div>

          <div id="pricing" style={{ flex: '1 1 420px', minWidth: 0, scrollMarginTop: 88 }}>
            <SectionTitle num="03">Price list</SectionTitle>
            <div className="mk-prices">
              {[FREE_TIER, ...PAID_TIERS].map((t) => (
                <Link
                  key={t.id}
                  to={t.id === 'free' ? '/login' : loginHref(`${createPageUrl('Upgrade')}?plan=${t.id}`)}
                  onClick={() => track('pricing_cta_clicked', { tier: t.id })}
                  className={`mk-price ${t.id === 'lifetime' ? 'mk-price-hot' : ''}`}
                  style={t.id === 'lifetime' && t.regularPrice ? { position: 'relative' } : undefined}
                >
                  {t.id === 'lifetime' && t.regularPrice && (
                    <span className="mk-sticker" aria-label="Founding member rate">
                      <D20Head face="happy" size={34} animate={false} />
                      <span>Founding<br />member</span>
                    </span>
                  )}
                  <span className="mk-label">{t.name}</span>
                  <p className="mk-price-amount">{t.price}</p>
                  <p style={{ margin: 0, fontSize: 14 }}>{PRICE_NOTES[t.id] || t.blurb}</p>
                  {t.offer && <p style={{ margin: '6px 0 0', fontSize: 12, fontWeight: 700 }} className={t.id === 'lifetime' ? undefined : 'mk-offer'}>{t.offer}</p>}
                  {t.regularPrice && <p className="mk-price-was" style={{ margin: '6px 0 0' }}><s>{t.regularPrice}</s> after beta</p>}
                </Link>
              ))}
            </div>
            <p className="mk-mono mk-muted" style={{ margin: '12px 0 0', fontSize: 11, lineHeight: 1.6 }}>
              Founding-member rates · every GM tool on every plan · GM/OS+ adds unlimited campaigns and Ask D20. {BETA_PRICING_NOTE}
            </p>
            <p className="mk-muted" style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.6 }}>
              {RISK_REVERSAL} Monthly and yearly plans renew automatically until you cancel (a free trial needs a card and
              is charged when it ends unless you cancel first); lifetime is a one-time payment with a {LIFETIME_GUARANTEE_DAYS}-day money-back guarantee.
              Payments via Stripe. See our <Link to={createPageUrl('Terms')}>Terms</Link> and{' '}
              <Link to={createPageUrl('PrivacyPolicy')}>Privacy Policy</Link>.
            </p>
          </div>
        </div>
      </section>

      {/* 04 Field notes — the one opposite-tone band */}
      <FieldNotesBand num="04" />

      {/* 05 Questions */}
      <section className="mk-wrap mk-pad">
        <SectionTitle num="05">Questions</SectionTitle>
        <dl className="mk-faq">
          {FAQ.map(({ q, a }) => (
            <div key={q}><dt>{q}</dt><dd>{a}</dd></div>
          ))}
        </dl>
      </section>
    </MarketingShell>
  );
}
