import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/api/supabaseClient';
import { buildFieldNotes } from '@/lib/fieldNotes';

export const POST_FIELDS = 'slug, title, excerpt, body, category, author, cover_image, published_at, updated_at';

/**
 * Every published post, decorated as field notes (series code, part, short
 * title). `notes` is null while loading. Series codes need the full list, so
 * this always loads all posts; there are only a few dozen.
 */
export function usePublishedPosts() {
  const [posts, setPosts] = useState(null);
  useEffect(() => {
    let active = true;
    supabase
      .from('blog_posts')
      .select(POST_FIELDS)
      .eq('published', true)
      .order('published_at', { ascending: false })
      .then(({ data }) => { if (active) setPosts(data || []); });
    return () => { active = false; };
  }, []);
  return useMemo(() => {
    if (posts === null) return { notes: null, series: [] };
    return buildFieldNotes(posts);
  }, [posts]);
}

/**
 * The newest `limit` published posts — title, slug and date only — for small
 * lists such as the welcome screen's GM tips. `posts` is null while loading.
 */
export function useLatestPosts(limit = 3) {
  const [posts, setPosts] = useState(null);
  useEffect(() => {
    let active = true;
    supabase
      .from('blog_posts')
      .select('slug, title, published_at')
      .eq('published', true)
      .order('published_at', { ascending: false })
      .limit(limit)
      .then(({ data }) => { if (active) setPosts(data || []); });
    return () => { active = false; };
  }, [limit]);
  return posts;
}
