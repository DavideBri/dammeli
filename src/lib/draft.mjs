// The editor's unsaved draft (critique F14): kept in sessionStorage so a
// creator who switches to their bank or Revolut app to look up a value,
// or opens "How it works", finds the form as they left it when they come
// back, even if the browser reloaded the tab meanwhile.
//
// sessionStorage, not localStorage: it lives only as long as the tab, so
// payment details typed into a page never created don't linger on the
// device. It holds the same plaintext the user is typing, never a key,
// and never leaves the browser (constraint C1 is about the key; nothing
// here is sent anywhere). Cleared the moment the page is created.
//
// Stored as a payload ({title, methods}, PLAN.md section 5), so
// restoring is just the editor's existing `prefill` path.

const KEY = 'dammeli:draft';

/**
 * `key` defaults to the new-page draft. An edit session passes its own
 * (`dammeli:draft:<page id>`) so unsaved changes to an existing page
 * survive opening another page or the list (critique F6), page by page.
 */
export function createDraftStore(storage = globalThis.sessionStorage, key = KEY) {
	return {
		/** @returns {{title?: string, methods: Array} | null} */
		load() {
			try {
				const raw = storage?.getItem(key);
				if (!raw) return null;
				const draft = JSON.parse(raw);
				if (!draft || !Array.isArray(draft.methods)) return null;
				if (draft.methods.length === 0 && !draft.title) return null;
				return draft;
			} catch {
				return null;
			}
		},
		save(payload) {
			try {
				if (!payload || (payload.methods.length === 0 && !payload.title)) storage?.removeItem(key);
				else storage?.setItem(key, JSON.stringify(payload));
			} catch {
				// Storage full or disabled (private mode): the draft is a
				// convenience, never worth an error.
			}
		},
		clear() {
			try {
				storage?.removeItem(key);
			} catch {
				// Same as above.
			}
		},
	};
}
