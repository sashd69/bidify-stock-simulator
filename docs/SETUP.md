# Setting up Bidify

This takes about 15 minutes. You need Node 18 or newer and a free Supabase account.

## 1. Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**. Pick a region close to your users and save the database password somewhere safe (you won't need it for the app).
2. When the project is ready, open **SQL Editor** → **New query**.
3. Paste and run each file from `supabase/migrations`, **in this order**:
   1. `20261209000000_core_schema.sql`: tables and access rules
   2. `20261209000100_functions.sql`: sign-up setup, trading and price functions
   3. `20261209000200_seed_market.sql`: the original sample stocks (replaced by step 4)
   4. `20261211000000_india_market.sql`: switches to NSE stocks in rupees (₹10,00,000 starting cash, India time)

   Each should finish with "Success. No rows returned".

   *Using the Supabase CLI instead?* `supabase link --project-ref <ref>` then `supabase db push` runs the same files.

> If you previously ran the old `20250419…_polished_violet.sql` migration on a project, use a fresh project. That schema let users edit their own balance and has been removed.

## 2. Configure sign-in

In the Supabase dashboard:

| Where | Setting | Value |
|---|---|---|
| Authentication → Sign In / Providers → Email | Confirm email | **On** (recommended) |
| Authentication → Sign In / Providers → Email | Minimum password length | **8** |
| Authentication → URL Configuration | Site URL | `https://bidify-stock-simulator.vercel.app` (your live URL) |
| Authentication → URL Configuration | Redirect URLs | `http://localhost:5173/**` and `https://bidify-stock-simulator.vercel.app/**` |

The redirect URLs are where the confirmation and password-reset emails send people back to. A link to any URL not on this list is refused.

**Before real users arrive:** Supabase's built-in email sender only allows a handful of emails per hour and is meant for testing. Set up your own SMTP provider (for example Resend, Postmark or Amazon SES) under **Authentication → Emails → SMTP Settings**, or sign-up and reset emails will stop arriving under load.

## 3. Environment variables

From **Project Settings → API** (or **API Keys**), copy the **Project URL** and the **anon / publishable** key.

```powershell
Copy-Item .env.example .env.local
```

Then edit `.env.local`:

| Variable | Where it's used | Secret? |
|---|---|---|
| `VITE_SUPABASE_URL` | Browser | No. It's public by design. |
| `VITE_SUPABASE_ANON_KEY` | Browser | No. It's public by design; the database's row-level security decides what it can do. |

**Never** put the `service_role` key in a `VITE_` variable or anywhere in the frontend: it bypasses all security rules.

## 4. Run it

```powershell
npm install
```

```powershell
npm run dev
```

Open <http://localhost:5173>, create an account, confirm your email, and sign in.

## 5. Deploy to Vercel

In the Vercel project → **Settings → Environment Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for **Production** and **Preview**, then redeploy. `vercel.json` already handles page refreshes on deep links like `/portfolio`.

## How to test

### Automated: database rules (no Supabase needed)

```powershell
npm run test:db
```

This runs the real migrations on PGlite (Postgres compiled to WebAssembly) and checks 26 rules, including:

- sign-up creates a ₹10,00,000 wallet; duplicate or invalid usernames roll the sign-up back
- buying and selling update cash, shares and average cost correctly
- you can't spend more cash than you have or sell shares you don't own, and failed orders change nothing
- stale prices and more than 20 orders a minute are refused
- the cash ledger always adds up to the wallet balance
- users can't read other people's data, can't edit cash, holdings, orders or prices directly, and signed-out visitors can read nothing

### Manual: in the app

1. **Sign up** with a new email. You should see "Check your email". Click the link and you land on the sign-in page with "Your email is confirmed".
2. **Sign in.** The 3-step intro appears once; it doesn't come back after you finish it, even on another device.
3. **Trade:** buy a few shares, then try to buy more than you can afford, and sell more than you own. Both should be refused with a clear message.
4. **Persistence:** sign out, sign in from another browser. Cash, holdings and trade history are the same.
5. **Password reset:** sign out → "Forgot your password?" → follow the email link → set a new password → sign in with it.
6. **Watchlist:** star a stock on the Trade page, turn on the Watchlist filter, reload: it's still starred.
7. **Security spot check (optional):** in the browser console on the app, run
   `await (await import('/src/lib/supabase.ts')).supabase.from('wallets').update({ cash: 9999999 })`
   It should fail with a permission error, and your cash should be unchanged.
