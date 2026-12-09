// Database tests: run the real migrations on PGlite (Postgres compiled to WebAssembly) and
// check the money rules, the access rules and sign-up. Run with: npm run test:db
//
// Supabase provides the `auth` schema, the `anon`/`authenticated` roles and `auth.uid()`.
// The stub below recreates just enough of that to run the migrations unchanged.

import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const db = new PGlite();

const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  create schema auth;
  grant usage on schema auth to anon, authenticated, service_role;
  grant usage on schema public to anon, authenticated, service_role;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  -- Supabase grants these broad defaults; the migrations must narrow them.
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`;

/** Run SQL as a signed-in user (or anonymously with id = null), then switch back to admin. */
async function as(userId, sql, params = []) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${userId ?? ''}', false);`);
  await db.exec(userId ? 'set role authenticated' : 'set role anon');
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec('reset role');
  }
}

async function signUp(email, username) {
  const { rows } = await db.query(
    'insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id',
    [email, JSON.stringify(username === undefined ? {} : { username })],
  );
  return rows[0].id;
}

const cashOf = async uid => Number((await db.query('select cash from public.wallets where user_id = $1', [uid])).rows[0].cash);
const sharesOf = async (uid, sym) =>
  (await db.query('select quantity from public.holdings where user_id = $1 and symbol = $2', [uid, sym])).rows[0]?.quantity ?? 0;
const setPrice = (sym, price) => db.query("update public.quotes set price = $2, source = 'live', fetched_at = now() where symbol = $1", [sym, price]);
const order = (uid, sym, side, qty) => as(uid, 'select public.place_order($1, $2, $3) as r', [sym, side, qty]);

let alice, bob, legacy;

before(async () => {
  await db.exec(SUPABASE_STUB);
  const dir = join(root, 'supabase', 'migrations');
  const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort();
  const india = files.find(f => f.includes('india_market'));
  for (const f of files.filter(f => f !== india)) await db.exec(readFileSync(join(dir, f), 'utf8'));
  // An account from before the switch to India, with a US-dollar trade, to test the reset.
  legacy = await signUp('legacy@example.test', 'legacy_user');
  await db.exec("update public.quotes set fetched_at = now() where symbol = 'AAPL'");
  await order(legacy, 'AAPL', 'buy', 5);
  await db.exec(readFileSync(join(dir, india), 'utf8'));
  alice = await signUp('alice@example.test', 'alice');
  bob = await signUp('bob@example.test', 'Bob_99');
});

// ---------- Sign-up ----------

test('sign-up creates a profile, a ₹10,00,000 wallet and an opening ledger entry', async () => {
  assert.equal(await cashOf(alice), 1000000);
  const { rows } = await db.query("select kind, delta, balance_after from public.cash_ledger where user_id = $1", [alice]);
  assert.deepEqual(rows.map(r => [r.kind, Number(r.delta), Number(r.balance_after)]), [['initial', 1000000, 1000000]]);
});

test('sign-up is rejected (and rolled back) for a taken username, any case', async () => {
  await assert.rejects(signUp('alice2@example.test', 'ALICE'), /username is taken/);
  const { rows } = await db.query("select 1 from auth.users where email = 'alice2@example.test'");
  assert.equal(rows.length, 0, 'auth user must not be left behind');
});

test('sign-up is rejected for a missing or invalid username', async () => {
  await assert.rejects(signUp('nouser@example.test', undefined), /3–20 characters/);
  await assert.rejects(signUp('bad@example.test', 'a b'), /3–20 characters/);
});

test('username_available works for anonymous visitors', async () => {
  const r = await as(null, "select public.username_available('alice') a, public.username_available('new_name') b, public.username_available('x') c");
  assert.deepEqual(r.rows[0], { a: false, b: true, c: false });
});

// ---------- Trading ----------

test('buying takes cash, adds shares, and records an order and ledger entry', async () => {
  await setPrice('RELIANCE', 100);
  const { rows } = await order(alice, 'RELIANCE', 'buy', 10);
  assert.equal(Number(rows[0].r.total), 1000);
  assert.equal(await cashOf(alice), 999000);
  assert.equal(await sharesOf(alice, 'RELIANCE'), 10);
  const led = await db.query("select kind, delta, balance_after from public.cash_ledger where user_id = $1 order by id desc limit 1", [alice]);
  assert.deepEqual([led.rows[0].kind, Number(led.rows[0].delta), Number(led.rows[0].balance_after)], ['buy', -1000, 999000]);
});

