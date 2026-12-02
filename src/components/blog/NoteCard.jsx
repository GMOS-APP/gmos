import React from 'react';
import { Link } from 'react-router-dom';
import NoteCover from '@/components/blog/NoteCover';
import { readingLabel } from '@/lib/blog';
import { shortDate } from '@/lib/fieldNotes';

/** A field note as a portrait cover with its title, date and read time. */
export default function NoteCard({ note, showExcerpt = false }) {
  const read = readingLabel(note.body);
  return (
    <Link to={`/blog/${note.slug}`} className="mk-card">
      <NoteCover note={note} />
      <span className="mk-card-title">{note.fn?.short || note.title}</span>
      {showExcerpt && note.excerpt && (
        <span className="mk-body" style={{ fontSize: 15, lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {note.excerpt}
        </span>
      )}
      <span className="mk-mono mk-muted" style={{ fontSize: 12 }}>
        {[note.fn?.code, shortDate(note.published_at), read].filter(Boolean).join(' · ')}
      </span>
    </Link>
  );
}
