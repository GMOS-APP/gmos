import React from 'react';
import { useParams } from 'react-router-dom';
import MarketingShell, { MarketingCTA, SectionTitle } from '@/components/layout/MarketingShell';
import { PageHead, IndexList, Faq } from '@/components/marketing/PageParts';
import PageNotFound from '@/lib/PageNotFound';
import { useSeo } from '@/lib/useSeo';
import { getComparison, COMPARISONS, PRICING_BLURB, SITE, comparisonFaq, comparisonImage, ogAlt } from '@/lib/seoPages';

/** @param {{ title: string, items: string[], mark: string, muted?: boolean }} props */
function TradeOffs({ title, items, mark, muted = false }) {
  return (
    <div>
      <h3 className="mk-h3">{title}</h3>
      <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0 }}>
        {items.map((w) => (
          <li key={w} className={muted ? 'mk-body' : undefined} style={{ display: 'grid', gridTemplateColumns: '20px 1fr', gap: 6, padding: '10px 0', borderTop: '1px solid var(--mk-rule)', fontSize: 15, lineHeight: 1.5 }}>
            <span className={muted ? 'mk-muted' : 'mk-accent'} aria-hidden>{mark}</span>{w}
          </li>
        ))}
      </ul>
    </div>
  );
}

// Renders a single "GM/OS vs <competitor>" / "<competitor> alternative" page from
// the shared seoPages data. Public, pre-auth, and prerendered for SEO at build.
export default function ComparisonPage() {
  const { slug } = useParams();
  const data = getComparison(slug);

  // Hooks must run unconditionally; feed useSeo safe values, then bail if missing.
  const faq = data ? comparisonFaq(data) : [];

  useSeo(data ? {
    title: data.metaTitle,
    description: data.metaDescription,
    path: `/compare/${data.slug}`,
    image: comparisonImage(data),
    imageAlt: ogAlt(data.h1),
    jsonLd: [
      {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
      {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Compare', item: `${SITE}/compare` },
          { '@type': 'ListItem', position: 2, name: `${data.competitor} alternative`, item: `${SITE}/compare/${data.slug}` },
        ],
      },
    ],
  } : { title: 'Not found | GM/OS', noindex: true });

  if (!data) return <PageNotFound />;

  return (
    <MarketingShell>
      <PageHead
        crumbs={[{ label: 'Compare', to: '/compare' }, { label: `${data.competitor} alternative` }]}
        title={data.h1}
        lede={data.intro}
        cta="Try GM/OS free"
        note="NO CREDIT CARD REQUIRED"
        ctaLocation={`compare:${data.slug}`}
      />

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="01">At a glance</SectionTitle>
        <div className="mk-table-wrap">
          <table className="mk-table" style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '34%' }}>Spec</th>
                <th scope="col" className="mk-th-us">GM/OS</th>
                <th scope="col">{data.competitor}</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.feature}>
                  <td>{r.feature}</td>
                  <td>{r.gmos}</td>
                  <td className="mk-td-them">{r.competitor}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="02">Honest trade-offs</SectionTitle>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: 40 }}>
          <TradeOffs title="Where GM/OS wins" items={data.gmosWins} mark="●" />
          <TradeOffs title={`Where ${data.competitor} wins`} items={data.competitorWins} mark="○" muted />
        </div>
        <div style={{ marginTop: 40, padding: '24px 0', borderTop: '1.5px solid var(--mk-line)', borderBottom: '1.5px solid var(--mk-line)' }}>
          <h3 className="mk-h3">Which should you pick?</h3>
          <p className="mk-body" style={{ margin: '8px 0 0', fontSize: 17, lineHeight: 1.6 }}>{data.bestFor}</p>
          <p className="mk-mono mk-muted" style={{ margin: '12px 0 0', fontSize: 12, lineHeight: 1.6 }}>{PRICING_BLURB}</p>
        </div>
      </section>

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="03">Questions</SectionTitle>
        <Faq items={faq} />
      </section>

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="04">Other comparisons</SectionTitle>
        <IndexList
          items={COMPARISONS.filter((c) => c.slug !== data.slug).map((c) => ({ to: `/compare/${c.slug}`, title: `GM/OS vs ${c.competitor}` }))}
        />
      </section>

      <MarketingCTA />
    </MarketingShell>
  );
}
