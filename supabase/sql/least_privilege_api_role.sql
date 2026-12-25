-- HostelXpress Least-Privilege Database Role Setup (Template)
-- =============================================================================
-- Target: Supabase PostgreSQL 15+ (tested against schema init.sql + 0001-0005)
-- Run as: `postgres` in Supabase Dashboard -> SQL Editor (ONE TIME, idempotent)
--
-- IMPORTANT BEFORE RUNNING:
--   1. Replace `'CHANGE_ME_STRONG_RANDOM_PASSWORD'` below with a unique 36+
--      character CSPRNG URL-safe password (e.g. Python: secrets.token_urlsafe(36)).
--      Store it ONLY in your password manager and Render DATABASE_URL.
--      NEVER commit a real password to Git.
--   2. Apply migrations 0001 through 0005 BEFORE running this script
--      (pickup_otp_challenges and courier_code_messages are created in 0004).
--   3. Do NOT run this script against the separate staging-booking database if
--      you still need `hostelxpress_health` to insert staging demo orders via
--      `supabase/staging/booking_permissions.sql`. On production, `/health`
--      only executes `SELECT 1`.
--   4. Operator CLI (`python -m app.cli provision-bot`) writes to
--      `public.bots`, `hostelxpress_private.device_state`,
--      `hostelxpress_private.compartment_state`, and
--      `hostelxpress_private.device_credentials`. Run that CLI with the
--      owner/admin `SUPABASE_DB_URL`, NOT with `hostelxpress_api`.
--
-- Access Matrix Source:
--   AST-audited read-only against `services/api/app/*.py` and
--   `supabase/init.sql` + `supabase/migrations/0001..0005`.
--   - Total application tables: 21 (11 public, 10 hostelxpress_private)
--   - Sequences defined: NONE (all PKs are UUID, boolean, text, or composite)
--   - Views defined: NONE
--   - Application RPCs/functions called: NONE (only built-ins like
--     `pg_advisory_xact_lock`, `now()`, `GREATEST()`, `gen_random_uuid()`)
--   - DELETE / TRUNCATE queries in FastAPI runtime: NONE
--   - auth.* table access in production FastAPI runtime: NONE
--     (`auth.users` insert exists only in local `demo_login`, disabled in prod;
--     FK checks on `public.users.id -> auth.users.id` run as the table owner.)
--   - `SELECT ... FOR UPDATE` in PostgreSQL requires UPDATE privilege; granted
--     only on tables where row locks are actually taken.
--   - `NOBYPASSRLS` is intentional: explicit permissive RLS policies scoped
--     `TO hostelxpress_api` are created for the 13 RLS-enabled tables so this
--     script works on managed Supabase without SUPERUSER and remains strictly
--     least-privilege.

begin;

-- -----------------------------------------------------------------------------
-- 1. Create or harden `hostelxpress_api` (fails closed if placeholder remains)
-- -----------------------------------------------------------------------------
do $$
declare
  v_password text := 'CHANGE_ME_STRONG_RANDOM_PASSWORD';
begin
  if v_password = 'CHANGE_ME_STRONG_RANDOM_PASSWORD' or length(v_password) < 24 then
    raise exception
      'Replace CHANGE_ME_STRONG_RANDOM_PASSWORD with a unique 24+ char random password before running.';
  end if;

  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'hostelxpress_api') then
    execute format(
      'create role hostelxpress_api with login password %L '
      'nosuperuser nocreatedb nocreaterole nobypassrls noreplication inherit',
      v_password
    );
  else
    execute format(
      'alter role hostelxpress_api with login password %L '
      'nosuperuser nocreatedb nocreaterole nobypassrls noreplication inherit',
      v_password
    );
  end if;
end
$$;

-- Safe session defaults matching FastAPI pool (`services/api/app/db.py`).
alter role hostelxpress_api set TimeZone = 'UTC';
alter role hostelxpress_api set statement_timeout = '15s';
alter role hostelxpress_api set idle_in_transaction_session_timeout = '30s';

