// "Your pages" persistence (PLAN.md section 8): the full edit link,
// fragment included, saved in localStorage. The fragment never went to
// the server, so saving it locally doesn't betray the model — it's the
// only way to return to a page without a login system.
//
// Storage is injected (defaults to the real localStorage) so this stays
// unit-testable without a browser.

const STORAGE_KEY = 'dammeli:pages';

function readAll(storage) {
	try {
		const raw = storage.getItem(STORAGE_KEY);
		const parsed = raw ? JSON.parse(raw) : [];
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		// Corrupt data or storage unavailable (private browsing, quota):
		// fail soft, treat it as empty rather than breaking the app.
		return [];
	}
}

/** @returns {boolean} whether the list was actually written. */
function writeAll(storage, pages) {
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(pages));
		return true;
	} catch {
		// Same as above: the create flow still works, but the caller is
		// told, so the Created screen can hand out the edit link instead of
		// silently leaving a page nobody can ever edit (critique F8).
		return false;
	}
}

export function createLocalPagesStore(storage = globalThis.localStorage) {
	return {
		/** @param {{id: string, editLink: string}} page */
		save(page) {
			// Only a real edit link (#1m…): a wrong or empty one stored here
			// would orphan the page for good (red team P0-1).
			if (!/#1m/.test(String(page?.editLink ?? ''))) return false;
			const pages = readAll(storage).filter((p) => p.id !== page.id);
			pages.push(page);
			return writeAll(storage, pages);
		},
		list() {
			return readAll(storage);
		},
		/** Newest first by savedAt; pages saved before savedAt existed keep
		 * their stored order, after the dated ones (critique F15). */
		recent() {
			return readAll(storage)
				.map((page, index) => ({ page, index }))
				.sort((a, b) => {
					const ta = typeof a.page.savedAt === 'number' ? a.page.savedAt : -1;
					const tb = typeof b.page.savedAt === 'number' ? b.page.savedAt : -1;
					return tb - ta || b.index - a.index;
				})
				.map(({ page }) => page);
		},
		/** @param {string} id */
		get(id) {
			return readAll(storage).find((p) => p.id === id) ?? null;
		},
		/** The saved page whose share link carries this fragment, if any.
		 * Compared locally: nothing about it is sent anywhere (C2). */
		findByReadFragment(fragment) {
			if (!fragment) return null;
			return (
				readAll(storage).find((p) => {
					try {
						return p.readLink && new URL(p.readLink).hash === fragment;
					} catch {
						return false;
					}
				}) ?? null
			);
		},
		/** @param {string} id */
		remove(id) {
			writeAll(
				storage,
				readAll(storage).filter((p) => p.id !== id),
			);
		},
	};
}
