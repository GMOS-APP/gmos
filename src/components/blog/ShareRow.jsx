import React, { useState } from 'react';
import { BLOG_SITE } from '@/lib/blog';

// Share controls for a post: copy link, X/Twitter, Facebook, Reddit.
export default function ShareRow({ slug, title }) {
  const [copied, setCopied] = useState(false);
  const url = `${BLOG_SITE}/blog/${slug}`;
  const t = encodeURIComponent(title || '');
  const u = encodeURIComponent(url);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  const open = (href) => window.open(href, '_blank', 'noopener,noreferrer,width=600,height=540');

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
      <span className="mk-label mk-muted" style={{ fontSize: 11, marginRight: 4 }}>Share</span>
      <button type="button" className="mk-btn-line" onClick={copy} aria-live="polite">{copied ? 'Copied ✓' : 'Copy link'}</button>
      <button type="button" className="mk-btn-line" onClick={() => open(`https://twitter.com/intent/tweet?text=${t}&url=${u}`)} aria-label="Share on X">X</button>
      <button type="button" className="mk-btn-line" onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${u}`)} aria-label="Share on Facebook">Facebook</button>
      <button type="button" className="mk-btn-line" onClick={() => open(`https://www.reddit.com/submit?url=${u}&title=${t}`)} aria-label="Share on Reddit">Reddit</button>
    </div>
  );
}
