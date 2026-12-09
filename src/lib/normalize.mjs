// Pure, DOM-free normalization for the editor's payment method inputs
// (PLAN.md section 7, point 2: "tolerance for messy pastes"). No
// side effects, easy to unit test independently of any UI.

/**
 * Extracts a bare handle from a messy paste. If the input parses as a URL
 * whose host matches one of `domains`, returns the last path segment
 * (e.g. `https://www.paypal.me/brunoxyz?locale=it` -> `brunoxyz`).
 * Otherwise returns the trimmed input unchanged — safer than guessing
 * wrong on something we don't recognize.
 */
export function normalizeHandleFromUrl(input, domains) {
	const trimmed = (input ?? '').trim();
	if (!trimmed) return '';

	let candidate = trimmed;
	const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
	try {
		const url = new URL(withProtocol);
		const host = url.hostname.replace(/^www\./i, '').toLowerCase();
		if (domains.some((d) => host === d || host.endsWith(`.${d}`))) {
			const segments = url.pathname.split('/').filter(Boolean);
			if (segments.length > 0) {
				candidate = segments[segments.length - 1];
			}
		}
	} catch {
		// Not a parseable URL at all: keep the trimmed input as-is.
	}

	return candidate.replace(/^@/, '').trim();
}

/** Strips whitespace and uppercases an IBAN pasted with spaces. */
export function normalizeIban(input) {
	return (input ?? '').replace(/\s+/g, '').toUpperCase();
}

/**
 * Last `length` characters of a value, for the visual confirmation
 * required by PLAN.md section 7 point 4 ("icon plus last few
 * characters"). Never the whole value: confirmation is not a review
 * screen.
 */
export function confirmationSuffix(value, length = 4) {
	const v = value ?? '';
	return v.length <= length ? v : v.slice(-length);
}

/**
 * First `head` characters, an ellipsis, last `tail` — e.g. "+39…417" for
 * a phone number. Same spirit as confirmationSuffix: recognizable without
 * repeating the whole value, for the editor's "reuse this contact"
 * suggestion chip (a full phone number there would be redundant with the
 * field the user is about to fill from it).
 */
export function maskMiddle(value, { head = 3, tail = 3 } = {}) {
	const v = (value ?? '').trim();
	if (v.length <= head + tail) return v;
	return `${v.slice(0, head)}…${v.slice(-tail)}`;
}

/**
 * IBAN length per country, for the SEPA area (where every method this
 * product supports lives). A country not listed here still gets the
 * checksum check below, just not a length check: better than rejecting a
 * real IBAN because a table is incomplete.
 */
export const IBAN_LENGTHS = {
	AD: 24, AT: 20, BE: 16, BG: 22, CH: 21, CY: 28, CZ: 24, DE: 22, DK: 18,
	EE: 20, ES: 24, FI: 18, FR: 27, GB: 22, GI: 23, GR: 27, HR: 21, HU: 28,
	IE: 22, IS: 26, IT: 27, LI: 21, LT: 20, LU: 20, LV: 21, MC: 27, MT: 31,
	NL: 18, NO: 15, PL: 28, PT: 25, RO: 24, SE: 24, SI: 19, SK: 24, SM: 27,
	VA: 22,
};

/**
 * Checks an already-normalized IBAN (normalizeIban): shape, the
 * country's length, and the ISO 7064 mod-97 check digits. The checksum
 * is what catches a mistyped or swapped digit anywhere in the number,
 * which a "ends with 3456" confirmation never could (critique F1: a wrong
 * IBAN is "the worst possible failure", PLAN.md section 7).
 *
 * @returns {{ok: true} | {ok: false, reason: 'format'|'length'|'checksum', country?: string, expected?: number, actual?: number}}
 */
export function validateIban(iban) {
	const v = iban ?? '';
	if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(v)) return { ok: false, reason: 'format' };
	const country = v.slice(0, 2);
	const expected = IBAN_LENGTHS[country];
	if (expected && v.length !== expected) {
		return { ok: false, reason: 'length', country, expected, actual: v.length };
	}
	// Move the first 4 chars to the end, letters -> 10..35, then mod 97
	// digit by digit (the full number is far beyond Number precision).
	const rearranged = v.slice(4) + v.slice(0, 4);
	let remainder = 0;
	for (const ch of rearranged) {
		const code = ch.charCodeAt(0);
		const digits = code >= 65 ? String(code - 55) : ch;
		for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97;
	}
	return remainder === 1 ? { ok: true } : { ok: false, reason: 'checksum', country };
}
