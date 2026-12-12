import React, { useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import MarketingShell, { CtaButton } from '@/components/layout/MarketingShell';
import NoteCover from '@/components/blog/NoteCover';
import NoteCard from '@/components/blog/NoteCard';
import ShareRow from '@/components/blog/ShareRow';
import ReadingProgress from '@/components/blog/ReadingProgress';
import NewsletterSignup from '@/components/blog/NewsletterSignup';
import { usePublishedPosts } from '@/components/blog/usePublishedPosts';
import { useSeo } from '@/lib/useSeo';
import { fmtDate, readingLabel, citesLazyGM, LAZY_GM_SOURCE, articleAuthorLd, modifiedAt, updatedAt, DEFAULT_AUTHOR } from '@/lib/blog';
import { LazyGMNotice } from '@/components/legal/LazyGMAttribution';

// Render in-app links (e.g. the series nav, /blog/...) as client-side Router
// navigations instead of full page reloads; external links open in a new tab.
const markdownComponents = {
  a: ({ href = '', children, ...props }) => (
    href.startsWith('/')
      ? <Link to={href} {...props}>{children}</Link>
      : <a href={href} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>
  ),
};

export default function BlogPost() {
  const { slug } = useParams();
  const { notes } = usePublishedPosts();
  const post = useMemo(() => (notes ? notes.find((n) => n.slug === slug) || null : null), [notes, slug]);
  const state = { loading: notes === null };
  // The rest of the series, next parts first, then earlier ones.
  const related = useMemo(() => {
    if (!post || !notes) return [];
    const same = notes.filter((n) => n.slug !== post.slug && n.fn?.series === post.fn?.series);
    const after = same.filter((n) => n.fn.part > post.fn.part).sort((x, y) => x.fn.part - y.fn.part);
    const before = same.filter((n) => n.fn.part < post.fn.part).sort((x, y) => y.fn.part - x.fn.part);
    return [...after, ...before].slice(0, 4);
  }, [notes, post]);

  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  useSeo(post ? {
    title: `${post.title} — GM/OS`,
    description: post.excerpt || undefined,
    path: `/blog/${post.slug}`,
    type: 'article',
    image: post.cover_image || undefined,
    imageAlt: post.title,
    publishedTime: post.published_at,
    author: post.author || DEFAULT_AUTHOR,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description: post.excerpt || undefined,
        image: post.cover_image ? [post.cover_image] : undefined,
        datePublished: post.published_at,
        dateModified: modifiedAt(post),
        author: articleAuthorLd(post.author),
        publisher: {
          '@type': 'Organization',
          name: 'GM/OS',
          logo: { '@type': 'ImageObject', url: 'https://gmos.app/og.png' },
        },
        articleSection: post.category || undefined,
        mainEntityOfPage: { '@type': 'WebPage', '@id': `https://gmos.app/blog/${post.slug}` },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Blog', item: 'https://gmos.app/blog' },
          { '@type': 'ListItem', position: 2, name: post.title, item: `https://gmos.app/blog/${post.slug}` },
        ],
      },
    ],
  } : { title: 'GM/OS Blog', path: `/blog/${slug}`, noindex: notes !== null });

  const read = post ? readingLabel(post.body) : '';

  return (
    <MarketingShell width={null}>
      {post && <ReadingProgress />}

      {state.loading ? (
        <p className="mk-wrap mk-label mk-muted" style={{ paddingTop: 64, paddingBottom: 64 }}>Loading…</p>
      ) : !post ? (
        <div className="mk-wrap" style={{ paddingTop: 64, paddingBottom: 96 }}>
          <h1 className="mk-h1">Post not found</h1>
          <p style={{ marginTop: 20 }}><Link to="/blog" className="mk-link">Back to Field notes →</Link></p>
        </div>
      ) : (
        <article>
          <header className="mk-wrap">
            <div style={{ paddingTop: 40, paddingBottom: 40, borderBottom: '1.5px solid var(--mk-line)' }}>
            <nav className="mk-label mk-muted" style={{ fontSize: 11, display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 32 }} aria-label="Breadcrumb">
              <Link to="/blog" style={{ textDecoration: 'none' }}>Field notes</Link>
              <span aria-hidden>/</span>
              <span>{post.fn?.series || post.category}</span>
              {post.fn && <><span aria-hidden>/</span><span>{post.fn.code}</span></>}
            </nav>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '32px 48px', alignItems: 'flex-end' }}>
              <div style={{ flex: '3 1 520px', minWidth: 0 }}>
                {post.fn && post.fn.parts > 1 && (
                  <p className="mk-label" style={{ margin: '0 0 16px' }}>
                    <span className="mk-tag" style={{ fontSize: 12 }}>Part {post.fn.part} of {post.fn.parts}</span>
                  </p>
                )}
                <h1 style={{ margin: 0, fontWeight: 850, fontStretch: '72%', fontSize: 'clamp(40px, 6vw, 80px)', lineHeight: 0.95, letterSpacing: '-0.03em' }}>{post.title}</h1>
                {post.excerpt && <p className="mk-lede" style={{ marginTop: 20, maxWidth: 680 }}>{post.excerpt}</p>}
                <p className="mk-mono mk-muted" style={{ margin: '20px 0 0', fontSize: 12 }}>
                  {[post.author && `By ${post.author}`, fmtDate(post.published_at), updatedAt(post) && `Updated ${fmtDate(updatedAt(post))}`, read].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div style={{ flex: '1 1 240px', maxWidth: 320, minWidth: 0 }}>
                <NoteCover note={post} />
              </div>
            </div>
            </div>
          </header>

          <div className="mk-wrap mk-wrap-narrow" style={{ paddingTop: 48 }}>
            <div className="mk-article">
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{post.body || ''}</ReactMarkdown>
            </div>

            {citesLazyGM(post) && (
              <aside aria-label="Source" className="mk-muted" style={{ marginTop: 40, fontSize: 13, lineHeight: 1.6 }}>
                <span className="mk-label" style={{ display: 'block', marginBottom: 6 }}>Source</span>
                {LAZY_GM_SOURCE} <LazyGMNotice linkClassName="underline underline-offset-2" />
              </aside>
            )}

            <div style={{ marginTop: 48, paddingTop: 20, borderTop: '1.5px solid var(--mk-line)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
              <ShareRow slug={post.slug} title={post.title} />
              <CtaButton location="blog_post">Try GM/OS free</CtaButton>
            </div>

            <NewsletterSignup source={`post:${post.slug}`} />
          </div>

          {related.length > 0 && (
            <section className="mk-wrap" style={{ paddingTop: 64, paddingBottom: 72 }}>
              <h2 className="mk-h2">More in {post.fn?.series || post.category}</h2>
              <div className="mk-cards">
                {related.map((n) => <NoteCard key={n.slug} note={n} />)}
              </div>
              <p style={{ marginTop: 32 }}><Link to="/blog" className="mk-link">All field notes →</Link></p>
            </section>
          )}
        </article>
      )}
    </MarketingShell>
  );
}
