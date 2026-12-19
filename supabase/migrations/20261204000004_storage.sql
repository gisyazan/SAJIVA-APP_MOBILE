-- SAJIVA | Migration 4: Storage bucket + policy
-- Konvensi path file: <user_id>/<nama-file>   (folder pertama = auth.uid())
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('avatars',        'avatars',        true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('vendor-logos',   'vendor-logos',   true, 2097152, array['image/jpeg','image/png','image/webp']),
  ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "public read sajiva images" on storage.objects for select to anon, authenticated
  using (bucket_id in ('avatars','vendor-logos','product-images'));

create policy "own folder insert" on storage.objects for insert to authenticated
  with check (
    (storage.foldername(name))[1] = auth.uid()::text
    and (bucket_id = 'avatars'
         or (bucket_id in ('vendor-logos','product-images') and public.is_seller()))
  );

create policy "own folder update" on storage.objects for update to authenticated
  using (
    (storage.foldername(name))[1] = auth.uid()::text
    and bucket_id in ('avatars','vendor-logos','product-images')
  )
  with check ((storage.foldername(name))[1] = auth.uid()::text);

create policy "own folder delete" on storage.objects for delete to authenticated
  using (
    (storage.foldername(name))[1] = auth.uid()::text
    and bucket_id in ('avatars','vendor-logos','product-images')
  );
