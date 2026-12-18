-- Stockifyy Client Management — Supabase Schema
-- Run this in the Supabase SQL editor

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- ─────────────────────────────────────────────
-- CLIENTS
-- ─────────────────────────────────────────────
create table if not exists clients (
  id                 uuid primary key default uuid_generate_v4(),
  code               text unique not null,
  name               text not null,
  ledger             numeric default 0,
  cdc                numeric default 0,
  nw                 numeric default 0,
  percentage         numeric default 100,
  contact            text default '',
  normalized_contact text default '',
  open_date          date,
  account_status     text default 'Active' check (account_status in ('Active', 'Closed')),
  required_group     text not null check (required_group in ('Basic','Bronze','Standard','Silver','Gold','Platinum','Signature','Diamond')),
  current_group      text check (current_group in ('Basic','Bronze','Standard','Silver','Gold','Platinum','Signature','Diamond')),
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

create index if not exists clients_code_idx on clients (code);
create index if not exists clients_normalized_contact_idx on clients (normalized_contact);
create index if not exists clients_required_group_idx on clients (required_group);
create index if not exists clients_account_status_idx on clients (account_status);

-- ─────────────────────────────────────────────
-- WHATSAPP MEMBERS
-- ─────────────────────────────────────────────
create table if not exists whatsapp_members (
  id                uuid primary key default uuid_generate_v4(),
  client_id         uuid references clients (id) on delete cascade,
  group_name        text not null check (group_name in ('Basic','Bronze','Standard','Silver','Gold','Platinum','Signature','Diamond')),
  whatsapp_number   text,
  normalized_number text,
  confirmed_at      timestamptz,
  created_at        timestamptz default now()
);

create index if not exists wm_client_id_idx on whatsapp_members (client_id);
create index if not exists wm_group_idx on whatsapp_members (group_name);

-- ─────────────────────────────────────────────
-- TRANSFERS
-- ─────────────────────────────────────────────
create table if not exists transfers (
  id           uuid primary key default uuid_generate_v4(),
  client_id    uuid references clients (id) on delete cascade,
  from_group   text not null,
  to_group     text not null,
  status       text default 'pending' check (status in ('pending','confirmed','cancelled')),
  note          text,
  reminder_date date,
  confirmed_at timestamptz,
  created_at   timestamptz default now()
);

create index if not exists tr_client_id_idx on transfers (client_id);
create index if not exists tr_status_idx on transfers (status);

-- ─────────────────────────────────────────────
-- ACTIVITY LOG
-- ─────────────────────────────────────────────
create table if not exists activity_log (
  id         uuid primary key default uuid_generate_v4(),
  client_id  uuid references clients (id) on delete set null,
  action     text not null,
  details    jsonb default '{}',
  created_at timestamptz default now()
);

create index if not exists al_client_id_idx on activity_log (client_id);
create index if not exists al_created_at_idx on activity_log (created_at desc);

-- ─────────────────────────────────────────────
-- DASHBOARD STATS VIEW
-- ─────────────────────────────────────────────
create or replace view dashboard_stats as
select
  count(*)                                              as total_clients,
  count(*) filter (where account_status = 'Active')    as active_clients,
  count(*) filter (where account_status = 'Closed')    as closed_clients,
  count(*) filter (where current_group is not null)     as added_to_whatsapp,
  count(*) filter (where current_group is null
                     and account_status = 'Active')     as not_added,
  count(*) filter (where abs(nw) < 25000
                     and account_status = 'Active')     as low_worth
from clients;

-- ─────────────────────────────────────────────
-- ROW LEVEL SECURITY (single admin — disable for now)
-- ─────────────────────────────────────────────
alter table clients        enable row level security;
alter table whatsapp_members enable row level security;
alter table transfers      enable row level security;
alter table activity_log   enable row level security;

-- Allow all for authenticated users (single admin model)
create policy "auth_all" on clients        for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth_all" on whatsapp_members for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth_all" on transfers      for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
create policy "auth_all" on activity_log   for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ─────────────────────────────────────────────
-- TABLE GRANTS
-- ─────────────────────────────────────────────
grant all on clients          to authenticated;
grant all on whatsapp_members to authenticated;
grant all on transfers        to authenticated;
grant all on activity_log     to authenticated;
grant select on dashboard_stats to authenticated;
