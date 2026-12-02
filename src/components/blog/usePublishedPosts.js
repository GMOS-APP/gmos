import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/api/supabaseClient';
import { buildFieldNotes } from '@/lib/fieldNotes';

export const POST_FIELDS = 'slug, title, excerpt, body, category, author, cover_image, published_at';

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
