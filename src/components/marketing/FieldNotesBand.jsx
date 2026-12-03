import React from 'react';
import { Link } from 'react-router-dom';
import NoteCover from '@/components/blog/NoteCover';
import NoteCard from '@/components/blog/NoteCard';
import NewsletterSignup from '@/components/blog/NewsletterSignup';
import { usePublishedPosts } from '@/components/blog/usePublishedPosts';
import { readingLabel } from '@/lib/blog';
import { shortDate } from '@/lib/fieldNotes';
import D20 from '@/components/mascot/D20';

/** A large featured note: the accent cover beside its title and excerpt. */
export function FeaturedNote({ note, kicker = 'Latest' }) {
  const read = readingLabel(note.body);
  return (
    <Link to={`/blog/${note.slug}`} className="mk-featured" style={{ textDecoration: 'none', display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'stretch' }}>
      <div style={{ flex: '3 1 480px', minWidth: 0 }}>
        <NoteCover note={note} size="feature" />
      </div>
      <div style={{ flex: '2 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 16 }}>
        <span className="mk-label mk-muted" style={{ letterSpacing: '0.1em' }}>{kicker}{note.fn?.series ? ` · ${note.fn.series}` : ''}</span>
        <span style={{ fontWeight: 800, fontSize: 'clamp(30px, 3.4vw, 44px)', lineHeight: 1.04, letterSpacing: '-0.02em' }}>{note.title}</span>
        {note.excerpt && <span className="mk-body" style={{ fontSize: 18, lineHeight: 1.55 }}>{note.excerpt}</span>}
        <span className="mk-mono mk-muted" style={{ fontSize: 12 }}>
          {[note.author && `By ${note.author}`, shortDate(note.published_at), read].filter(Boolean).join(' · ')}
        </span>
        <span className="mk-link">Read the article →</span>
      </div>
    </Link>
  );
}

/**
 * The landing page's blog section: the only band in the opposite tone (dark on
 * the light theme, light in the dark theme), so it reads as a publication.
 */
export default function FieldNotesBand({ num = '04' }) {
  const { notes, series } = usePublishedPosts();
  if (!notes || notes.length === 0) return null;
  const [lead, ...rest] = notes;
  const multi = series.filter((s) => s.count > 1).length;

  return (
    <section aria-labelledby="fn-title" className="mk-inv">
      <div className="mk-wrap" style={{ paddingBottom: 72 }}>
        <div className="mk-inv-rule" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px 32px', alignItems: 'center', padding: '18px 0', borderBottom: '1px solid' }}>
          <span className="mk-label">{num} — The GM/OS blog</span>
          <span className="mk-label mk-muted">
            {notes.length} articles{multi > 0 ? ` · ${multi} series` : ''}
          </span>
          <div style={{ marginLeft: 'auto' }}>
            <NewsletterSignup source="landing" inline />
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, margin: '36px 0 32px' }}>
          <div>
            <h2 id="fn-title" className="mk-fn-title" style={{ margin: 0 }}>Field notes</h2>
            <p className="mk-body" style={{ margin: '10px 0 0', fontSize: 17 }}>New articles for game masters, filed by D20.</p>
          </div>
          <D20 pose="hello" height={140} className="mk-d20-notes" />
        </div>

        <div className="mk-inv-rule" style={{ paddingBottom: 40, borderBottom: '1px solid' }}>
          <FeaturedNote note={lead} />
        </div>

        {rest.length > 0 && (
          <div className="mk-cards" style={{ paddingTop: 40 }}>
            {rest.slice(0, 4).map((n) => <NoteCard key={n.slug} note={n} />)}
          </div>
        )}
        <Link to="/blog" className="mk-inv-cta" style={{ marginTop: 36 }}>Read all {notes.length} field notes →</Link>
      </div>
    </section>
  );
}
