// Switches between the app's four full-screen states (editor, created,
// your-pages, viewer). Plain visibility toggling on in-memory DOM, never
// a `location.hash` change — the fragment stays reserved for the read/
// write link the app was opened with (constraint C2, PLAN.md section 2).

let firstShow = true;
let currentScreen = null;
let previousScreen = null;

/** The screen shown before the current one (for "Back" from Your pages). */
export function getPreviousScreen() {
	return previousScreen;
}

/**
 * After the first screen (whatever boot() shows on load, where the
 * browser's own focus handling is right), every switch moves focus to the
 * new screen's main heading: otherwise focus stays on a button that just
 * got hidden and a screen reader announces nothing (WCAG 2.4.3).
 */
export function showScreen(name) {
	if (name !== currentScreen) {
		previousScreen = currentScreen;
		currentScreen = name;
	}
	let shown = null;
	for (const el of document.querySelectorAll('[data-screen]')) {
		el.hidden = el.dataset.screen !== name;
		if (!el.hidden) shown = el;
	}
	if (firstShow) {
		firstShow = false;
		document.dispatchEvent(new CustomEvent('dammeli:screen', { detail: name }));
		return;
	}
	document.dispatchEvent(new CustomEvent('dammeli:screen', { detail: name }));
	const heading = [...(shown?.querySelectorAll('h1') ?? [])].find((h) => !h.closest('[hidden]'));
	if (heading) {
		heading.tabIndex = -1;
		heading.focus();
	}
	window.scrollTo(0, 0);
}

/**
 * Follows a read/write/home link (an actual URL, not an in-app screen
 * switch) in a way that's guaranteed to re-run `boot()`. A plain
 * `<a href>`/`location.href =`/`window.open` to a URL that differs from
 * the current one only by its fragment never reloads the document —
 * that's standard browser behavior (the same "soft" navigation as
 * clicking a same-page `#section` anchor), not a bug specific to any one
 * browser — so `boot()` would never re-run and the app would keep
 * showing whatever it already rendered. Forces a real reload for that
 * case; anything that isn't same-page just navigates normally.
 */
export function navigateHard(url) {
	const target = new URL(url, location.href);
	const current = new URL(location.href);
	const samePage =
		target.origin === current.origin && target.pathname === current.pathname && target.search === current.search;
	if (samePage) {
		location.hash = target.hash;
		location.reload();
	} else {
		location.href = url;
	}
}

/*
 * In-app history (critique F10). Screens opened on top of the one boot()
 * shows (Your pages, a page's share view, the preview) get their own
 * history entry, so the browser's Back button and Android's back gesture
 * step back inside the app instead of leaving it. Entries carry only a
 * screen name and an index, keep the same URL, and never touch the
 * fragment: nothing new reaches the address bar or the server (C2).
 *
 * Several screens share one DOM root (the share view shows a new page, a
 * saved page or one opened from the list), so each entry keeps the
 * function that draws it and Back/Forward redraws it: otherwise the
 * screen showed whichever page was drawn last. An entry from another
 * document (after a reload) or one whose page is gone falls back to the
 * base screen instead of an empty or stale one.
 */
const DOC = String(globalThis.performance?.timeOrigin ?? 0);
let baseScreen = null;
let baseRender = null;
let seq = 0;
const renders = new Map();
let popBound = false;

function bindPop() {
	if (popBound) return;
	popBound = true;
	window.addEventListener('popstate', (event) => {
		const state = event.state;
		if (state?.dammeliScreen && state.doc === DOC) {
			const render = renders.get(state.id);
			if (!render || render() !== false) {
				showScreen(state.dammeliScreen);
				return;
			}
		}
		if (baseRender?.() === false) return;
		if (baseScreen) showScreen(baseScreen);
	});
}

/**
 * The screen Back returns to once every pushed screen is closed. `render`
 * redraws it on the way back; returning false means it handled the way
 * back itself (e.g. a reload).
 */
export function setBaseScreen(name, render = null) {
	bindPop();
	baseScreen = name;
	baseRender = render;
	showScreen(name);
}

/** Opens a screen on top of the current one, with its own history entry.
 * `render` redraws its content when Back/Forward returns to it; it can
 * return false when that content no longer exists. */
export function pushScreen(name, render = null) {
	bindPop();
	const id = ++seq;
	if (render) renders.set(id, render);
	history.pushState({ dammeliScreen: name, doc: DOC, id }, '');
	showScreen(name);
}

/** Closes the screen on top: the same as the browser's Back. */
export function popScreen() {
	if (history.state?.dammeliScreen && history.state.doc === DOC) history.back();
	else if (baseScreen) {
		if (baseRender?.() === false) return;
		showScreen(baseScreen);
	}
}
