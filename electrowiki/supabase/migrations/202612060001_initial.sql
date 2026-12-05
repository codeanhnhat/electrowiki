-- ElectroWiki initial schema
-- Apply this migration in the Supabase SQL Editor or via Supabase CLI.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Thành viên',
  role text not null default 'reader' check (role in ('reader', 'editor', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(left(new.raw_user_meta_data->>'display_name', 60), ''), 'Thành viên')
  ) on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.is_admin_mfa()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    and coalesce((select auth.jwt()->>'aal'), 'aal1') = 'aal2';
$$;

create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 8 and 160),
  slug text not null unique,
  category text not null check (char_length(category) between 2 and 80),
  summary text not null check (char_length(summary) between 20 and 500),
  body text not null check (char_length(body) between 80 and 60000),
  status text not null default 'pending' check (status in ('draft', 'pending', 'published', 'rejected')),
  moderation_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_status_published_idx on public.articles(status, published_at desc);
create index if not exists articles_author_idx on public.articles(author_id, created_at desc);
create index if not exists articles_category_idx on public.articles(category);

create or replace function public.moderate_article(
  p_article_id uuid,
  p_status text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin_mfa() then
    raise exception 'Administrator MFA (AAL2) is required';
  end if;
  if p_status not in ('published', 'rejected', 'draft') then
    raise exception 'Invalid moderation status';
  end if;
  update public.articles
  set status = p_status,
      moderation_note = nullif(left(p_note, 1000), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      published_at = case when p_status = 'published' then now() else null end
  where id = p_article_id;
  if not found then raise exception 'Article not found'; end if;
end;
$$;
revoke all on function public.moderate_article(uuid, text, text) from public;
grant execute on function public.moderate_article(uuid, text, text) to authenticated;

create table if not exists public.article_revisions (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  changed_by uuid references public.profiles(id) on delete set null,
  old_title text not null,
  old_summary text not null,
  old_body text not null,
  old_status text not null,
  created_at timestamptz not null default now()
);

create or replace function public.capture_article_revision()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.title is distinct from new.title
    or old.summary is distinct from new.summary
    or old.body is distinct from new.body
    or old.status is distinct from new.status then
    insert into public.article_revisions (article_id, changed_by, old_title, old_summary, old_body, old_status)
    values (old.id, auth.uid(), old.title, old.summary, old.body, old.status);
  end if;
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists articles_revision_trigger on public.articles;
create trigger articles_revision_trigger
before update on public.articles
for each row execute procedure public.capture_article_revision();

create table if not exists public.article_attachments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id) on delete restrict,
  original_name text not null check (char_length(original_name) <= 180),
  storage_path text not null unique,
  size_bytes bigint not null check (size_bytes > 0 and size_bytes <= 20971520),
  mime_type text not null default 'application/octet-stream',
  file_kind text not null default 'model_or_resource' check (file_kind in ('datasheet', 'model_or_resource')),
  created_at timestamptz not null default now()
);
create index if not exists article_attachments_article_idx on public.article_attachments(article_id);


create table if not exists public.article_edit_proposals (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.articles(id) on delete cascade,
  proposed_by uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 8 and 160),
  category text not null check (char_length(category) between 2 and 80),
  summary text not null check (char_length(summary) between 20 and 500),
  body text not null check (char_length(body) between 80 and 60000),
  base_updated_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderation_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists article_edit_proposals_status_idx on public.article_edit_proposals(status, created_at desc);
create index if not exists article_edit_proposals_article_idx on public.article_edit_proposals(article_id, created_at desc);

