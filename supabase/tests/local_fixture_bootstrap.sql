-- DISPOSABLE LOCAL/CI PostgreSQL ONLY. Never apply this to Supabase or a real Auth schema.
-- Empty Auth-shaped prerequisites for migration syntax, ACL and no-JWT denial tests.
-- These stubs cannot establish provider JWT/OTP/member acceptance.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users(id uuid primary key);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
create schema extensions;
create extension pgcrypto with schema extensions;
