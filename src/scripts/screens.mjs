// Switches between the app's three full-screen states (editor, created,
// viewer). Plain visibility toggling on in-memory DOM, never a
// `location.hash` change — the fragment stays reserved for the read/write
// link the app was opened with (constraint C2, PLAN.md section 2).
// "Your pages" (your-pages.mjs) isn't one of these — it's a bottom sheet
// over whichever of these is already showing, not a `[data-screen]`.

let firstShow = true;

/**
 * After the first screen (whatever boot() shows on load, where the
 * browser's own focus handling is right), every switch moves focus to the
 * new screen's main heading: otherwise focus stays on a button that just
 * got hidden and a screen reader announces nothing (WCAG 2.4.3).
 */
export function showScreen(name) {
	let shown = null;
	for (const el of document.querySelectorAll('[data-screen]')) {
		el.hidden = el.dataset.screen !== name;
		if (!el.hidden) shown = el;
	}
	if (firstShow) {
		firstShow = false;
		return;
	}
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
