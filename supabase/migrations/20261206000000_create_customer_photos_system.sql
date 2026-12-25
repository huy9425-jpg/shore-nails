-- ============================================================================
-- SHORE NAILS — CUSTOMER PHOTOS MANAGEMENT SYSTEM MIGRATION
-- ============================================================================
-- Creates:
-- 1. `customer_photos` table for real salon customer nail photos
-- 2. Automatic updated_at trigger
-- 3. Privacy-safe public view `public_customer_photos`
-- 4. Row Level Security (RLS) policies (public sees only published photos)
-- 5. Supabase Realtime publication for instant admin synchronization
--
-- Note: Reuses the existing 'gallery' Supabase Storage bucket under the
-- `customer-photos/` object key prefix (does not recreate existing buckets).
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Create customer_photos table
-- ----------------------------------------------------------------------------
create table if not exists public.customer_photos (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique check (char_length(btrim(storage_path)) > 0),
  image_url text not null check (image_url like 'http%'),
  caption text check (caption is null or char_length(btrim(caption)) <= 160),
  alt_text text check (alt_text is null or char_length(btrim(alt_text)) <= 250),
  width integer not null default 1200 check (width > 0),
  height integer not null default 1200 check (height > 0),
  file_size integer check (file_size is null or file_size > 0),
  mime_type text not null default 'image/webp',
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes for fast public carousel loads and admin management
create index if not exists idx_customer_photos_published_order
  on public.customer_photos (is_published, display_order, created_at desc);

create index if not exists idx_customer_photos_created_at
  on public.customer_photos (created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Automatic updated_at trigger
-- ----------------------------------------------------------------------------
create or replace function public.handle_customer_photos_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_customer_photos_updated_at on public.customer_photos;
create trigger trg_customer_photos_updated_at
  before update on public.customer_photos
  for each row
  execute function public.handle_customer_photos_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Privacy-safe public view
-- ----------------------------------------------------------------------------
create or replace view public.public_customer_photos as
select
  id,
  image_url,
  caption,
  coalesce(alt_text, caption, 'Real customer nail design at Shore Nails') as alt_text,
  width,
  height,
  display_order,
  created_at
from public.customer_photos
where is_published = true
order by display_order asc, created_at desc;

-- ----------------------------------------------------------------------------
-- 4. Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
alter table public.customer_photos enable row level security;

-- Public visitors can view ONLY published customer photos
drop policy if exists "Public visitors can view published customer photos" on public.customer_photos;
create policy "Public visitors can view published customer photos"
  on public.customer_photos
  for select
  to anon, authenticated
  using (is_published = true);

-- Authenticated admins can manage all customer photos
drop policy if exists "Admins can manage all customer photos" on public.customer_photos;
create policy "Admins can manage all customer photos"
  on public.customer_photos
  for all
  to authenticated
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 5. Supabase Realtime Publication
-- ----------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'customer_photos'
  ) then
    alter publication supabase_realtime add table public.customer_photos;
  end if;
end;
$$;
