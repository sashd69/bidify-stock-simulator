-- =====================================================================================
-- Bidify core schema
--
-- Design rules
--   * Users can READ their own rows. They can never write money or shares directly.
--     Every change to cash, holdings and orders goes through `place_order`, a function
--     that runs all checks and all writes inside one database transaction.
--   * Prices live in `quotes`, which only the server can write. The browser never sends
--     a price, so it can't buy at a made-up one.
--   * Money is numeric (exact decimals), never floating point.
-- =====================================================================================

-- ---------- Tables -------------------------------------------------------------------

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  onboarded_at timestamptz,
  created_at   timestamptz not null default now()
);
-- Usernames are unique regardless of case ("Trader" and "trader" can't both exist).
create unique index profiles_username_lower_key on public.profiles (lower(username));

create table public.wallets (
  user_id       uuid primary key references public.profiles (id) on delete cascade,
  cash          numeric(14, 2) not null check (cash >= 0),
  starting_cash numeric(14, 2) not null default 100000 check (starting_cash > 0),
  updated_at    timestamptz not null default now()
);

create table public.symbols (
  symbol   text primary key check (symbol ~ '^[A-Z][A-Z.]{0,9}$'),
  name     text not null,
  industry text not null,
  exchange text not null default 'US',
  active   boolean not null default true
);

create table public.quotes (
  symbol     text primary key references public.symbols (symbol) on delete cascade,
  price      numeric(14, 4) not null check (price > 0),
  prev_close numeric(14, 4) not null check (prev_close > 0),
  volume     bigint not null default 0 check (volume >= 0),
  source     text not null default 'simulated' check (source in ('simulated', 'live')),
  as_of      timestamptz not null default now(),  -- when the price was true in the market
  fetched_at timestamptz not null default now()   -- when we last refreshed it
);

create type public.order_side as enum ('buy', 'sell');
create type public.order_status as enum ('filled');  -- 'pending' etc. can be added later

create table public.orders (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  symbol     text not null references public.symbols (symbol),
  side       public.order_side not null,
  quantity   integer not null check (quantity between 1 and 10000),
  status     public.order_status not null default 'filled',
  fill_price numeric(14, 4) not null check (fill_price > 0),
  total      numeric(14, 2) not null check (total > 0),
  created_at timestamptz not null default now()
);
create index orders_user_created_idx on public.orders (user_id, created_at desc);

create table public.holdings (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  symbol     text not null references public.symbols (symbol),
  quantity   integer not null check (quantity > 0),
  avg_cost   numeric(14, 4) not null check (avg_cost > 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

create type public.ledger_kind as enum ('initial', 'buy', 'sell', 'reward', 'reset');

-- Append-only record of every cash movement, so any balance can be audited.
create table public.cash_ledger (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles (id) on delete cascade,
  order_id      uuid references public.orders (id) on delete set null,
  kind          public.ledger_kind not null,
  delta         numeric(14, 2) not null,
  balance_after numeric(14, 2) not null check (balance_after >= 0),
  created_at    timestamptz not null default now()
);
create index cash_ledger_user_idx on public.cash_ledger (user_id, created_at desc);

create table public.watchlist_items (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  symbol   text not null references public.symbols (symbol) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, symbol)
);

-- One value per user per (New York) trading day: feeds the chart and, later, the leaderboard.
create table public.portfolio_snapshots (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  day         date not null,
  total_value numeric(14, 2) not null check (total_value >= 0),
  primary key (user_id, day)
);

-- ---------- Row level security ----------------------------------------------------------
-- RLS is on for every table. On top of that we remove the broad default privileges Supabase
-- gives the `anon` and `authenticated` roles and grant back only what the app needs.

alter table public.profiles            enable row level security;
alter table public.wallets             enable row level security;
alter table public.symbols             enable row level security;
alter table public.quotes              enable row level security;
alter table public.orders              enable row level security;
alter table public.holdings            enable row level security;
alter table public.cash_ledger         enable row level security;
alter table public.watchlist_items     enable row level security;
alter table public.portfolio_snapshots enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.profiles, public.wallets, public.orders, public.holdings,
                public.cash_ledger, public.portfolio_snapshots, public.watchlist_items,
                public.symbols, public.quotes
  to authenticated;
grant update (onboarded_at) on public.profiles to authenticated;  -- the only column users may change
grant insert, delete on public.watchlist_items to authenticated;

create policy "own profile: read"    on public.profiles            for select to authenticated using (id = (select auth.uid()));
create policy "own profile: update"  on public.profiles            for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own wallet: read"     on public.wallets             for select to authenticated using (user_id = (select auth.uid()));
create policy "own orders: read"     on public.orders              for select to authenticated using (user_id = (select auth.uid()));
create policy "own holdings: read"   on public.holdings            for select to authenticated using (user_id = (select auth.uid()));
create policy "own ledger: read"     on public.cash_ledger         for select to authenticated using (user_id = (select auth.uid()));
create policy "own snapshots: read"  on public.portfolio_snapshots for select to authenticated using (user_id = (select auth.uid()));
create policy "own watchlist: read"  on public.watchlist_items     for select to authenticated using (user_id = (select auth.uid()));
create policy "own watchlist: add"   on public.watchlist_items     for insert to authenticated with check (user_id = (select auth.uid()));
create policy "own watchlist: remove" on public.watchlist_items    for delete to authenticated using (user_id = (select auth.uid()));
create policy "market data: read"    on public.symbols             for select to authenticated using (true);
create policy "market data: read"    on public.quotes              for select to authenticated using (true);
