-- =====================================================================================
-- Functions
--
-- All functions are SECURITY DEFINER with an empty search_path: they run with the owner's
-- rights (so they can write tables users can't), and every name is schema-qualified so a
-- user can't hijack them by creating look-alike objects.
-- Postgres lets everyone execute new functions by default; we revoke that and grant
-- execute only to the roles that need each one.
-- =====================================================================================

-- ---------- Helpers ---------------------------------------------------------------------

-- The US market's calendar day, so "today" doesn't flip at midnight UTC.
create or replace function public.market_day()
returns date
language sql stable
set search_path = ''
as $$ select (now() at time zone 'America/New_York')::date $$;

-- Value = cash + shares at current prices. Stored once per user per market day (upserted).
create or replace function public._record_snapshot(p_user uuid)
returns numeric
language plpgsql security definer
set search_path = ''
as $$
declare
  v_total numeric(14, 2);
begin
  select round(w.cash + coalesce(sum(h.quantity * q.price), 0), 2)
    into v_total
    from public.wallets w
    left join public.holdings h on h.user_id = w.user_id
    left join public.quotes q on q.symbol = h.symbol
   where w.user_id = p_user
   group by w.cash;

  if v_total is null then
    return null;
  end if;

  insert into public.portfolio_snapshots (user_id, day, total_value)
  values (p_user, public.market_day(), v_total)
  on conflict (user_id, day) do update set total_value = excluded.total_value;
  return v_total;
end;
$$;

-- PHASE 2 price source: a random walk on rows marked 'simulated', at most once every
-- 5 seconds no matter how many people are online. Phase 3 writes real prices with
-- source = 'live', which this function leaves alone.
create or replace function public._refresh_simulated_quotes()
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  -- Only one caller does the work; others skip instead of queueing up behind a lock.
  if not pg_catalog.pg_try_advisory_xact_lock(814201) then
    return;
  end if;

  update public.quotes q
     set prev_close = case when (q.as_of at time zone 'America/New_York')::date < public.market_day()
                           then q.price else q.prev_close end,
         volume     = case when (q.as_of at time zone 'America/New_York')::date < public.market_day()
                           then 0 else q.volume end
                      + (pg_catalog.random() * 20000)::bigint,
         -- random() is floating point; cast so the price stays an exact decimal.
         price      = greatest(1, round(q.price * (1 + ((pg_catalog.random() - 0.5) * 0.004)::numeric), 2)),
         as_of      = now(),
         fetched_at = now()
   where q.source = 'simulated'
     and q.fetched_at < now() - interval '5 seconds';
end;
$$;

-- ---------- Sign-up ---------------------------------------------------------------------

-- Runs inside the same transaction as Supabase Auth creating the user. If anything here
-- fails (e.g. a taken or invalid username) the whole sign-up is rolled back.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_username text := trim(coalesce(new.raw_user_meta_data ->> 'username', ''));
  v_start    numeric(14, 2) := 100000;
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Lets the sign-up form check a username before creating the account.
create or replace function public.username_available(p_username text)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select trim(p_username) ~ '^[A-Za-z0-9_]{3,20}$'
     and not exists (select 1 from public.profiles where lower(username) = lower(trim(p_username)))
$$;

-- ---------- Market data -----------------------------------------------------------------

create or replace function public.get_quotes()
returns table (
  symbol text, name text, industry text, price numeric, prev_close numeric,
  volume bigint, source text, as_of timestamptz
)
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please sign in.' using errcode = 'P0001', hint = 'not_authenticated';
  end if;
  perform public._refresh_simulated_quotes();
  return query
    select s.symbol, s.name, s.industry, q.price, q.prev_close, q.volume, q.source, q.as_of
      from public.symbols s
      join public.quotes q on q.symbol = s.symbol
     where s.active
     order by s.symbol;
end;
$$;

create or replace function public.record_snapshot()
returns numeric
language plpgsql security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Please sign in.' using errcode = 'P0001', hint = 'not_authenticated';
  end if;
  return public._record_snapshot(auth.uid());
end;
$$;

-- ---------- Trading ---------------------------------------------------------------------

-- The ONLY way to change a user's cash or holdings. Everything below happens in a single
-- transaction: if any check fails, nothing is written.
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
  if p_quantity is null or p_quantity < 1 or p_quantity > 10000 then
    raise exception 'Enter between 1 and 10,000 shares.' using errcode = 'P0001', hint = 'invalid_quantity';
  end if;

  -- Lock this user's wallet first. Two orders from the same user (double click, two tabs)
  -- now run one after the other, so both can't spend the same cash.
  select cash into v_cash from public.wallets where user_id = v_user for update;
  if not found then
    raise exception 'Your account isn''t set up yet. Try signing out and in again.' using errcode = 'P0001', hint = 'no_wallet';
  end if;

  -- Basic rate limit: at most 20 orders per minute per user.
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

-- ---------- Who may call what -------------------------------------------------------------

revoke execute on all functions in schema public from public, anon, authenticated;

grant execute on function public.username_available(text) to anon, authenticated;
grant execute on function public.get_quotes()              to authenticated;
grant execute on function public.record_snapshot()         to authenticated;
grant execute on function public.place_order(text, public.order_side, integer) to authenticated;
grant execute on function public.market_day()              to authenticated;

-- Functions created later are not executable by everyone by default either.
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
