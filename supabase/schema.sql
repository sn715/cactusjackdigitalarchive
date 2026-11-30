-- Art is Derivative — Supabase schema
-- Run in the Supabase SQL editor. Column names are the snake_case of the
-- TypeScript fields in src/types.ts (the backend maps between them).

create table if not exists public.users (
  id uuid primary key references auth.users on delete cascade,
  email text,
  name text,
  role text not null default 'contributor' check (role in ('viewer', 'contributor', 'admin'))
);

-- Profile row for every new auth user.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email, name) values (new.id, new.email, split_part(new.email, '@', 1))
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin');
$$;
create or replace function public.can_contribute() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role in ('contributor', 'admin'));
$$;

create table if not exists public.nodes (
  id text primary key,
  title text not null,
  type text not null check (type in ('Person', 'Work', 'Brand', 'Place', 'Event')),
  categories text[] not null default '{}',
  year_start int,
  year_end int,
  image text not null,
  thumb text,
  alt text not null check (length(trim(alt)) > 0),
  short text not null default '',
  long text not null default '',
  sources jsonb not null default '[]',
  tags text[] not null default '{}',
  visibility text not null default 'private' check (visibility in ('private', 'pending', 'public')),
  owner_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.edges (
  id text primary key,
  source text not null references public.nodes on delete cascade,
  target text not null references public.nodes on delete cascade,
  type text not null check (type in ('Inspired by', 'Sampled', 'Collaborated with', 'Designed for', 'Referenced', 'Founded', 'Member of', 'Created')),
  note text not null default '',
  visibility text not null default 'private' check (visibility in ('private', 'pending', 'public')),
  owner_id text not null,
  created_at timestamptz not null default now()
);
create index if not exists edges_source_idx on public.edges (source);
create index if not exists edges_target_idx on public.edges (target);

create table if not exists public.journeys (
  id text primary key,
  title text not null,
  description text not null default '',
  curator text not null default '',
  cover text references public.nodes on delete set null,
  visibility text not null default 'private' check (visibility in ('private', 'pending', 'public')),
  owner_id text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.journey_stops (
  journey_id text not null references public.journeys on delete cascade,
  position int not null,
  node_id text not null references public.nodes on delete cascade,
  note text not null default '',
  primary key (journey_id, position)
);

create table if not exists public.review_queue (
  id text primary key,
  kind text not null check (kind in ('node', 'edge', 'journey', 'suggestion')),
  target_id text not null,
  submitted_by text not null,
  submitter_name text not null default '',
  message text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  user_id text not null,
  text text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- row level security
-- Anyone can read public rows; owners see their own; admins see everything.
-- Contributors can create and edit their own private/pending rows, but only admins can make anything public.

alter table public.users enable row level security;
alter table public.nodes enable row level security;
alter table public.edges enable row level security;
alter table public.journeys enable row level security;
alter table public.journey_stops enable row level security;
alter table public.review_queue enable row level security;
alter table public.notifications enable row level security;

create policy "own profile" on public.users for select using (id = auth.uid() or public.is_admin());
create policy "admins manage roles" on public.users for update using (public.is_admin());

do $$
declare t text;
begin
  foreach t in array array['nodes', 'edges', 'journeys'] loop
    execute format($f$
      create policy "%1$s read" on public.%1$s for select
        using (visibility = 'public' or owner_id = auth.uid()::text or public.is_admin());
      create policy "%1$s insert" on public.%1$s for insert
        with check (public.can_contribute() and owner_id = auth.uid()::text and (visibility <> 'public' or public.is_admin()));
      create policy "%1$s update" on public.%1$s for update
        using ((owner_id = auth.uid()::text and visibility <> 'public') or public.is_admin())
        with check (visibility <> 'public' or public.is_admin());
      create policy "%1$s delete" on public.%1$s for delete
        using ((owner_id = auth.uid()::text and visibility = 'private') or public.is_admin());
    $f$, t);
  end loop;
end $$;

create policy "stops read" on public.journey_stops for select using (
  exists (select 1 from public.journeys j where j.id = journey_id
          and (j.visibility = 'public' or j.owner_id = auth.uid()::text or public.is_admin())));
create policy "stops write" on public.journey_stops for all using (
  exists (select 1 from public.journeys j where j.id = journey_id
          and ((j.owner_id = auth.uid()::text and j.visibility <> 'public') or public.is_admin())));

-- Visitors who aren't signed in can propose a node (with its connections) or suggest an edit. All arrive pending, authored by 'guest'.
create policy "nodes guest insert" on public.nodes for insert
  with check (auth.uid() is null and owner_id = 'guest' and visibility in ('private', 'pending'));
create policy "nodes guest submit" on public.nodes for update
  using (auth.uid() is null and owner_id = 'guest' and visibility = 'private')
  with check (owner_id = 'guest' and visibility = 'pending');
create policy "edges guest insert" on public.edges for insert
  with check (auth.uid() is null and owner_id = 'guest' and visibility in ('private', 'pending'));
create policy "edges guest submit" on public.edges for update
  using (auth.uid() is null and owner_id = 'guest' and visibility = 'private')
  with check (owner_id = 'guest' and visibility = 'pending');
create policy "review guest submit" on public.review_queue for insert
  with check (auth.uid() is null and submitted_by = 'guest' and status = 'pending' and kind in ('node', 'edge', 'suggestion'));

create policy "review read" on public.review_queue for select using (submitted_by = auth.uid()::text or public.is_admin());
create policy "review submit" on public.review_queue for insert
  with check (submitted_by = auth.uid()::text and status = 'pending');
create policy "review resolve" on public.review_queue for update using (public.is_admin());

create policy "notes read" on public.notifications for select using (user_id = auth.uid()::text or public.is_admin());
create policy "notes create" on public.notifications for insert with check (public.is_admin());
create policy "notes mark read" on public.notifications for update using (user_id = auth.uid()::text or public.is_admin());

-- ---------------------------------------------------------------- image storage
insert into storage.buckets (id, name, public) values ('node-images', 'node-images', true) on conflict do nothing;
create policy "images read" on storage.objects for select using (bucket_id = 'node-images');
create policy "images upload" on storage.objects for insert
  with check (bucket_id = 'node-images' and (public.can_contribute() or auth.uid() is null));
-- Note: allowing uploads without sign-in lets anyone add files to this bucket. Add rate limiting or a captcha before launch.
