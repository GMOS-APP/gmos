-- Uploads: size and type limits, per-user folders, and a lookup for account export/erasure.
--
-- UploadFile (src/api/entities.js) used to put every file at the root of the public 'uploads'
-- bucket with no size or type limit. From now on:
--   * the bucket takes images only (PNG, JPEG, WebP, GIF), up to 10 MB each. The limits apply
--     to new uploads; files already stored are untouched and keep their public URLs;
--   * the app stores new files under '<user id>/<file>';
--   * signed-in users can write only inside their own folder: insert there, and update or
--     delete only their own folder or files they uploaded (owner_id). New root-level inserts are
--     still allowed for now, so a browser tab still running the previous build can upload until
--     it reloads; drop that allowance in a later migration once no deployed client uses it;
--   * anonymous users can't write to the bucket at all.
-- Public read is not touched (the bucket's 'public' flag and any SELECT policy stay as they are).
--
-- The storage policies on production aren't in the schema snapshot, so this only adds
-- RESTRICTIVE policies (they AND with whatever permissive policies exist and only narrow access
-- to the 'uploads' bucket) plus two permissive own-folder policies, all with new names. Nothing
-- existing is dropped. Everything is skipped if the storage schema isn't there.
--
-- public.user_upload_objects(uuid) lists a user's files in the bucket (their folder plus legacy
-- root-level files whose owner_id is theirs). It is service-role only and used by export-account
-- and delete-account.

do $$
begin
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null then
    raise notice 'storage schema not found: skipping upload limits and policies';
    return;
  end if;

  update storage.buckets
     set file_size_limit = 10485760,
         allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
   where id = 'uploads';

  -- Signed-in users: new files go in their own folder (or, for now, the root).
  drop policy if exists "uploads_insert_own_folder_only" on storage.objects;
  create policy "uploads_insert_own_folder_only" on storage.objects
    as restrictive for insert to authenticated
    with check (
      bucket_id <> 'uploads'
      or (storage.foldername(name))[1] = (select auth.uid())::text
      or position('/' in name) = 0
    );

  drop policy if exists "uploads_update_own_files_only" on storage.objects;
  create policy "uploads_update_own_files_only" on storage.objects
    as restrictive for update to authenticated
    using (
      bucket_id <> 'uploads'
      or (storage.foldername(name))[1] = (select auth.uid())::text
      or owner_id = (select auth.uid())::text
    )
    with check (
      bucket_id <> 'uploads'
      or (storage.foldername(name))[1] = (select auth.uid())::text
    );

  drop policy if exists "uploads_delete_own_files_only" on storage.objects;
  create policy "uploads_delete_own_files_only" on storage.objects
    as restrictive for delete to authenticated
    using (
      bucket_id <> 'uploads'
      or (storage.foldername(name))[1] = (select auth.uid())::text
      or owner_id = (select auth.uid())::text
    );

  -- Anonymous users never write to the bucket.
  drop policy if exists "uploads_no_anon_insert" on storage.objects;
  create policy "uploads_no_anon_insert" on storage.objects
    as restrictive for insert to anon
    with check (bucket_id <> 'uploads');

  drop policy if exists "uploads_no_anon_update" on storage.objects;
  create policy "uploads_no_anon_update" on storage.objects
    as restrictive for update to anon
    using (bucket_id <> 'uploads')
    with check (bucket_id <> 'uploads');

  drop policy if exists "uploads_no_anon_delete" on storage.objects;
  create policy "uploads_no_anon_delete" on storage.objects
    as restrictive for delete to anon
    using (bucket_id <> 'uploads');

  -- Permissive: a signed-in user may upload into, and delete from, their own folder.
  drop policy if exists "uploads_own_folder_insert" on storage.objects;
  create policy "uploads_own_folder_insert" on storage.objects
    for insert to authenticated
    with check (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);

  drop policy if exists "uploads_own_folder_delete" on storage.objects;
  create policy "uploads_own_folder_delete" on storage.objects
    for delete to authenticated
    using (bucket_id = 'uploads' and (storage.foldername(name))[1] = (select auth.uid())::text);
end
$$;

-- A user's files in the 'uploads' bucket: everything in their folder, plus legacy root-level
-- files they uploaded (owner_id). Service role only (export-account, delete-account).
create or replace function public.user_upload_objects(p_user uuid)
returns table (name text, size bigint, mimetype text, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  if p_user is null then
    return;
  end if;
  return query
    select o.name::text,
           nullif(o.metadata ->> 'size', '')::bigint,
           (o.metadata ->> 'mimetype')::text,
           o.created_at
      from storage.objects o
     where o.bucket_id = 'uploads'
       and (o.name like p_user::text || '/%' or o.owner_id = p_user::text)
     order by o.created_at;
end;
$$;

revoke all on function public.user_upload_objects(uuid) from public, anon, authenticated;
grant execute on function public.user_upload_objects(uuid) to service_role;
