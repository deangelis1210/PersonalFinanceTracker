-- Institutions linked via aggregators
create table if not exists institutions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  name text not null,
  aggregator text not null check (aggregator in ('plaid','snaptrade')),
  external_institution_id text,
  connection_status text default 'active',
  last_sync_at timestamptz,
  created_at timestamptz default now()
);

-- Accounts (bank, credit, brokerage, cash mgmt)
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  institution_id uuid references institutions(id) on delete cascade,
  external_account_id text not null,
  mask text,
  name text,
  type text,
  subtype text,
  currency text default 'USD',
  balance_available numeric,
  balance_current numeric,
  balance_limit numeric,
  raw jsonb,
  unique(user_id, external_account_id)
);

-- Token storage (encrypt in production)
create table if not exists connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  aggregator text not null check (aggregator in ('plaid','snaptrade')),
  access_token text not null,
  item_id text,
  metadata jsonb,
  created_at timestamptz default now(),
  unique(user_id, aggregator, item_id)
);

-- Banking/credit transactions
create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references accounts(id) on delete cascade,
  external_tx_id text not null,
  posted_date date,
  authorized_date date,
  amount numeric not null,
  merchant_name text,
  name text,
  categories text[],
  pending boolean default false,
  raw jsonb,
  unique(account_id, external_tx_id)
);

-- Investment securities
create table if not exists securities (
  id uuid primary key default gen_random_uuid(),
  external_security_id text not null,
  ticker text,
  name text,
  type text,
  iso_currency_code text,
  cusip text,
  isin text,
  raw jsonb,
  unique(external_security_id)
);

-- Investment holdings (as-of snapshots)
create table if not exists holdings (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references accounts(id) on delete cascade,
  security_id uuid references securities(id) on delete cascade,
  quantity numeric,
  cost_basis numeric,
  price numeric,
  value numeric,
  as_of date not null,
  unique(account_id, security_id, as_of)
);

-- Incremental sync cursor per user/aggregator
create table if not exists sync_cursors (
  user_id uuid not null,
  aggregator text not null,
  cursor text,
  primary key (user_id, aggregator)
);

-- Net worth view (simple sum)
create or replace view v_net_worth as
select user_id,
       coalesce(sum(case when type in ('depository','credit') then balance_current else 0 end),0)
       + coalesce(sum(case when type='investment' then balance_current else 0 end),0) as net_worth
from accounts
group by user_id;