create or replace function public.review_article_proposal(
  p_proposal_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  proposal public.article_edit_proposals%rowtype;
begin
  if not public.is_admin_mfa() then
    raise exception 'Administrator MFA (AAL2) is required';
  end if;
  if p_decision not in ('approved', 'rejected') then
    raise exception 'Invalid proposal decision';
  end if;
  select * into proposal
  from public.article_edit_proposals
  where id = p_proposal_id and status = 'pending'
  for update;
  if not found then raise exception 'Proposal not found or already reviewed'; end if;

  if p_decision = 'approved' then
    update public.articles
    set title = proposal.title,
        category = proposal.category,
        summary = proposal.summary,
        body = proposal.body
    where id = proposal.article_id
      and status = 'published'
      and updated_at = proposal.base_updated_at;
    if not found then
      raise exception 'Proposal is based on an outdated article version';
    end if;
  end if;

  update public.article_edit_proposals
  set status = p_decision,
      moderation_note = nullif(left(p_note, 1000), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_proposal_id;
end;
$$;
revoke all on function public.review_article_proposal(uuid, text, text) from public;
grant execute on function public.review_article_proposal(uuid, text, text) to authenticated;

-- Restrict profile updates to the display name. A user's role cannot be self-edited.
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant select (id, display_name) on public.profiles to anon;
grant update (display_name) on public.profiles to authenticated;

revoke all on public.articles from anon, authenticated;
grant select on public.articles to anon, authenticated;
grant insert (author_id, title, slug, category, summary, body, status) on public.articles to authenticated;
grant update (title, category, summary, body, status) on public.articles to authenticated;

revoke all on public.article_revisions from anon, authenticated;
grant select on public.article_revisions to authenticated;

revoke all on public.article_attachments from anon, authenticated;
revoke all on public.article_edit_proposals from anon, authenticated;
grant select on public.article_attachments to anon, authenticated;
grant insert on public.article_attachments to authenticated;
grant select on public.article_edit_proposals to authenticated;
grant insert (article_id, proposed_by, title, category, summary, body, base_updated_at, status) on public.article_edit_proposals to authenticated;

alter table public.profiles enable row level security;
alter table public.articles enable row level security;
alter table public.article_revisions enable row level security;
alter table public.article_attachments enable row level security;
alter table public.article_edit_proposals enable row level security;

drop policy if exists "profiles_read_self_or_admin" on public.profiles;
create policy "profiles_read_display_names"
on public.profiles for select to anon, authenticated
using (true);

create policy "profiles_update_own_display_name"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "articles_read_published_or_owner_or_admin"
on public.articles for select to anon, authenticated
using (status = 'published' or author_id = (select auth.uid()) or (select public.is_admin_mfa()));

create policy "articles_insert_as_owner"
on public.articles for insert to authenticated
with check (
  author_id = (select auth.uid())
  and status in ('draft', 'pending')
);

create policy "articles_update_own_unpublished"
on public.articles for update to authenticated
using (
  author_id = (select auth.uid())
  and status in ('draft', 'rejected')
)
with check (
  author_id = (select auth.uid())
  and status in ('draft', 'pending')
);

create policy "articles_admin_update"
on public.articles for update to authenticated
using ((select public.is_admin_mfa()))
with check ((select public.is_admin_mfa()));

create policy "articles_admin_delete"
on public.articles for delete to authenticated
using ((select public.is_admin_mfa()));

grant delete on public.articles to authenticated;

create policy "revisions_read_owner_or_admin"
on public.article_revisions for select to authenticated
using (
  exists (
    select 1 from public.articles a
    where a.id = article_id and (a.author_id = (select auth.uid()) or (select public.is_admin_mfa()))
  )
);


create policy "proposals_read_author_or_admin"
on public.article_edit_proposals for select to authenticated
using (proposed_by = (select auth.uid()) or (select public.is_admin_mfa()));

create policy "proposals_insert_for_published_article"
on public.article_edit_proposals for insert to authenticated
with check (
  proposed_by = (select auth.uid())
  and status = 'pending'
  and exists (
    select 1 from public.articles a
    where a.id = article_id and a.status = 'published'
  )
);

create policy "attachments_read_if_article_visible"
on public.article_attachments for select to anon, authenticated
using (
  exists (
    select 1 from public.articles a
    where a.id = article_id
      and (a.status = 'published' or a.author_id = (select auth.uid()) or (select public.is_admin_mfa()))
  )
);

create policy "attachments_insert_for_own_article"
on public.article_attachments for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and (storage.foldername(storage_path))[1] = (select auth.uid())::text
  and (storage.foldername(storage_path))[2] = article_id::text
  and exists (
    select 1 from public.articles a
    where a.id = article_id and a.author_id = (select auth.uid())
  )
  and exists (
    select 1 from storage.objects o
    where o.bucket_id = 'article-files' and o.name = storage_path
  )
);

-- Private bucket: download links are generated by the API after article visibility checks.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'article-files', 'article-files', false, 20971520,
  array['application/pdf','application/zip','application/x-7z-compressed','model/stl','model/obj','model/step','application/step','model/iges','application/iges','model/gltf-binary','model/gltf+json','image/svg+xml','image/png','image/jpeg','image/webp','image/vnd.dxf','image/vnd.dwg','application/dxf','application/acad','text/plain','text/csv','application/json','application/octet-stream']
)
on conflict (id) do update set public = false, file_size_limit = 20971520;

create policy "users_upload_to_own_folder"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'article-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and lower(name) ~ '\.(pdf|zip|7z|stl|obj|mtl|step|stp|iges|igs|glb|gltf|svg|png|jpg|jpeg|webp|dxf|dwg|ino|sch|brd|kicad_sch|kicad_pcb|txt|csv|json)$'
  and exists (
    select 1 from public.articles a
    where a.id::text = (storage.foldername(name))[2]
      and a.author_id = (select auth.uid())
      and a.status in ('draft', 'pending', 'rejected')
  )
  and (
    select count(*) from storage.objects existing
    where existing.bucket_id = 'article-files'
      and (storage.foldername(existing.name))[1] = (select auth.uid())::text
      and (storage.foldername(existing.name))[2] = (storage.foldername(name))[2]
  ) < 10
);

create policy "users_read_own_uploaded_files"
on storage.objects for select to authenticated
using (
  bucket_id = 'article-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "users_delete_own_uploaded_files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'article-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.articles a
    where a.id::text = (storage.foldername(name))[2]
      and a.author_id = (select auth.uid())
      and a.status in ('draft', 'pending', 'rejected')
  )
);

create policy "read_files_for_visible_articles"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'article-files'
  and exists (
    select 1
    from public.article_attachments att
    join public.articles a on a.id = att.article_id
    where att.storage_path = name
      and (a.status = 'published' or a.author_id = (select auth.uid()) or (select public.is_admin_mfa()))
  )
);

-- Keep the Supabase Auth publishable key in the app. Never expose service_role keys.
