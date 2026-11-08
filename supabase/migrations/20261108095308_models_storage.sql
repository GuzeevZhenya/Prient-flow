-- Спринт 3.2 — бакет моделей и превью. Путь: {workspace_id}/{asset_id}/…

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'models',
  'models',
  false,
  52428800,
  array[
    'model/stl',
    'application/sla',
    'application/octet-stream',
    'text/plain',
    'image/png',
    'image/jpeg'
  ]
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "models select own workspace"
on storage.objects for select to authenticated
using (
  bucket_id = 'models'
  and (storage.foldername(name))[1] in (
    select id::text from workspaces where owner_id = auth.uid()
  )
);

create policy "models insert own workspace"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'models'
  and (storage.foldername(name))[1] in (
    select id::text from workspaces where owner_id = auth.uid()
  )
);

create policy "models update own workspace"
on storage.objects for update to authenticated
using (
  bucket_id = 'models'
  and (storage.foldername(name))[1] in (
    select id::text from workspaces where owner_id = auth.uid()
  )
)
with check (
  bucket_id = 'models'
  and (storage.foldername(name))[1] in (
    select id::text from workspaces where owner_id = auth.uid()
  )
);

create policy "models delete own workspace"
on storage.objects for delete to authenticated
using (
  bucket_id = 'models'
  and (storage.foldername(name))[1] in (
    select id::text from workspaces where owner_id = auth.uid()
  )
);