test('average cost is weighted across buys', async () => {
  await setPrice('RELIANCE', 200);
  await order(alice, 'RELIANCE', 'buy', 10); // 10 @ 100 + 10 @ 200
  const { rows } = await db.query("select quantity, avg_cost from public.holdings where user_id = $1 and symbol = 'RELIANCE'", [alice]);
  assert.equal(rows[0].quantity, 20);
  assert.equal(Number(rows[0].avg_cost), 150);
});

test('cannot spend more cash than you have; nothing changes', async () => {
  await setPrice('MARUTI', 1000);
  const before = await cashOf(bob);
  await assert.rejects(order(bob, 'MARUTI', 'buy', 1001), /Not enough cash. You can afford up to 1000/);
  assert.equal(await cashOf(bob), before);
  assert.equal(await sharesOf(bob, 'MARUTI'), 0);
});

test('can spend exactly all your cash, and the balance never goes negative', async () => {
  await setPrice('MARUTI', 1000);
  await order(bob, 'MARUTI', 'buy', 1000);
  assert.equal(await cashOf(bob), 0);
  await assert.rejects(order(bob, 'MARUTI', 'buy', 1), /Not enough cash/);
});

test('cannot sell shares you do not own, or more than you own', async () => {
  await assert.rejects(order(alice, 'TCS', 'sell', 1), /only own 0 share/);
  await assert.rejects(order(alice, 'RELIANCE', 'sell', 21), /only own 20 share/);
  assert.equal(await sharesOf(alice, 'RELIANCE'), 20);
});

test('selling adds cash and removes the holding when it reaches zero', async () => {
  await setPrice('RELIANCE', 250);
  const cash = await cashOf(alice);
  await order(alice, 'RELIANCE', 'sell', 5);
  assert.equal(await sharesOf(alice, 'RELIANCE'), 15);
  await order(alice, 'RELIANCE', 'sell', 15);
  assert.equal(await sharesOf(alice, 'RELIANCE'), 0);
  assert.equal(await cashOf(alice), cash + 20 * 250);
});

