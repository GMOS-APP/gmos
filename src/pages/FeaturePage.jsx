import React from 'react';
import { useParams } from 'react-router-dom';
import MarketingShell, { MarketingCTA, SectionTitle } from '@/components/layout/MarketingShell';
import { PageHead, IndexList, Faq, Specs } from '@/components/marketing/PageParts';
import Shot, { hasShot } from '@/components/marketing/Shot';
import PageNotFound from '@/lib/PageNotFound';
import { useSeo } from '@/lib/useSeo';
import { LazyGMNotice } from '@/components/legal/LazyGMAttribution';
import { getFeaturePage, PRICING_BLURB, SITE, featureFaq, featureLabel, featureImage, ogAlt } from '@/lib/seoPages';

// Renders a single feature landing page (e.g. /features/initiative-tracker) from
// the shared seoPages data. Public, pre-auth, prerendered for SEO at build.
export default function FeaturePage() {
  const { slug } = useParams();
  const data = getFeaturePage(slug);

  const faq = data ? featureFaq(data) : [];

  useSeo(data ? {
    title: data.metaTitle,
    description: data.metaDescription,
    path: `/features/${data.slug}`,
    image: featureImage(data),
    imageAlt: ogAlt(data.h1),
    jsonLd: [
      {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Features', item: `${SITE}/features` },
          { '@type': 'ListItem', position: 2, name: data.h1, item: `${SITE}/features/${data.slug}` },
        ],
      },
    ],
  } : { title: 'Not found | GM/OS', noindex: true });

  if (!data) return <PageNotFound />;

  const related = (data.related || []).map(getFeaturePage).filter(Boolean);

  return (
    <MarketingShell>
      <PageHead
        crumbs={[{ label: 'Features', to: '/features' }, { label: featureLabel(data) }]}
        title={data.h1}
        lede={data.intro}
        ctaLocation={`feature:${data.slug}`}
      />

      {hasShot(data.slug) && (
        <figure style={{ margin: '48px 0 0' }}>
          <div className="mk-frame"><Shot name={data.slug} eager /></div>
          <figcaption className="mk-label mk-muted" style={{ fontSize: 11, paddingTop: 12 }}>Fig. 1 — {featureLabel(data)}, in the example campaign</figcaption>
        </figure>
      )}

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="01">Spec</SectionTitle>
        <Specs items={data.bullets} />
        <p className="mk-mono mk-muted" style={{ margin: '16px 0 0', fontSize: 12, lineHeight: 1.6 }}>{PRICING_BLURB}</p>
      </section>

      {(data.sections || []).map((sec) => (
        <section key={sec.title} style={{ marginTop: 64 }}>
          <h2 className="mk-h3" style={{ fontSize: 24 }}>{sec.title}</h2>
          {sec.paragraphs.map((p) => (
            <p key={p} className="mk-body" style={{ margin: '12px 0 0', fontSize: 17, lineHeight: 1.6, maxWidth: 760 }}>{p}</p>
          ))}
        </section>
      ))}

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="02">Questions</SectionTitle>
        <Faq items={faq} />
      </section>

      {related.length > 0 && (
        <section style={{ marginTop: 64 }}>
          <SectionTitle num="03">Related tools</SectionTitle>
          <IndexList items={related.map((f) => ({ to: `/features/${f.slug}`, title: featureLabel(f) }))} />
        </section>
      )}

      {data.credit === 'lazygm' && (
        <p className="mk-muted" style={{ margin: '48px 0 0', fontSize: 13, lineHeight: 1.6, maxWidth: 760 }}>
          <LazyGMNotice linkClassName="underline underline-offset-2" />
        </p>
      )}

      <MarketingCTA />
    </MarketingShell>
  );
}
