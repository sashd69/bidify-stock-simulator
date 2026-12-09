-- =====================================================================================
-- Bidify moves to the Indian stock market
--
--   * 20 NSE-listed stocks across 11 sectors, priced in rupees (₹).
--   * Prices are SIMULATED. Real NSE/BSE prices can only be shown to the public under an
--     exchange data licence (bought through an authorised vendor), so the app clearly labels
--     prices as simulated. Starting prices are approximate.
--   * Every account starts with ₹10,00,000 (10 lakh). Trading is allowed at any time.
--   * "Today" follows India Standard Time.
--   * Existing accounts are reset: the old US-dollar trades, holdings, snapshots and
--     watchlists are removed and each wallet gets a fresh ₹10,00,000. Logins are kept.
-- =====================================================================================

-- ---------- 1. Remove the unused live-data experiment (only exists on some projects) -----

drop function if exists public.refresh_market_data();
drop function if exists public._collect_market_responses();
drop function if exists public._finnhub_get(text, text);
drop function if exists public._finnhub_key();
drop function if exists public._setting_bool(text);
drop table if exists public._market_requests, public.market_news, public.market_status, public.app_settings;

-- ---------- 2. Indian calendar day and a calmer, realistic price walk ------------------

create or replace function public.market_day()
returns date
language sql stable
set search_path = ''
as $$ select (now() at time zone 'Asia/Kolkata')::date $$;

-- Each refresh moves a price by at most ±0.02%. With refreshes every few seconds that adds
-- up to roughly a 1–2% move over a day, similar to a typical large-cap NSE stock.
-- At midnight IST yesterday's last price becomes the new "previous close".
create or replace function public._refresh_simulated_quotes()
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not pg_catalog.pg_try_advisory_xact_lock(814201) then
    return;
  end if;

  update public.quotes q
     set prev_close = case when (q.as_of at time zone 'Asia/Kolkata')::date < public.market_day()
                           then q.price else q.prev_close end,
         volume     = case when (q.as_of at time zone 'Asia/Kolkata')::date < public.market_day()
                           then 0 else q.volume end
                      + (pg_catalog.random() * 20000)::bigint,
         price      = greatest(1, round(q.price * (1 + ((pg_catalog.random() - 0.5) * 0.0004)::numeric), 2)),
         as_of      = now(),
         fetched_at = now()
   where q.source = 'simulated'
     and q.fetched_at < now() - interval '5 seconds';
end;
$$;

-- ---------- 3. Rupee wallets, Indian symbols, bigger order size ------------------------

alter table public.wallets alter column starting_cash set default 1000000;
alter table public.symbols alter column exchange set default 'NSE';

-- NSE symbols can contain digits, & and - (for example BAJAJ-AUTO, M&M).
alter table public.symbols drop constraint if exists symbols_symbol_check;
alter table public.symbols add constraint symbols_symbol_check check (symbol ~ '^[A-Z][A-Z0-9&-]{0,19}$');

-- Indian share prices are often a few hundred rupees, so allow up to 1,00,000 shares per order.
alter table public.orders drop constraint if exists orders_quantity_check;
alter table public.orders add constraint orders_quantity_check check (quantity between 1 and 100000);

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_username text := trim(coalesce(new.raw_user_meta_data ->> 'username', ''));
  v_start    numeric(14, 2) := 1000000;  -- ₹10,00,000
begin
  if v_username !~ '^[A-Za-z0-9_]{3,20}$' then
    raise exception 'Usernames are 3–20 characters: letters, numbers or underscores.'
      using errcode = 'P0001', hint = 'invalid_username';
  end if;

  insert into public.profiles (id, username) values (new.id, v_username);
  insert into public.wallets (user_id, cash, starting_cash) values (new.id, v_start, v_start);
  insert into public.cash_ledger (user_id, kind, delta, balance_after) values (new.id, 'initial', v_start, v_start);
  return new;
exception
  when unique_violation then
    raise exception 'That username is taken. Try another one.'
      using errcode = 'P0001', hint = 'username_taken';
end;
$$;