-- -----------------------------------------------------------------------------
-- 2. Reset any prior broad grants so reruns converge to exact least privilege
-- -----------------------------------------------------------------------------
revoke all on schema public from hostelxpress_api;
revoke all on schema hostelxpress_private from hostelxpress_api;
revoke all on all tables in schema public from hostelxpress_api;
revoke all on all tables in schema hostelxpress_private from hostelxpress_api;
revoke all on all sequences in schema public from hostelxpress_api;
revoke all on all sequences in schema hostelxpress_private from hostelxpress_api;
revoke all on all functions in schema public from hostelxpress_api;
revoke all on all functions in schema hostelxpress_private from hostelxpress_api;

-- Schema usage only (NO CREATE privilege on any schema).
grant usage on schema public to hostelxpress_api;
grant usage on schema hostelxpress_private to hostelxpress_api;

-- Enum types created in init.sql.
grant usage on type public.bot_status, public.order_status, public.transaction_status
  to hostelxpress_api;

-- -----------------------------------------------------------------------------
-- 3. Exact table DML grants across init.sql + migrations 0001-0005
--    NO DELETE and NO TRUNCATE on any table.
-- -----------------------------------------------------------------------------

-- Public schema (11 tables)
grant select, insert, update on table public.users to hostelxpress_api;
grant select, update         on table public.bots to hostelxpress_api;          -- cli.py inserts bots as owner
grant select, insert, update on table public.orders to hostelxpress_api;
grant select, insert, update on table public.transactions to hostelxpress_api;
grant select, insert         on table public.order_events to hostelxpress_api;  -- append-only timeline

-- After Hours pilot (0003_after_hours_pilot.sql)
grant select                 on table public.pilot_schedule to hostelxpress_api;
grant select                 on table public.pilot_merchants to hostelxpress_api;
grant update (insulated_bay) on table public.pilot_merchants to hostelxpress_api; -- column-scoped (supports FOR UPDATE)
grant select                 on table public.pilot_items to hostelxpress_api;
grant select, update         on table public.pilot_departures to hostelxpress_api; -- SELECT ... FOR UPDATE
grant select, insert, update on table public.pilot_quotes to hostelxpress_api;     -- SELECT ... FOR UPDATE
grant select, insert, update on table public.pilot_orders to hostelxpress_api;

-- Private schema (10 tables)
grant select                 on table hostelxpress_private.schema_migrations to hostelxpress_api;     -- startup check
grant select                 on table hostelxpress_private.device_credentials to hostelxpress_api;    -- HMAC verify; cli.py writes as owner
grant select, update         on table hostelxpress_private.device_state to hostelxpress_api;          -- cli.py inserts as owner
grant select, update         on table hostelxpress_private.compartment_state to hostelxpress_api;     -- cli.py inserts as owner
grant select, insert         on table hostelxpress_private.device_events to hostelxpress_api;         -- append-only receipts
grant insert                 on table hostelxpress_private.incidents to hostelxpress_api;             -- write-only incident log
grant select, insert         on table hostelxpress_private.webhook_inbox to hostelxpress_api;         -- append-only webhook dedup
grant select, insert, update on table hostelxpress_private.command_outbox to hostelxpress_api;
grant select, insert, update on table hostelxpress_private.pickup_otp_challenges to hostelxpress_api; -- 0004: OTP2
grant select, insert, update on table hostelxpress_private.courier_code_messages to hostelxpress_api; -- 0004: OTP1

-- Sequences (none exist today; future-proofing for any serial/identity columns).
grant usage, select on all sequences in schema public to hostelxpress_api;

-- Default privileges for objects created in future by the current role (postgres).
-- Intentionally minimal: read-only on future public tables, no automatic writes,
-- and NO automatic grants in hostelxpress_private (fail closed until audited).
alter default privileges in schema public
  grant select on tables to hostelxpress_api;
alter default privileges in schema public
  grant usage, select on sequences to hostelxpress_api;

