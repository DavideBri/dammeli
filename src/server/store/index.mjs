import { createMemoryStore } from './memory-store.mjs';
import { createSupabaseStore } from './supabase-store.mjs';
import { createD1Store } from './d1-store.mjs';

/**
 * Picks the store implementation from environment variables. Cloudflare
 * D1 first (the current target, PLAN.md's "Migration note" — chosen over
 * Supabase for not pausing an idle free-tier database), Supabase second
 * only so an environment mid-migration keeps working without code changes,
 * in-memory last: convenient for local development, but data doesn't
 * survive a function restart.
 */
export function createStoreFromEnv(env = process.env) {
	const accountId = env.CLOUDFLARE_ACCOUNT_ID;
	const databaseId = env.CLOUDFLARE_DATABASE_ID;
	const apiToken = env.CLOUDFLARE_API_TOKEN;
	if (accountId && databaseId && apiToken) {
		return createD1Store({ accountId, databaseId, apiToken });
	}

	const url = env.SUPABASE_URL;
	const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY;
	if (url && serviceRoleKey) {
		return createSupabaseStore({ url, serviceRoleKey });
	}

	return createMemoryStore();
}

export { createMemoryStore, createSupabaseStore, createD1Store };
