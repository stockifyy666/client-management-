-- Run once in the Supabase SQL editor. Safe to run again.
create table if not exists duplicates (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  client_name text,
  group_1     text not null,
  group_2     text not null,
  wa_number   text,
  detected_at timestamptz default now(),
  resolved    boolean default false
);

create table if not exists number_changes (
  id          uuid primary key default gen_random_uuid(),
  code        text not null,
  client_name text,
  wa_group    text,
  old_number  text,
  new_number  text not null,
  nw          numeric,
  logged_at   timestamptz default now(),
  resolved    boolean default false
);

alter table duplicates     enable row level security;
alter table number_changes enable row level security;

drop policy if exists "auth_all" on duplicates;
create policy "auth_all" on duplicates for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists "auth_all" on number_changes;
create policy "auth_all" on number_changes for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Without these grants the app gets "permission denied for table"
grant all on duplicates     to authenticated, service_role;
grant all on number_changes to authenticated, service_role;
