-- Apply after creating the private `project-files` bucket.
do $$
begin
  if not exists (
    select 1
    from storage.buckets
    where id = 'project-files'
  ) then
    raise exception 'Create the project-files bucket before applying this migration.';
  end if;

  update storage.buckets
  set
    file_size_limit = 10485760,
    allowed_mime_types = array['text/markdown', 'text/plain']::text[]
  where id = 'project-files';
end;
$$;
