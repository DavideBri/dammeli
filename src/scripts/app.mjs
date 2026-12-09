// Page bootstrap. This is the ONLY place in the whole app that reads
// `location.hash` (constraint C2, PLAN.md section 2): every other file
// that needs the fragment receives it as a plain argument from here.
//
// One static page serves three URL-driven states, chosen entirely
// client-side since the id never appears in the URL (PLAN.md section 3):
//   - no fragment            -> the editor, for creating a new page
//   - a read fragment (#1r…) -> the public read-only viewer
//   - a write fragment (#1m…) -> the editor, prefilled, for editing an
//                                 existing page
// "Created" and "Your pages" are reached from inside the app (buttons),
// never from the URL — src/scripts/screens.mjs just toggles visibility.
//
// The editor form is hidden by default in the markup and only shown by
// this file, so a read/write link never flashes the wrong content first.

import { initEditor } from './editor.mjs';
import { initCreateFlow } from './create-flow.mjs';
import { initYourPages, renderHomePages } from './your-pages.mjs';
import { pagesButton, fetchPayload } from './page-view.mjs';
import { createLocalPagesStore } from '../lib/local-pages.mjs';
import { showViewerState, renderViewerError, viewerErrorKind, renderViewerPage } from './viewer.mjs';
import * as api from '../lib/api.mjs';
import { detectLang, t } from '../lib/i18n.mjs';
import { getSavedTheme, setSavedTheme, applyTheme, effectiveTheme } from '../lib/theme.mjs';
import { showScreen, setBaseScreen, navigateHard } from './screens.mjs';
import { createDraftStore } from '../lib/draft.mjs';
import { assemblePayload } from '../lib/payload.mjs';
import * as ui from './ui.mjs';

/**
 * The viewer's error screen (viewer.mjs renderViewerError). Retry is a
 * plain reload: the fragment stays in the address bar and, as always,
 * never reaches the server (constraint C2).
 */
function showViewerError(viewerRoot, lang, kind, { topBar = true } = {}) {
	if (topBar) {
		buildViewerTopBar(viewerRoot, lang);
		showScreen('viewer');
	}
	showViewerState(viewerRoot, 'error');
	renderViewerError(viewerRoot.querySelector('[data-viewer-state="error"]'), kind, lang, {
		onRetry: () => location.reload(),
	});
}

/**
 * The editor's bar. "Your pages" is a labelled button with how many
 * there are, shown only when there are some (critique F1): the old lone
 * bookmark read as "save this page" and said nothing about whether any
 * pages existed. In edit mode the bar says what this screen is (F3).
 */
function buildEditorTopBar(editorRoot, lang, { onPages, count = 0, title } = {}) {
	const themeIcon = () => (effectiveTheme() === 'dark' ? 'sun' : 'moon');
	const themeLabel = () => (effectiveTheme() === 'dark' ? t(lang, 'nav.themeLight') : t(lang, 'nav.themeDark'));

	function render() {
		const themeBtn = ui.iconButton({
			iconName: themeIcon(),
			label: themeLabel(),
			onClick: () => {
				setSavedTheme(effectiveTheme() === 'dark' ? 'light' : 'dark');
				applyTheme(getSavedTheme());
				render();
			},
		});
		const right = count > 0 ? [pagesButton(lang, count, onPages), themeBtn] : [themeBtn];
		const { header } = ui.topBar({ title, right });
		editorRoot.querySelector('[data-topbar-editor]').replaceChildren(header);
	}
	render();
}

function buildViewerTopBar(viewerRoot, lang) {
	// The wordmark sits in its usual title slot (left) and doubles as a home
	// link, same as everywhere else it appears with no page title of its
	// own — see ui.mjs's topBar(). The "make your own" CTA moves here from
	// the footer, on the right, where it's seen without scrolling.
	const createCta = ui.button({
		variant: 'primary',
		size: 'sm',
		text: t(lang, 'viewer.footerCta'),
		onClick: () => navigateHard('/'),
	});
	// A quiet shine sweep, not a shout: it waits a few seconds (so it
	// doesn't fire before anyone's even looked at the page) and keeps
	// recurring, slowly, for as long as a visitor lingers on someone
	// else's payment page without noticing this button exists.
	createCta.classList.add('viewer-create-cta');
	const { header, titleWrap } = ui.topBar({ right: [createCta] });
	titleWrap.querySelector('.ds-wordmark-link')?.addEventListener('click', (event) => {
		// Same reasoning as the "how it works"/"privacy" footer links: this
		// page and "/" share a path, only the fragment differs, so a plain
		// click would never reload and boot() would never switch back to
		// the editor.
		if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		navigateHard('/');
	});
	viewerRoot.querySelector('[data-topbar-viewer]').replaceChildren(header);
}