-- -----------------------------------------------------------------------------
-- 4. Explicit RLS policies for `hostelxpress_api` (13 RLS-enabled tables)
--    Matches the exact DML verbs granted above; zero DELETE policies.
--    Note: PostgreSQL still enforces GRANT privileges first.
-- -----------------------------------------------------------------------------

-- public.users (SELECT, INSERT, UPDATE)
drop policy if exists hostelxpress_api_select on public.users;
drop policy if exists hostelxpress_api_insert on public.users;
drop policy if exists hostelxpress_api_update on public.users;
create policy hostelxpress_api_select on public.users for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on public.users for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on public.users for update to hostelxpress_api using (true) with check (true);

-- public.bots (SELECT, UPDATE)
drop policy if exists hostelxpress_api_select on public.bots;
drop policy if exists hostelxpress_api_update on public.bots;
create policy hostelxpress_api_select on public.bots for select to hostelxpress_api using (true);
create policy hostelxpress_api_update on public.bots for update to hostelxpress_api using (true) with check (true);

-- public.orders (SELECT, INSERT, UPDATE)
drop policy if exists hostelxpress_api_select on public.orders;
drop policy if exists hostelxpress_api_insert on public.orders;
drop policy if exists hostelxpress_api_update on public.orders;
create policy hostelxpress_api_select on public.orders for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on public.orders for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on public.orders for update to hostelxpress_api using (true) with check (true);

-- public.transactions (SELECT, INSERT, UPDATE)
drop policy if exists hostelxpress_api_select on public.transactions;
drop policy if exists hostelxpress_api_insert on public.transactions;
drop policy if exists hostelxpress_api_update on public.transactions;
create policy hostelxpress_api_select on public.transactions for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on public.transactions for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on public.transactions for update to hostelxpress_api using (true) with check (true);

-- public.order_events (SELECT, INSERT)
drop policy if exists hostelxpress_api_select on public.order_events;
drop policy if exists hostelxpress_api_insert on public.order_events;
create policy hostelxpress_api_select on public.order_events for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on public.order_events for insert to hostelxpress_api with check (true);

-- public.pilot_schedule (SELECT)
drop policy if exists hostelxpress_api_select on public.pilot_schedule;
create policy hostelxpress_api_select on public.pilot_schedule for select to hostelxpress_api using (true);

-- public.pilot_merchants (SELECT, UPDATE)
drop policy if exists hostelxpress_api_select on public.pilot_merchants;
drop policy if exists hostelxpress_api_update on public.pilot_merchants;
create policy hostelxpress_api_select on public.pilot_merchants for select to hostelxpress_api using (true);
create policy hostelxpress_api_update on public.pilot_merchants for update to hostelxpress_api using (true) with check (true);

-- public.pilot_items (SELECT)
drop policy if exists hostelxpress_api_select on public.pilot_items;
create policy hostelxpress_api_select on public.pilot_items for select to hostelxpress_api using (true);

-- public.pilot_departures (SELECT, UPDATE for FOR UPDATE row lock)
drop policy if exists hostelxpress_api_select on public.pilot_departures;
drop policy if exists hostelxpress_api_update on public.pilot_departures;
create policy hostelxpress_api_select on public.pilot_departures for select to hostelxpress_api using (true);
create policy hostelxpress_api_update on public.pilot_departures for update to hostelxpress_api using (true) with check (true);

-- public.pilot_quotes (SELECT, INSERT, UPDATE for FOR UPDATE row lock)
drop policy if exists hostelxpress_api_select on public.pilot_quotes;
drop policy if exists hostelxpress_api_insert on public.pilot_quotes;
drop policy if exists hostelxpress_api_update on public.pilot_quotes;
create policy hostelxpress_api_select on public.pilot_quotes for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on public.pilot_quotes for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on public.pilot_quotes for update to hostelxpress_api using (true) with check (true);

