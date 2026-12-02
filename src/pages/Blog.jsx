import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MarketingShell from '@/components/layout/MarketingShell';
import NoteCard from '@/components/blog/NoteCard';
import NewsletterSignup from '@/components/blog/NewsletterSignup';
import { FeaturedNote } from '@/components/marketing/FieldNotesBand';
import { usePublishedPosts } from '@/components/blog/usePublishedPosts';
import { isoDay } from '@/lib/fieldNotes';
import { useSeo } from '@/lib/useSeo';

export default function Blog() {
  const { notes, series } = usePublishedPosts();
  const [active, setActive] = useState('All');
  const [query, setQuery] = useState('');

  useSeo({
    title: 'Field notes — GM tips & deep dives | GM/OS',
    description: 'GM tips, prep methods, and feature deep-dives for running better tabletop RPG sessions, from the team behind GM/OS.',
    path: '/blog',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: 'GM/OS Field notes',
      description: 'GM tips, prep methods, and feature deep-dives for running better tabletop RPG sessions.',
      url: 'https://gmos.app/blog',
      publisher: { '@type': 'Organization', name: 'GM/OS', url: 'https://gmos.app' },
    },
  });

  const filtered = useMemo(() => {
    if (!notes) return [];
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      if (active !== 'All' && n.fn?.series !== active) return false;
      if (!q) return true;
      return `${n.title} ${n.excerpt || ''} ${n.category || ''}`.toLowerCase().includes(q);
    });
  }, [notes, active, query]);

  const browsing = active === 'All' && !query.trim();
  const [lead, ...rest] = notes || [];
  const shelf = series.filter((s) => s.count > 1).slice().reverse();
  const indexRows = (browsing ? notes || [] : filtered).slice().sort((a, b) => (a.fn?.code || '').localeCompare(b.fn?.code || '', undefined, { numeric: true }));

  return (
    <MarketingShell width={null}>
      {/* Masthead */}
      <section className="mk-wrap">
        <div style={{ paddingTop: 56, paddingBottom: 32, borderBottom: '1.5px solid var(--mk-line)' }}>
        <h1 className="mk-fn-title">Field notes</h1>
        <div style={{ marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: '20px 40px', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <p className="mk-lede" style={{ maxWidth: 620 }}>
            GM tips and deep dives: running better games — prep methods, advice from behind the screen, and a look inside GM/OS.
          </p>
          <NewsletterSignup source="blog-index" inline label="Subscribe" />
        </div>
        </div>
      </section>

      {notes === null ? (
        <p className="mk-wrap mk-label mk-muted" style={{ paddingTop: 64, paddingBottom: 64 }}>Loading field notes…</p>
      ) : notes.length === 0 ? (
        <p className="mk-wrap mk-body" style={{ paddingTop: 64, paddingBottom: 64 }}>No posts yet — check back soon.</p>
      ) : (
        <>
          {/* Filters */}
          <div className="mk-wrap">
            <div className="mk-chips" style={{ paddingTop: 20, paddingBottom: 20 }} role="group" aria-label="Filter by series">
              {['All', ...series.map((s) => s.name)].map((name) => {
                const count = name === 'All' ? notes.length : series.find((s) => s.name === name)?.count;
                return (
                  <button key={name} type="button" className="mk-chip" aria-pressed={active === name} onClick={() => setActive(name)}>
                    {name} · {count}
                  </button>
                );
              })}
              <label className="mk-label mk-muted" style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 10, fontSize: 11 }}>
                Search
                <input type="search" className="mk-field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="prep, maps…" style={{ width: 200 }} />
              </label>
            </div>
          </div>

          {browsing ? (
            <>
              {/* Featured, in the one opposite-tone band */}
              <section className="mk-inv" aria-label="Featured">
                <div className="mk-wrap" style={{ paddingTop: 48, paddingBottom: 48 }}>
                  <FeaturedNote note={lead} kicker="Featured · start here" />
                </div>
              </section>

              <div className="mk-wrap" style={{ paddingTop: 56 }}>
                <h2 className="mk-h2">Latest</h2>
                <div className="mk-cards">
                  {rest.slice(0, 4).map((n) => <NoteCard key={n.slug} note={n} showExcerpt />)}
                </div>

                {shelf.length > 0 && (
                  <section style={{ marginTop: 64 }}>
                    <h2 className="mk-h2">Read a series start to finish</h2>
                    <div className="mk-specs">
                      {shelf.map((s) => (
                        <Link key={s.name} to={`/blog/${s.first.slug}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 10, padding: '22px 20px', borderRight: '1.5px solid var(--mk-line)', borderBottom: '1.5px solid var(--mk-line)' }}>
                          <span className="mk-label mk-muted" style={{ fontSize: 11 }}>{s.code} · {s.count} parts</span>
                          <span className="mk-h3" style={{ fontSize: 24 }}>{s.name}</span>
                          <span className="mk-body" style={{ fontSize: 15 }}>Starts with “{notes.find((n) => n.slug === s.first.slug)?.fn?.short || s.first.title}”.</span>
                          <span className="mk-progress" aria-hidden>{s.posts.map((p) => <span key={p.slug} />)}</span>
                          <span className="mk-link" style={{ fontSize: 15 }}>Start part 1 →</span>
                        </Link>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </>
          ) : (
            <div className="mk-wrap" style={{ paddingTop: 40 }}>
              {filtered.length === 0
                ? <p className="mk-body">No posts match your search.</p>
                : <div className="mk-cards">{filtered.map((n) => <NoteCard key={n.slug} note={n} showExcerpt />)}</div>}
            </div>
          )}

          {/* Index */}
          {indexRows.length > 0 && (
            <section className="mk-wrap" style={{ paddingTop: 64 }}>
              <h2 className="mk-h2">Index — {browsing ? `all ${notes.length} field notes` : `${indexRows.length} shown`}</h2>
              <div className="mk-table-wrap">
                <table className="mk-table">
                  <thead>
                    <tr><th scope="col" style={{ width: 96 }}>Code</th><th scope="col">Title</th><th scope="col" className="mk-hide-sm">Series</th><th scope="col" className="mk-hide-sm" style={{ width: 120 }}>Date</th></tr>
                  </thead>
                  <tbody>
                    {indexRows.map((n) => (
                      <tr key={n.slug}>
                        <td className="mk-mono mk-muted" style={{ fontSize: 13 }}>{n.fn?.code}</td>
                        <td><Link to={`/blog/${n.slug}`} style={{ fontWeight: 700, textDecoration: 'none' }} className="mk-index-row">{n.fn?.short || n.title}</Link></td>
                        <td className="mk-td-them mk-hide-sm">{n.fn?.series}</td>
                        <td className="mk-mono mk-muted mk-hide-sm" style={{ fontSize: 13 }}>{isoDay(n.published_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <div className="mk-wrap" style={{ paddingBottom: 72 }}>
            <NewsletterSignup source="blog-index" />
          </div>
        </>
      )}
    </MarketingShell>
  );
}