create or replace function public.place_order(p_symbol text, p_side public.order_side, p_quantity integer)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_symbol   text := upper(trim(p_symbol));
  v_price    numeric(14, 4);
  v_fetched  timestamptz;
  v_cash     numeric(14, 2);
  v_total    numeric(14, 2);
  v_held     integer;
  v_avg      numeric(14, 4);
  v_new_cash numeric(14, 2);
  v_order_id uuid;
  v_recent   integer;
begin
  if v_user is null then
    raise exception 'Please sign in to trade.' using errcode = 'P0001', hint = 'not_authenticated';
  end if;
  if p_side is null then
    raise exception 'Choose buy or sell.' using errcode = 'P0001', hint = 'invalid_side';
  end if;
  if p_quantity is null or p_quantity < 1 or p_quantity > 100000 then
    raise exception 'Enter between 1 and 1,00,000 shares.' using errcode = 'P0001', hint = 'invalid_quantity';
  end if;

  -- Lock this user's wallet first so two orders from the same user run one after the other.
  select cash into v_cash from public.wallets where user_id = v_user for update;
  if not found then
    raise exception 'Your account isn''t set up yet. Try signing out and in again.' using errcode = 'P0001', hint = 'no_wallet';
  end if;

  select count(*) into v_recent from public.orders
   where user_id = v_user and created_at > now() - interval '1 minute';
  if v_recent >= 20 then
    raise exception 'You''re placing orders very quickly. Wait a minute and try again.' using errcode = 'P0001', hint = 'rate_limited';
  end if;

  perform public._refresh_simulated_quotes();
  select q.price, q.fetched_at into v_price, v_fetched
    from public.quotes q join public.symbols s on s.symbol = q.symbol
   where q.symbol = v_symbol and s.active;
  if not found then
    raise exception 'That stock isn''t available to trade.' using errcode = 'P0001', hint = 'unknown_symbol';
  end if;
  if v_fetched < now() - interval '2 minutes' then
    raise exception 'Prices are out of date right now, so we didn''t place your order. Try again shortly.' using errcode = 'P0001', hint = 'stale_price';
  end if;

  v_total := round(v_price * p_quantity, 2);

  if p_side = 'buy' then
    if v_total > v_cash then
      raise exception 'Not enough cash. You can afford up to % share(s).', floor(v_cash / v_price)
        using errcode = 'P0001', hint = 'insufficient_funds';
    end if;
    v_new_cash := v_cash - v_total;

    insert into public.holdings (user_id, symbol, quantity, avg_cost)
    values (v_user, v_symbol, p_quantity, v_total / p_quantity)
    on conflict (user_id, symbol) do update
       set avg_cost   = (public.holdings.avg_cost * public.holdings.quantity + v_total)
                        / (public.holdings.quantity + excluded.quantity),
           quantity   = public.holdings.quantity + excluded.quantity,
           updated_at = now();
  else
    select quantity, avg_cost into v_held, v_avg
      from public.holdings where user_id = v_user and symbol = v_symbol for update;
    if not found or v_held < p_quantity then
      raise exception 'You only own % share(s) of %.', coalesce(v_held, 0), v_symbol
        using errcode = 'P0001', hint = 'insufficient_shares';
    end if;
    v_new_cash := v_cash + v_total;

    if v_held = p_quantity then
      delete from public.holdings where user_id = v_user and symbol = v_symbol;
    else
      update public.holdings set quantity = quantity - p_quantity, updated_at = now()
       where user_id = v_user and symbol = v_symbol;
    end if;
  end if;

  update public.wallets set cash = v_new_cash, updated_at = now() where user_id = v_user;

  insert into public.orders (user_id, symbol, side, quantity, fill_price, total)
  values (v_user, v_symbol, p_side, p_quantity, v_price, v_total)
  returning id into v_order_id;

  insert into public.cash_ledger (user_id, order_id, kind, delta, balance_after)
  values (v_user, v_order_id, p_side::text::public.ledger_kind,
          case when p_side = 'buy' then -v_total else v_total end, v_new_cash);

  perform public._record_snapshot(v_user);

  return jsonb_build_object(
    'id', v_order_id, 'symbol', v_symbol, 'side', p_side, 'quantity', p_quantity,
    'price', v_price, 'total', v_total, 'cash', v_new_cash, 'at', now()
  );