-- public.pilot_orders (SELECT, INSERT, UPDATE)
drop policy if exists hostelxpress_api_select on public.pilot_orders;
drop policy if exists hostelxpress_api_insert on public.pilot_orders;
drop policy if exists hostelxpress_api_update on public.pilot_orders;
create policy hostelxpress_api_select on public.pilot_orders for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on public.pilot_orders for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on public.pilot_orders for update to hostelxpress_api using (true) with check (true);

-- hostelxpress_private.pickup_otp_challenges (SELECT, INSERT, UPDATE; RLS enabled in 0004)
drop policy if exists hostelxpress_api_select on hostelxpress_private.pickup_otp_challenges;
drop policy if exists hostelxpress_api_insert on hostelxpress_private.pickup_otp_challenges;
drop policy if exists hostelxpress_api_update on hostelxpress_private.pickup_otp_challenges;
create policy hostelxpress_api_select on hostelxpress_private.pickup_otp_challenges for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on hostelxpress_private.pickup_otp_challenges for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on hostelxpress_private.pickup_otp_challenges for update to hostelxpress_api using (true) with check (true);

-- hostelxpress_private.courier_code_messages (SELECT, INSERT, UPDATE; RLS enabled in 0004)
drop policy if exists hostelxpress_api_select on hostelxpress_private.courier_code_messages;
drop policy if exists hostelxpress_api_insert on hostelxpress_private.courier_code_messages;
drop policy if exists hostelxpress_api_update on hostelxpress_private.courier_code_messages;
create policy hostelxpress_api_select on hostelxpress_private.courier_code_messages for select to hostelxpress_api using (true);
create policy hostelxpress_api_insert on hostelxpress_private.courier_code_messages for insert to hostelxpress_api with check (true);
create policy hostelxpress_api_update on hostelxpress_private.courier_code_messages for update to hostelxpress_api using (true) with check (true);

-- -----------------------------------------------------------------------------
-- -----------------------------------------------------------------------------
-- 4b. Narrow Supabase PostgREST (`authenticated` / `anon`) grants
--     FastAPI owns all student reads and enforces qr_image_url expiry/status
--     guards, payment state hiding, and redaction of idempotency keys.
-- -----------------------------------------------------------------------------
revoke select on table public.transactions from public, anon, authenticated;
drop policy if exists transactions_select_own on public.transactions;
-- Column-safe note for public.orders: FastAPI (`GET /v1/orders`) strips
-- `idempotency_key` and `request_fingerprint`. Revoke broad SELECT so direct
-- PostgREST queries cannot read internal request metadata either.
revoke select on table public.orders from public, anon, authenticated;
drop policy if exists orders_select_own on public.orders;

-- -----------------------------------------------------------------------------
-- 5. Keep `hostelxpress_health` strictly read-only (SELECT only for /health)
--    If this role exists on the target DB, strip all write/DDL privileges.
--    STAGING NOTE: Skip or re-apply `supabase/staging/booking_permissions.sql`
--    ONLY on the isolated staging-booking DB while STAGING_BOOKING_USER_ID is used.
-- -----------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_catalog.pg_roles where rolname = 'hostelxpress_health') then
    alter role hostelxpress_health
      nosuperuser nocreatedb nocreaterole nobypassrls noreplication;
    revoke create on schema public, hostelxpress_private from hostelxpress_health;
    revoke all on all tables in schema public from hostelxpress_health;
    revoke all on all tables in schema hostelxpress_private from hostelxpress_health;
    revoke usage on schema hostelxpress_private from hostelxpress_health;
    grant usage on schema public to hostelxpress_health;
    -- /health executes `SELECT 1` only, which requires no table privileges.
    -- Intentionally no SELECT on public.pilot_merchants (staff_token) or PII tables.
  end if;
end
$$;

commit;

-- =============================================================================
-- 6. Verification Queries (run after COMMIT in SQL Editor or psql)
-- =============================================================================
-- In psql, you can also run:
--   \du hostelxpress_api
--   \du hostelxpress_health
--
-- Pure SQL verification (works in Supabase SQL Editor):

