-- Scheduled publishing for the blog: a published post stays hidden from readers
-- until its published_at. Every public reader (the app, /rss.xml, /sitemap.xml,
-- the build-time prerender) uses the anon key, so this policy is the one gate.
-- The admin console reads and writes with the service role and still sees all posts.
drop policy if exists "Read published blog posts" on public.blog_posts;
create policy "Read published blog posts" on public.blog_posts
  for select
  using (published = true and published_at is not null and published_at <= now());
