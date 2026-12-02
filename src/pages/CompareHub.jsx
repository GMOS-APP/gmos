import React from 'react';
import MarketingShell, { MarketingCTA, SectionTitle } from '@/components/layout/MarketingShell';
import { PageHead, IndexList } from '@/components/marketing/PageParts';
import { useSeo } from '@/lib/useSeo';
import { COMPARISONS, COMPARE_HUB, GENERIC_COMPARISON } from '@/lib/seoPages';

// Hub linking every "GM/OS vs <tool>" comparison — internal-link surface + a
// landing page for "campaign manager comparison" style queries.
export default function CompareHub() {
  useSeo(COMPARE_HUB);
  return (
    <MarketingShell>
      <PageHead
        crumbs={[{ label: 'GM/OS', to: '/' }, { label: 'Compare' }]}
        title="How GM/OS compares"
        lede="Shopping for a TTRPG campaign manager? Here is an honest look at how GM/OS stacks up against the popular worldbuilding and dungeon master tools — built for D&D 5e and any tabletop RPG, and including where each rival is the better pick."
        ctaLocation="compare_hub"
      />

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="01">Against the usual stack</SectionTitle>
        <p className="mk-body" style={{ margin: '-12px 0 24px', fontSize: 17 }}>
          Most tools are a wiki you fill in before the game. GM/OS is built to run the game too.
        </p>
        <div className="mk-table-wrap">
          <table className="mk-table" style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '38%' }}>Spec</th>
                <th scope="col" className="mk-th-us">GM/OS</th>
                <th scope="col">{GENERIC_COMPARISON.competitorLabel}</th>
              </tr>
            </thead>
            <tbody>
              {GENERIC_COMPARISON.rows.map((r) => (
                <tr key={r.feature}>
                  <td>{r.feature}</td>
                  <td><span className="mk-accent" aria-hidden>● </span>{r.gmos}</td>
                  <td className="mk-td-them">{r.others}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ marginTop: 64 }}>
        <SectionTitle num="02">One tool at a time</SectionTitle>
        <IndexList
          items={COMPARISONS.map((c) => ({
            to: `/compare/${c.slug}`,
            title: `GM/OS vs ${c.competitor}`,
            detail: `The ${c.competitor} alternative built for the table.`,
          }))}
        />
      </section>
      <MarketingCTA />
    </MarketingShell>
  );
}
