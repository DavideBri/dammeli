// Copy to the clipboard without ever failing silently (critique F6).
//
// `navigator.clipboard.writeText` is refused in plenty of places a payer
// actually opens a dammeli link: WhatsApp's and Instagram's in-app
// browsers, pages without a recent user gesture, older WebViews. The old
// `execCommand('copy')` on a selected, off-screen <textarea> still works in
// most of those, so it's the fallback. When both fail, this returns false
// and the caller shows the value as selectable text instead
// (viewer.mjs's showCopyFallback()), so the payer can still copy it by hand.
//
// The textarea is hidden with a class (`.ds-offscreen`), never an inline
// style: CSP's style-src forbids those (PLAN.md section 9).

/**
 * @param {string} value
 * @returns {Promise<boolean>} whether the value is now on the clipboard
 */
export async function copyText(value, { nav = globalThis.navigator, doc = globalThis.document } = {}) {
	if (nav?.clipboard?.writeText) {
		try {
			await nav.clipboard.writeText(value);
			return true;
		} catch {
			// Refused (permissions, in-app browser): try the legacy path below.
		}
	}
	return legacyCopy(value, doc);
}

function legacyCopy(value, doc) {
	if (!doc?.createElement || !doc.body || typeof doc.execCommand !== 'function') return false;
	const area = doc.createElement('textarea');
	area.value = value;
	// readonly: no on-screen keyboard popping up on iOS while it's selected.
	area.setAttribute('readonly', '');
	area.setAttribute('aria-hidden', 'true');
	area.tabIndex = -1;
	area.className = 'ds-offscreen';
	doc.body.appendChild(area);
	let ok = false;
	try {
		area.select();
		area.setSelectionRange?.(0, value.length);
		ok = doc.execCommand('copy') === true;
	} catch {
		ok = false;
	} finally {
		area.remove();
	}
	return ok;
}