test('rejects bad quantities and unknown symbols', async () => {
  await assert.rejects(order(alice, 'RELIANCE', 'buy', 0), /between 1 and 1,00,000/);
  await assert.rejects(order(alice, 'RELIANCE', 'buy', 100001), /between 1 and 1,00,000/);
  await assert.rejects(order(alice, 'NOPE', 'buy', 1), /isn't available/);
});

test('refuses to trade on a stale live price', async () => {
  await db.query("update public.quotes set source = 'live', fetched_at = now() - interval '10 minutes' where symbol = 'SBIN'");
  await assert.rejects(order(alice, 'SBIN', 'buy', 1), /out of date/);
});

test('signed-out callers cannot trade', async () => {
  await assert.rejects(as(null, "select public.place_order('RELIANCE', 'buy', 1)"), /permission denied/);
});

test('every cash change is in the ledger: ledger sum equals wallet cash', async () => {
  for (const uid of [alice, bob]) {
    const { rows } = await db.query('select sum(delta) s from public.cash_ledger where user_id = $1', [uid]);
    assert.equal(Number(rows[0].s), await cashOf(uid));
  }
});

test('rate limit: the 21st order inside a minute is refused', async () => {
  const carol = await signUp('carol@example.test', 'carol');
  await setPrice('ITC', 10);
  for (let i = 0; i < 20; i++) await order(carol, 'ITC', 'buy', 1);
  await assert.rejects(order(carol, 'ITC', 'buy', 1), /very quickly/);
});

test('a trade records today’s portfolio snapshot', async () => {
  const { rows } = await db.query('select total_value from public.portfolio_snapshots where user_id = $1 and day = public.market_day()', [alice]);
  assert.equal(rows.length, 1);
});

// ---------- Access rules (RLS and grants) ----------

test('users only see their own wallet, holdings and orders', async () => {
  const w = await as(alice, 'select user_id from public.wallets');
  assert.deepEqual(w.rows.map(r => r.user_id), [alice]);
  const o = await as(alice, 'select distinct user_id from public.orders');
  assert.deepEqual(o.rows.map(r => r.user_id), [alice]);
  const h = await as(bob, 'select distinct user_id from public.holdings');
  assert.ok(h.rows.every(r => r.user_id === bob));
});

test('users cannot give themselves money or shares directly', async () => {
  await assert.rejects(as(alice, 'update public.wallets set cash = 9999999'), /permission denied/);
  await assert.rejects(as(alice, "insert into public.holdings (user_id, symbol, quantity, avg_cost) values ($1, 'RELIANCE', 1000, 1)", [alice]), /permission denied/);
  await assert.rejects(as(alice, "insert into public.orders (user_id, symbol, side, quantity, fill_price, total) values ($1, 'RELIANCE', 'buy', 1, 1, 1)", [alice]), /permission denied/);
  await assert.rejects(as(alice, "insert into public.cash_ledger (user_id, kind, delta, balance_after) values ($1, 'reward', 1, 1)", [alice]), /permission denied/);
  await assert.rejects(as(alice, "update public.quotes set price = 0.01"), /permission denied/);
});

test('users can only change their onboarding flag on their profile', async () => {
  await as(alice, 'update public.profiles set onboarded_at = now() where id = $1', [alice]);
  await assert.rejects(as(alice, "update public.profiles set username = 'hacker' where id = $1", [alice]), /permission denied/);
  const r = await as(alice, 'update public.profiles set onboarded_at = now() where id = $1 returning id', [bob]);
  assert.equal(r.rows.length, 0, 'cannot touch another user’s profile');
});

test('watchlist: add and remove your own items only', async () => {
  await as(alice, "insert into public.watchlist_items (user_id, symbol) values ($1, 'INFY')", [alice]);
  await assert.rejects(as(alice, "insert into public.watchlist_items (user_id, symbol) values ($1, 'INFY')", [bob]), /row-level security/);
  const r = await as(bob, 'select * from public.watchlist_items');
  assert.equal(r.rows.length, 0);
});

test('anonymous visitors can read nothing', async () => {
  await assert.rejects(as(null, 'select * from public.wallets'), /permission denied/);
  await assert.rejects(as(null, 'select * from public.quotes'), /permission denied/);
  await assert.rejects(as(null, 'select * from public.get_quotes()'), /permission denied/);
});

test('get_quotes returns every active stock for signed-in users', async () => {
  const r = await as(alice, 'select * from public.get_quotes()');
  assert.equal(r.rows.length, 20);
  assert.ok(r.rows.every(q => Number(q.price) > 0 && q.name && q.industry));
});

// ---------- Switch to the Indian market ----------

test('existing accounts are reset to a fresh ₹10,00,000 with no old trades', async () => {
  assert.equal(await cashOf(legacy), 1000000);
  for (const t of ['orders', 'holdings', 'portfolio_snapshots', 'watchlist_items']) {
    const { rows } = await db.query(`select count(*)::int n from public.${t} where user_id = $1`, [legacy]);
    assert.equal(rows[0].n, 0, t);
  }
  const led = await db.query('select kind, delta from public.cash_ledger where user_id = $1', [legacy]);
  assert.deepEqual(led.rows.map(r => [r.kind, Number(r.delta)]), [['reset', 1000000]]);
});

test('only NSE stocks remain, across at least 5 sectors, with NSE-style symbols', async () => {
  const { rows } = await db.query('select symbol, industry, exchange from public.symbols');
  assert.equal(rows.length, 20);
  assert.ok(!rows.some(r => r.symbol === 'AAPL'));
  assert.ok(rows.some(r => r.symbol === 'BAJAJ-AUTO'));
  assert.ok(new Set(rows.map(r => r.industry)).size >= 5);
  assert.ok(rows.every(r => r.exchange === 'NSE'));
});

test('the trading day follows India Standard Time', async () => {
  const { rows } = await db.query("select public.market_day() = (now() at time zone 'Asia/Kolkata')::date as ok");
  assert.equal(rows[0].ok, true);
});

test('simulated prices move only a little on each refresh', async () => {
  await db.exec("update public.quotes set source = 'simulated', fetched_at = now() - interval '1 minute' where symbol = 'NTPC'");
  const before = Number((await db.query("select price from public.quotes where symbol = 'NTPC'")).rows[0].price);
  await db.query('select public._refresh_simulated_quotes()');
  const after = Number((await db.query("select price from public.quotes where symbol = 'NTPC'")).rows[0].price);
  assert.ok(Math.abs(after - before) / before <= 0.0003, `${before} -> ${after}`);
});