export async function boot() {
	const lang = detectLang();
	document.documentElement.lang = lang;
	// Once, here, regardless of which screen boot() ends up showing — not
	// just inside buildEditorTopBar(), which left the read-only viewer
	// never applying a saved dark-mode override and silently falling back
	// to the OS preference instead.
	applyTheme(getSavedTheme());

	const editorRoot = document.querySelector('[data-screen="editor"]');
	const yourPagesRoot = document.querySelector('[data-screen="your-pages"]');
	const viewerRoot = document.querySelector('[data-screen="viewer"]');

	const store = createLocalPagesStore();
	// Set once a new page has been created in this document: from then on
	// the editor still holds that page's values, so "New page" must start
	// from a clean load instead of showing them again (critique F3/F4).
	let createdHere = false;
	const yourPages = initYourPages(yourPagesRoot, lang, {
		store,
		// A truly new page: an edit session or a just-created page reload
		// blank at "/" (navigateHard); a draft in progress is shown as is.
		onNew: () => {
			if (location.hash || createdHere) navigateHard('/');
			else history.back();
		},
	});
	const goToYourPages = () => yourPages.show();

	const hash = location.hash;
	// One document, one fragment. Chrome keeps the entries before a
	// hash-then-reload navigation as same-document, so Back or Forward can
	// change the fragment without re-running boot(): the editor of one
	// page would stay on screen under another page's link (red team P0-1).
	// Any such change reloads, so what is shown always matches the URL.
	const reloadOnFragmentChange = () => {
		if (location.hash !== hash) location.reload();
	};
	window.addEventListener('hashchange', reloadOnFragmentChange);
	window.addEventListener('popstate', reloadOnFragmentChange);

	if (!hash) {
		editorRoot.hidden = false;
		const homePages = editorRoot.querySelector('[data-home-pages]');
		const refreshHome = () => {
			buildEditorTopBar(editorRoot, lang, { onPages: goToYourPages, count: yourPages.count() });
			renderHomePages(homePages, lang, { store, onOpen: yourPages.open, onAll: goToYourPages });
		};
		refreshHome();
		// Back on the editor after deleting a page from its share view,
		// or a page created or deleted in another tab.
		document.addEventListener('dammeli:screen', (event) => {
			if (event.detail === 'editor' && !createdHere) refreshHome();
		});
		window.addEventListener('storage', (event) => {
			if (event.key === 'dammeli:pages' && !createdHere) refreshHome();
		});
		// The unsaved draft (src/lib/draft.mjs): restored here, saved on
		// every change, cleared once the page exists.
		const draft = createDraftStore();
		const editor = initEditor(editorRoot, lang, {
			prefill: draft.load(),
			onChange: () => {
				if (createdHere) return;
				draft.save(assemblePayload(editor.getCards(), { title: editor.getTitle() }));
			},
		});
		initCreateFlow(editorRoot, editor, lang, {
			localPages: store,
			onPages: goToYourPages,
			onCreated: () => {
				createdHere = true;
				draft.clear();
			},
		});
		setBaseScreen('editor');
		return;
	}

	const dammeli = await import(/* @vite-ignore */ '/crypto.js');
	let loaded;
	try {
		loaded = await dammeli.loadFromFragment(hash);
	} catch (error) {
		showViewerError(viewerRoot, lang, viewerErrorKind(error, { stage: 'link' }));
		return;
	}

	if (loaded.type !== 'r') {
		// A write fragment: load the existing page into the editor instead
		// of starting blank, since the whole point of an edit link is
		// changing something that already exists.
		editorRoot.hidden = false;
		const pageId = dammeli.toHex(loaded.id);
		buildEditorTopBar(editorRoot, lang, { onPages: goToYourPages, count: yourPages.count(), title: t(lang, 'edit.topTitle') });

		// The form itself (initEditor()'s DOM) doesn't exist yet: only the
		// fetch/decrypt below builds it, so a loader stands in meanwhile.
		const formEl = editorRoot.querySelector('[data-editor-form]');
		const loadingEl = editorRoot.querySelector('[data-editor-loading]');
		formEl.hidden = true;
		loadingEl.hidden = false;
		loadingEl.replaceChildren(ui.loader(t(lang, 'viewer.loading')));
		setBaseScreen('editor');

		let payload;
		try {
			payload = await fetchPayload(dammeli, loaded);
		} catch (error) {
			// An edit link is only ever opened by its creator: the error
			// speaks to them, with a way to tidy the list (critique F11),
			// not the payer's "ask whoever sent it".
			renderEditError(loadingEl, lang, viewerErrorKind(error), {
				saved: store.get(pageId),
				onRemove: () => {
					store.remove(pageId);
					ui.announce(t(lang, 'page.removed'));
					navigateHard('/');
				},
			});
			return;
		}

		// Unsaved changes to this page, kept per page for this tab
		// (critique F6): opening another page or the list no longer loses
		// them silently.
		const editDraft = createDraftStore(globalThis.sessionStorage, `dammeli:draft:${pageId}`);
		const saved = editDraft.load();
		const restored = saved && JSON.stringify(saved) !== JSON.stringify(payload) ? saved : null;
		if (!restored) editDraft.clear();

		loadingEl.hidden = true;
		formEl.hidden = false;
		const editor = initEditor(editorRoot, lang, {
			prefill: restored ?? payload,
			onChange: () => editDraft.save(assemblePayload(editor.getCards(), { title: editor.getTitle() })),
		});
		showEditIntro(editorRoot, lang, payload.title);
		if (restored) {
			const note = editorRoot.querySelector('[data-edit-draft-note]');
			const discard = ui.button({
				variant: 'ghost',
				size: 'sm',
				text: t(lang, 'edit.discard'),
				onClick: () => {
					editDraft.clear();
					location.reload();
				},
			});
			note.replaceChildren(ui.notice({ tone: 'neutral', iconName: 'info', body: t(lang, 'edit.draftRestored') }), discard);
			note.className = 'edit-draft-note';
			note.hidden = false;
		}
		initCreateFlow(editorRoot, editor, lang, {
			localPages: store,
			existingPage: loaded,
			onPages: goToYourPages,
			onSaved: () => {
				editDraft.clear();
				editorRoot.querySelector('[data-edit-draft-note]').hidden = true;
			},
		});
		return;
	}

	buildViewerTopBar(viewerRoot, lang);
	showScreen('viewer');
	showViewerState(viewerRoot, 'loading');
	viewerRoot.querySelector('[data-viewer-state="loading"]').replaceChildren(ui.loader(t(lang, 'viewer.loading')));
	try {
		const payload = await fetchPayload(dammeli, loaded);

		renderViewerPage(viewerRoot, payload, lang);
		document.title = `${payload.title || t(lang, 'viewer.defaultTitle')} — dammeli`;
		// The creator opening their own share link (from the chat they
		// sent it to) gets a quiet way to manage it (critique F17). The
		// match is local, against this browser's saved pages.
		const own = store.findByReadFragment(hash);
		if (own) showOwnPageLink(viewerRoot, lang, own);
		showViewerState(viewerRoot, 'loaded');
	} catch (error) {
		// A 404 from the API and a failed AES-GCM decrypt (tampered or
		// truncated data) both read as "not found", same spirit as the
		// server's own uniform 404 (PLAN.md section 6); only a network
		// failure gets its own message, since retrying can fix it.
		showViewerError(viewerRoot, lang, viewerErrorKind(error), { topBar: false });
	}
}

