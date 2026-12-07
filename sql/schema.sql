-- dammeli schema (PLAN.md section 4), for Cloudflare D1 (SQLite). Four
-- columns, nothing else: no created_at, expires_at, counters, or
-- references to the user.
--
-- Run once against the D1 database — via the Cloudflare dashboard's D1
-- console ("Execute SQL") or `wrangler d1 execute <db> --remote --file sql/schema.sql`.

create table if not exists pages (
	id                integer primary key,      -- 64 bit signed rowid, derived from read_key
	nonce             blob not null,
	ciphertext        blob not null,             -- always exactly 4096 bytes, validated by the server
	write_token_hash  blob not null
);

-- No RLS here (SQLite has none, and D1 has no equivalent of Supabase's
-- public anon-key REST surface to lock down in the first place): a D1
-- database is reachable only through Cloudflare's authenticated API with
-- an account-scoped token, which never leaves the server (see
-- src/server/store/d1-store.mjs) — there's no public, unauthenticated
-- endpoint for this table to accidentally expose.
