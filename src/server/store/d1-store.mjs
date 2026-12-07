import { bytesToHex, hexToBytes } from '../hex.mjs';

/**
 * Cloudflare D1 implementation of the `store` interface (PLAN.md section 9).
 * Talks to D1's HTTP REST API directly (`/accounts/:id/d1/database/:id/query`)
 * — no Cloudflare Worker involved, same shape as how supabase-store.mjs
 * calls Supabase's REST API from here.
 *
 * `id` is interpreted the same way the Supabase implementation did: a
 * Uint8Array(8) read as a signed 64-bit two's-complement integer, which
 * matches SQLite's own `INTEGER PRIMARY KEY` (also a signed 64-bit
 * integer) exactly — no conversion between numbering schemes needed.
 *
 * D1's REST API leaves BLOB parameter encoding undocumented, and
 * Cloudflare's own Workers-binding docs say BigInt isn't supported there
 * either (JS numbers only, safe up to 2^53) — both would risk silent
 * corruption for an 8-byte signed id or a 4096-byte ciphertext bound as a
 * query parameter. Verified empirically against a real D1 database
 * instead of trusting either gap: a literal `X'<hex>'` blob and a literal
 * decimal integer embedded directly in the SQL text round-trip exactly at
 * both ends of the signed 64-bit range (-9223372036854775808 and
 * 9223372036854775807), confirmed byte-for-byte via `CAST(id AS TEXT)`
 * and `hex(col)` on read. So every value here is inlined as a literal,
 * never passed through the `params` array — safe to embed because each
 * literal's own alphabet (plain decimal digits, or `[0-9a-f]` hex digits)
 * cannot contain a quote or any other SQL metacharacter.
 */
export function createD1Store({ accountId, databaseId, apiToken, table = 'pages' }) {
	if (!accountId || !databaseId || !apiToken) {
		throw new Error('createD1Store requires accountId, databaseId and apiToken');
	}
	const endpoint = `https://api.cloudflare.com/client/v4/accounts/${accountId}/d1/database/${databaseId}/query`;

	async function query(sql) {
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: {
				authorization: `Bearer ${apiToken}`,
				'content-type': 'application/json',
			},
			body: JSON.stringify({ sql }),
		});
		const body = await response.json();
		if (!response.ok || !body.success) {
			throw new Error(body.errors?.[0]?.message ?? `D1 query failed with status ${response.status}`);
		}
		return body.result[0];
	}

	return {
		async get(id) {
			const result = await query(
				`select hex(nonce) as nonce, hex(ciphertext) as ciphertext, hex(write_token_hash) as write_token_hash ` +
					`from ${table} where id = ${idLiteral(id)}`,
			);
			const row = result.results[0];
			if (!row) return null;
			return {
				nonce: hexToBytes(row.nonce),
				ciphertext: hexToBytes(row.ciphertext),
				writeTokenHash: hexToBytes(row.write_token_hash),
			};
		},

		async put(id, row) {
			await query(
				`insert into ${table} (id, nonce, ciphertext, write_token_hash) ` +
					`values (${idLiteral(id)}, ${blobLiteral(row.nonce)}, ${blobLiteral(row.ciphertext)}, ${blobLiteral(row.writeTokenHash)}) ` +
					`on conflict (id) do update set nonce = excluded.nonce, ciphertext = excluded.ciphertext, write_token_hash = excluded.write_token_hash`,
			);
		},

		async delete(id) {
			await query(`delete from ${table} where id = ${idLiteral(id)}`);
		},

		async count() {
			const result = await query(`select count(*) as count from ${table}`);
			return Number(result.results[0].count);
		},
	};
}

function idLiteral(idBytes) {
	const view = new DataView(idBytes.buffer, idBytes.byteOffset, idBytes.byteLength);
	return view.getBigInt64(0, false).toString();
}

function blobLiteral(bytes) {
	return `X'${bytesToHex(bytes)}'`;
}
