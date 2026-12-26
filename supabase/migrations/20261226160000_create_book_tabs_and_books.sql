-- Migration: create public.book_tabs and public.books tables with RLS, indexes, triggers, and initial seed data.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.book_tabs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) > 0),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists book_tabs_user_id_idx
  on public.book_tabs (user_id);

create index if not exists book_tabs_sort_order_idx
  on public.book_tabs (sort_order, created_at);

create unique index if not exists book_tabs_unique_name_idx
  on public.book_tabs (
    coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(btrim(name))
  );

drop trigger if exists set_book_tabs_updated_at on public.book_tabs;
create trigger set_book_tabs_updated_at
  before update on public.book_tabs
  for each row
  execute function public.set_updated_at();

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references auth.users(id) on delete cascade,
  tab_id uuid null references public.book_tabs(id) on delete set null,
  title text not null check (char_length(btrim(title)) > 0),
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists books_tab_id_idx
  on public.books (tab_id);

create index if not exists books_user_id_idx
  on public.books (user_id);

create index if not exists books_sort_order_idx
  on public.books (sort_order, created_at);

drop trigger if exists set_books_updated_at on public.books;
create trigger set_books_updated_at
  before update on public.books
  for each row
  execute function public.set_updated_at();

-- Expose tables to PostgREST Data API
grant select, insert, update, delete on table public.book_tabs to anon, authenticated;
grant select, insert, update, delete on table public.books to anon, authenticated;

-- Enable Row Level Security
alter table public.book_tabs enable row level security;
alter table public.books enable row level security;

-- Authenticated user policies (matches ownership or pre-auth shared preview rows with user_id IS NULL)
drop policy if exists "book_tabs_select_authenticated" on public.book_tabs;
create policy "book_tabs_select_authenticated"
  on public.book_tabs
  for select
  to authenticated
  using ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "book_tabs_insert_authenticated" on public.book_tabs;
create policy "book_tabs_insert_authenticated"
  on public.book_tabs
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "book_tabs_update_authenticated" on public.book_tabs;
create policy "book_tabs_update_authenticated"
  on public.book_tabs
  for update
  to authenticated
  using ((select auth.uid()) = user_id or user_id is null)
  with check ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "book_tabs_delete_authenticated" on public.book_tabs;
create policy "book_tabs_delete_authenticated"
  on public.book_tabs
  for delete
  to authenticated
  using ((select auth.uid()) = user_id or user_id is null);

-- Pre-auth preview policies for anon role (drop once Supabase Auth login is enforced)
drop policy if exists "book_tabs_select_anon_preview" on public.book_tabs;
create policy "book_tabs_select_anon_preview"
  on public.book_tabs
  for select
  to anon
  using (user_id is null);

drop policy if exists "book_tabs_insert_anon_preview" on public.book_tabs;
create policy "book_tabs_insert_anon_preview"
  on public.book_tabs
  for insert
  to anon
  with check (user_id is null);

drop policy if exists "book_tabs_update_anon_preview" on public.book_tabs;
create policy "book_tabs_update_anon_preview"
  on public.book_tabs
  for update
  to anon
  using (user_id is null)
  with check (user_id is null);

drop policy if exists "book_tabs_delete_anon_preview" on public.book_tabs;
create policy "book_tabs_delete_anon_preview"
  on public.book_tabs
  for delete
  to anon
  using (user_id is null);

drop policy if exists "books_select_authenticated" on public.books;
create policy "books_select_authenticated"
  on public.books
  for select
  to authenticated
  using ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "books_insert_authenticated" on public.books;
create policy "books_insert_authenticated"
  on public.books
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "books_update_authenticated" on public.books;
create policy "books_update_authenticated"
  on public.books
  for update
  to authenticated
  using ((select auth.uid()) = user_id or user_id is null)
  with check ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "books_delete_authenticated" on public.books;
create policy "books_delete_authenticated"
  on public.books
  for delete
  to authenticated
  using ((select auth.uid()) = user_id or user_id is null);

drop policy if exists "books_select_anon_preview" on public.books;
create policy "books_select_anon_preview"
  on public.books
  for select
  to anon
  using (user_id is null);

drop policy if exists "books_insert_anon_preview" on public.books;
create policy "books_insert_anon_preview"
  on public.books
  for insert
  to anon
  with check (user_id is null);

drop policy if exists "books_update_anon_preview" on public.books;
create policy "books_update_anon_preview"
  on public.books
  for update
  to anon
  using (user_id is null)
  with check (user_id is null);

drop policy if exists "books_delete_anon_preview" on public.books;
create policy "books_delete_anon_preview"
  on public.books
  for delete
  to anon
  using (user_id is null);

-- Seed default subject tabs and sample book if tables are empty
insert into public.book_tabs (name, sort_order)
select v.name, v.sort_order
from (
  values
    ('국어', 0),
    ('영어', 1),
    ('수학', 2),
    ('사회', 3),
    ('과학', 4),
    ('한국사', 5)
) as v(name, sort_order)
where not exists (select 1 from public.book_tabs);

insert into public.books (title, tab_id, sort_order)
select '개념완성 통합과학2', t.id, 0
from public.book_tabs t
where t.name = '과학'
  and not exists (select 1 from public.books)
limit 1;