select rolname, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls, rolcanlogin, rolreplication
from pg_catalog.pg_roles
where rolname in ('hostelxpress_api', 'hostelxpress_health')
order by rolname;

select
  t.table_schema || '.' || t.table_name as table_name,
  has_table_privilege('hostelxpress_api', format('%I.%I', t.table_schema, t.table_name), 'SELECT') as can_select,
  has_table_privilege('hostelxpress_api', format('%I.%I', t.table_schema, t.table_name), 'INSERT') as can_insert,
  has_table_privilege('hostelxpress_api', format('%I.%I', t.table_schema, t.table_name), 'UPDATE') as can_update,
  has_table_privilege('hostelxpress_api', format('%I.%I', t.table_schema, t.table_name), 'DELETE') as can_delete,
  has_table_privilege('hostelxpress_api', format('%I.%I', t.table_schema, t.table_name), 'TRUNCATE') as can_truncate
from information_schema.tables t
where t.table_schema in ('public', 'hostelxpress_private')
  and t.table_type = 'BASE TABLE'
order by t.table_schema, t.table_name;

-- Expected negative safety checks (ALL rows must return false):
select
  has_schema_privilege('hostelxpress_api', 'public', 'CREATE') as public_create,
  has_schema_privilege('hostelxpress_api', 'hostelxpress_private', 'CREATE') as private_create,
  has_table_privilege('hostelxpress_api', 'public.orders', 'DELETE') as orders_delete,
  has_table_privilege('hostelxpress_api', 'public.transactions', 'DELETE') as tx_delete,
  has_table_privilege('hostelxpress_api', 'hostelxpress_private.device_credentials', 'UPDATE') as dev_cred_update,
  has_table_privilege('hostelxpress_api', 'hostelxpress_private.incidents', 'SELECT') as incidents_select,
  has_table_privilege('hostelxpress_api', 'hostelxpress_private.webhook_inbox', 'UPDATE') as webhook_update,
  has_table_privilege('hostelxpress_api', 'hostelxpress_private.schema_migrations', 'INSERT') as mig_insert,
  has_column_privilege('hostelxpress_api', 'public.pilot_merchants', 'staff_token', 'UPDATE') as pm_token_update,
  has_table_privilege('authenticated', 'public.transactions', 'SELECT') as auth_tx_select,
  has_table_privilege('authenticated', 'public.orders', 'SELECT') as auth_orders_select;

-- Check RLS policies attached to hostelxpress_api:
select schemaname, tablename, policyname, cmd
from pg_policies
where 'hostelxpress_api' = any(roles)
order by schemaname, tablename, cmd;

-- =============================================================================
-- 7. Rollback Notes (emergency only — run as `postgres`)
-- =============================================================================
-- 1. First point Render `DATABASE_URL` back to the rotated fallback credential
--    and redeploy/verify `curl /health` returns 200.
-- 2. To remove `hostelxpress_api` completely after terminating active sessions:
--
--    select pg_terminate_backend(pid)
--    from pg_stat_activity
--    where usename = 'hostelxpress_api';
--
--    -- Drop policies created in section 4:
--    do $$
--    declare r record;
--    begin
--      for r in
--        select schemaname, tablename, policyname
--        from pg_policies
--        where 'hostelxpress_api' = any(roles)
--      loop
--        execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
--      end loop;
--    end $$;
--
--    revoke all on all tables in schema public, hostelxpress_private from hostelxpress_api;
--    revoke all on all sequences in schema public from hostelxpress_api;
--    alter default privileges in schema public revoke select on tables from hostelxpress_api;
--    alter default privileges in schema public revoke usage, select on sequences from hostelxpress_api;
--    revoke usage on type public.bot_status, public.order_status, public.transaction_status from hostelxpress_api;
--    revoke usage on schema public, hostelxpress_private from hostelxpress_api;
--    drop role if exists hostelxpress_api;
--
-- Note: Do NOT re-run `supabase/staging/booking_permissions.sql` on production.
