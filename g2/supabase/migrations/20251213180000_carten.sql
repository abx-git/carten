-- Carten: room state in JSON (only Edge Function / service role writes)

create table if not exists public.carten_rooms (
  id text primary key,
  state jsonb not null,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists carten_rooms_updated_at_idx on public.carten_rooms (updated_at);

alter table public.carten_rooms enable row level security;

comment on table public.carten_rooms is
  'Carten multiplayer rooms. Clients use the carten Edge Function; no direct table access.';

-- Realtime: clients listen for updates to refetch their private view
alter table public.carten_rooms replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.carten_rooms;
exception
  when duplicate_object then null;
end $$;