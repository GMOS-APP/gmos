import React from 'react';
import { Link } from 'react-router-dom';
import { useLatestPosts } from '@/components/blog/usePublishedPosts';
import Panel from './Panel';

const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '');

/** The newest posts from the blog (GM tips & guides). */
export default function TipsPanel() {
  const posts = useLatestPosts(3);
  if (posts && posts.length === 0) return null;

  return (
    <Panel
      title="GM tips"
      action={<Link to="/blog" className="text-xs text-amber-600 dark:text-amber-400 hover:underline">All posts</Link>}
    >
      {posts === null ? (
        <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-5 rounded-sm bg-zinc-100 dark:bg-zinc-800/60 animate-pulse" />)}</div>
      ) : (
        <ul className="space-y-2.5">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link to={`/blog/${p.slug}`} className="group block">
                <span className="block text-sm text-zinc-800 dark:text-zinc-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 leading-snug line-clamp-2">{p.title}</span>
                <span className="text-[11px] font-mono text-zinc-500">{fmt(p.published_at)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
