import React from 'react';
import MarketingShell, { MarketingCTA, SectionTitle } from '@/components/layout/MarketingShell';
import { PageHead, IndexList } from '@/components/marketing/PageParts';
import Shot from '@/components/marketing/Shot';
import { useSeo } from '@/lib/useSeo';
import { FEATURE_PAGES, FEATURES_HUB, featureLabel } from '@/lib/seoPages';

// Hub linking every feature landing page — internal-link surface + a landing
// page for "game master tools" / "dungeon master tools" style queries.
export default function FeaturesHub() {
  useSeo(FEATURES_HUB);
  return (
    <MarketingShell>
      <PageHead
        crumbs={[{ label: 'GM/OS', to: '/' }, { label: 'Features' }]}
        title={FEATURES_HUB.h1}
        lede={FEATURES_HUB.lede}
        ctaLocation="features_hub"
      />
      <figure style={{ margin: '48px 0 0' }}>
        <div className="mk-frame"><Shot name="workspace" eager /></div>
        <figcaption className="mk-label mk-muted" style={{ fontSize: 11, paddingTop: 12 }}>Fig. 1 — Every tool opens as a window on one desktop</figcaption>
      </figure>
      <section style={{ marginTop: 64 }}>
        <SectionTitle num="01">The tools</SectionTitle>
        <IndexList
          items={FEATURE_PAGES.map((f) => ({
            to: `/features/${f.slug}`,
            title: featureLabel(f),
            detail: f.bullets.map((b) => b.title).join(' · '),
          }))}
        />
      </section>
      <MarketingCTA />
    </MarketingShell>
  );
}
