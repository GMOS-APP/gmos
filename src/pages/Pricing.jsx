import React from 'react';
import { Link } from 'react-router-dom';
import MarketingShell, { MarketingCTA, SectionTitle } from '@/components/layout/MarketingShell';
import { PageHead, Faq } from '@/components/marketing/PageParts';
import { loginHref } from '@/lib/postLogin';
import { createPageUrl } from '@/utils';
import { track } from '@/lib/analytics';
import { useSeo } from '@/lib/useSeo';
import {
  PRICING_PAGE, PRICING_COPY, PRICING_FAQ, SITE, faqLd, breadcrumbLd,
} from '@/lib/seoPages';
import { LIFETIME_GUARANTEE_DAYS } from '@/lib/plans';

// /pricing: every tier, straight from plans.js (the same source as the landing
// page and checkout), plus what GM/OS+ adds and the plan questions. Prerendered
// at build by scripts/prerender-marketing.mjs from the same PRICING_COPY.
export default function Pricing() {
  useSeo({
    title: PRICING_PAGE.title,
    description: PRICING_PAGE.description,
    path: PRICING_PAGE.path,
    image: PRICING_PAGE.image,
    imageAlt: PRICING_PAGE.imageAlt,
    jsonLd: [
      faqLd(PRICING_FAQ),
      breadcrumbLd([
        { name: 'GM/OS', item: `${SITE}/` },
        { name: 'Pricing', item: `${SITE}${PRICING_PAGE.path}` },
      ]),
    ],
  });
  const { tiers, benefits, betaNote, riskReversal } = PRICING_COPY;

  return (
    <MarketingShell>
      <PageHead
        crumbs={[{ label: 'GM/OS', to: '/' }, { label: 'Pricing' }]}
        title={PRICING_COPY.h1}
        lede={PRICING_COPY.intro}
        ctaLocation="pricing_page"
      />

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="01">Price list</SectionTitle>
        <div className="mk-prices">
          {tiers.map((t) => (
            <Link
              key={t.id}
              to={t.id === 'free' ? '/login' : loginHref(`${createPageUrl('Upgrade')}?plan=${t.id}`)}
              onClick={() => track('pricing_cta_clicked', { tier: t.id, location: 'pricing_page' })}
              className={`mk-price ${t.id === 'lifetime' ? 'mk-price-hot' : ''}`}
            >
              <span className="mk-label">{t.name}</span>
              <p className="mk-price-amount">{t.price}<span className="mk-muted" style={{ fontSize: 14, fontWeight: 500 }}> {t.cadence}</span></p>
              <p style={{ margin: 0, fontSize: 14 }}>{t.blurb}</p>
              {t.offer && <p style={{ margin: '6px 0 0', fontSize: 12, fontWeight: 700 }}>{t.offer}</p>}
              {t.regularPrice && <p className="mk-price-was" style={{ margin: '6px 0 0' }}><s>{t.regularPrice}</s> after beta</p>}
            </Link>
          ))}
        </div>
        <p className="mk-mono mk-muted" style={{ margin: '14px 0 0', fontSize: 12, lineHeight: 1.6 }}>
          {betaNote} {riskReversal}
        </p>
        <p className="mk-muted" style={{ margin: '10px 0 0', fontSize: 12, lineHeight: 1.6, maxWidth: 760 }}>
          Monthly and yearly plans renew automatically until you cancel (a free trial needs a card and is charged when
          it ends unless you cancel first); lifetime is a one-time payment with a {LIFETIME_GUARANTEE_DAYS}-day
          money-back guarantee. Payments via Stripe. See our <Link to="/Terms">Terms</Link> and{' '}
          <Link to="/PrivacyPolicy">Privacy Policy</Link>.
        </p>
      </section>

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="02">What GM/OS+ includes</SectionTitle>
        <ul className="mk-body" style={{ margin: 0, paddingLeft: 20, fontSize: 17, lineHeight: 1.7 }}>
          {benefits.map((b) => <li key={b}>{b}</li>)}
        </ul>
      </section>

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="03">Questions</SectionTitle>
        <Faq items={PRICING_FAQ} />
      </section>

      <MarketingCTA />
    </MarketingShell>
  );
}