/** Edit mode says what it edits (critique F3): the page's own name as
 * the heading, and that the link already sent stays the same. */
function showEditIntro(editorRoot, lang, title) {
	const h1 = editorRoot.querySelector('[data-editor-h1]');
	h1.replaceChildren(title || t(lang, 'created.fallbackTitle'));
	const intro = h1.parentElement;
	intro.querySelector('.editor-intro__sub')?.remove();
	const sub = document.createElement('p');
	sub.className = 'editor-intro__sub';
	sub.textContent = t(lang, 'edit.sameLink');
	intro.appendChild(sub);
}

function renderEditError(container, lang, kind, { saved, onRemove }) {
	const wrap = document.createElement('div');
	wrap.className = 'edit-error';
	const h1 = document.createElement('h1');
	h1.className = 'viewer-title';
	const text = document.createElement('p');
	text.className = 'edit-error__text';
	const actions = document.createElement('div');
	actions.className = 'edit-error__actions';
	if (kind === 'network') {
		h1.textContent = t(lang, 'viewer.errorNetworkTitle');
		text.textContent = t(lang, 'viewer.errorNetworkBody');
		actions.appendChild(ui.button({ variant: 'secondary', text: t(lang, 'viewer.retry'), onClick: () => location.reload() }));
	} else {
		h1.textContent = t(lang, 'page.goneTitle');
		text.textContent = t(lang, 'page.goneText');
		if (saved) actions.appendChild(ui.button({ variant: 'secondary', text: t(lang, 'page.removeFromList'), onClick: onRemove }));
		actions.appendChild(ui.button({ variant: 'ghost', iconName: 'plus', text: t(lang, 'nav.newPage'), onClick: () => navigateHard('/') }));
	}
	wrap.append(h1, text, actions);
	container.replaceChildren(wrap);
	h1.tabIndex = -1;
	h1.focus();
}

function showOwnPageLink(viewerRoot, lang, own) {
	const heading = viewerRoot.querySelector('.viewer-heading');
	heading.querySelector('.viewer-own')?.remove();
	const p = document.createElement('p');
	p.className = 'viewer-own';
	// A button, not a link to the edit URL: a long-press "share" on an
	// <a> would hand out write access (critique F21).
	const link = document.createElement('button');
	link.type = 'button';
	link.className = 'ds-link-btn';
	link.textContent = t(lang, 'viewer.ownEdit');
	link.addEventListener('click', () => navigateHard(own.editLink));
	p.append(ui.icon('pencil', { size: 14, strokeWidth: 2.25 }), `${t(lang, 'viewer.ownPage')} `, link);
	heading.appendChild(p);
}