end;
$$;

-- ---------- 4. Reset existing accounts to fresh ₹10,00,000 wallets ---------------------

delete from public.watchlist_items;
delete from public.portfolio_snapshots;
delete from public.cash_ledger;
delete from public.holdings;
delete from public.orders;
update public.wallets set cash = 1000000, starting_cash = 1000000, updated_at = now();
insert into public.cash_ledger (user_id, kind, delta, balance_after)
select user_id, 'reset', 1000000, 1000000 from public.wallets;

-- ---------- 5. Replace the US stock list with NSE stocks -------------------------------

delete from public.quotes;
delete from public.symbols;

insert into public.symbols (symbol, name, industry) values
  ('RELIANCE',   'Reliance Industries Ltd.',            'Energy'),
  ('TCS',        'Tata Consultancy Services Ltd.',      'IT'),
  ('INFY',       'Infosys Ltd.',                        'IT'),
  ('WIPRO',      'Wipro Ltd.',                          'IT'),
  ('HDFCBANK',   'HDFC Bank Ltd.',                      'Banking'),
  ('ICICIBANK',  'ICICI Bank Ltd.',                     'Banking'),
  ('SBIN',       'State Bank of India',                 'Banking'),
  ('KOTAKBANK',  'Kotak Mahindra Bank Ltd.',            'Banking'),
  ('BAJFINANCE', 'Bajaj Finance Ltd.',                  'Financial Services'),
  ('BHARTIARTL', 'Bharti Airtel Ltd.',                  'Telecom'),
  ('ITC',        'ITC Ltd.',                            'FMCG'),
  ('HINDUNILVR', 'Hindustan Unilever Ltd.',             'FMCG'),
  ('NESTLEIND',  'Nestlé India Ltd.',                   'FMCG'),
  ('ASIANPAINT', 'Asian Paints Ltd.',                   'Consumer Durables'),
  ('TITAN',      'Titan Company Ltd.',                  'Consumer Durables'),
  ('MARUTI',     'Maruti Suzuki India Ltd.',            'Automobile'),
  ('BAJAJ-AUTO', 'Bajaj Auto Ltd.',                     'Automobile'),
  ('SUNPHARMA',  'Sun Pharmaceutical Industries Ltd.',  'Pharma'),
  ('LT',         'Larsen & Toubro Ltd.',                'Infrastructure'),
  ('NTPC',       'NTPC Ltd.',                           'Power');

insert into public.quotes (symbol, price, prev_close, volume) values
  ('RELIANCE', 1452.30, 1440.10, 6543210),    ('TCS', 3412.55, 3398.00, 2345678),
  ('INFY', 1588.40, 1601.25, 5432100),        ('WIPRO', 252.85, 251.10, 9876543),
  ('HDFCBANK', 1002.70, 995.40, 11234567),    ('ICICIBANK', 1398.15, 1405.60, 8765432),
  ('SBIN', 868.90, 861.35, 12345678),         ('KOTAKBANK', 2134.60, 2120.00, 3210987),
  ('BAJFINANCE', 948.75, 955.20, 4567890),    ('BHARTIARTL', 2045.30, 2031.80, 4321098),
  ('ITC', 418.65, 416.90, 14567890),          ('HINDUNILVR', 2462.10, 2475.55, 1234567),
  ('NESTLEIND', 1214.40, 1209.15, 987654),    ('ASIANPAINT', 2488.00, 2502.35, 1098765),
  ('TITAN', 3561.20, 3540.85, 876543),        ('MARUTI', 12540.00, 12475.30, 432109),
  ('BAJAJ-AUTO', 8820.45, 8861.00, 345678),   ('SUNPHARMA', 1712.35, 1698.90, 2109876),
  ('LT', 3698.80, 3712.40, 1543210),          ('NTPC', 342.15, 339.60, 13456789);
