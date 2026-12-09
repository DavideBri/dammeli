// One page's share view: the "Created" screen (index.astro,
// data-screen="created"), in three modes.
//   created: a page just made in this document ("Pronta").
//   saved:   an existing page just saved from its edit link.
//   manage:  a page opened from Your pages or the home strip. The
//            returning visitor mostly wants to send it again or show its
//            QR, not edit it (critique F5), so a row opens this, with
//            Edit one labelled tap away and the rarer actions (edit link,
//            delete) at the bottom.
// Everything it needs comes from the saved edit link, which carries the
// master key: no fragment is ever read from or written to the address
// bar here (constraint C2); only the page id goes over the wire.

import * as api from '../lib/api.mjs';
import { renderQrCode } from '../lib/qr.mjs';
import { t } from '../lib/i18n.mjs';
import { pushScreen, replaceScreen, popScreen, navigateHard, markCurrent } from './screens.mjs';
import { renderViewerPage, showViewerState, methodLabel, viewerErrorKind } from './viewer.mjs';
import * as ui from './ui.mjs';

/**
 * Everything derivable from a saved edit link: the decrypted-ready
 * `loaded` record, write-auth (to delete) and the read link (to share).
 * A write fragment carries the master, so this needs no network round
 * trip (PLAN.md section 3).
 */
export async function loadEditLink(editLink) {
	// @vite-ignore: see src/scripts/create-flow.mjs for why.
	const dammeli = await import(/* @vite-ignore */ '/crypto.js');
	const loaded = await dammeli.loadFromFragment(new URL(editLink).hash);
	if (loaded.type !== 'm') throw new Error('not an edit link');
	return {
		dammeli,
		loaded,
		idHex: dammeli.toHex(loaded.id),
		wtHex: dammeli.toHex(loaded.writeToken),
		readLink: `${location.origin}/#${dammeli.encodeFragment('r', loaded.readKey)}`,
	};
}

/** Fetches and decrypts the page a `loadFromFragment` result points to. */
export async function fetchPayload(dammeli, loaded) {
	const { nonce, ct } = await api.getPage(dammeli.toHex(loaded.id));
	const plaintext = dammeli.unpad(await dammeli.decrypt(loaded.readKey, dammeli.fromHex(nonce), dammeli.fromHex(ct)));
	return JSON.parse(new TextDecoder().decode(plaintext));
}

/** Deletes a page; one already gone counts as deleted (critique F11). */
export async function deleteSavedPage(editLink) {
	const { idHex, wtHex } = await loadEditLink(editLink);
	try {
		await api.deletePage(idHex, { wt: wtHex });
	} catch (error) {
		if (error?.status !== 404) throw error;
	}
}

function buildWhatsAppUrl(lang, link, title) {
	// The title says which dinner/trip this is about in the chat (F32).
	const text = title
		? t(lang, 'created.whatsappTextTitled', { title, link })
		: t(lang, 'created.whatsappText', { link });
	return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/**
 * The system share sheet where the browser has one (iOS, Android, macOS,
 * Windows, ChromeOS): the creator picks any app, not only WhatsApp. The
 * link goes as `url`, so each app lays it out its own way. Where there is
 * no share sheet (Firefox and Chrome on desktop Linux, some in-app
 * browsers), the WhatsApp button stays as before.
 */
function shareData(lang, link, title) {
	return {
		title: title || 'dammeli',
		text: title ? t(lang, 'created.shareTextTitled', { title }) : t(lang, 'created.shareText'),
		url: link,
	};
}

function canShare(data) {
	const nav = globalThis.navigator;
	if (typeof nav?.share !== 'function') return false;
	try {
		return typeof nav.canShare === 'function' ? nav.canShare(data) : true;
	} catch {
		return false;
	}
}

function shareButton(lang, page) {
	const data = shareData(lang, page.readUrl, page.title);
	const openWhatsApp = () => window.open(buildWhatsAppUrl(lang, page.readUrl, page.title), '_blank', 'noopener,noreferrer');
	if (!canShare(data)) {
		return ui.button({ variant: 'secondary', size: 'lg', full: true, iconName: 'message-circle', text: t(lang, 'created.whatsapp'), onClick: openWhatsApp });
	}
	return ui.button({
		variant: 'secondary',
		size: 'lg',
		full: true,
		iconName: 'share',
		text: t(lang, 'created.share'),
		onClick: async () => {
			try {
				await navigator.share(data);
			} catch (error) {
				// Closing the sheet is not a failure; anything else (a
				// WebView that refuses it) still gets the link out.
				if (error?.name !== 'AbortError') openWhatsApp();
			}
		},
	});
}

const KNOWN_TILE_TYPES = new Set(['satispay', 'revolut', 'paypal', 'iban']);

/**
 * What the page holds, before it is sent (critique F20): the methods'
 * marks and names, and the start of the link. Only the first characters
 * of the fragment are shown, so the screen proves a link exists without
 * putting the whole key on display (screenshots, shoulder-surfing).
 */
function buildSummary(lang, methodTypes, readUrl) {
	const wrap = document.createDocumentFragment();
	const row = document.createElement('div');
	row.className = 'created-summary__methods';
	const marks = document.createElement('span');
	marks.className = 'created-summary__marks';
	for (const type of methodTypes) {
		const known = KNOWN_TILE_TYPES.has(type);
		marks.appendChild(ui.methodTile({ type: known ? type : 'crypto', size: 32, letter: known ? null : type }));
	}
	const names = document.createElement('span');
	names.className = 'created-summary__names';
	names.textContent = new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(
		methodTypes.map(methodLabel),
	);
	row.append(marks, names);

	const link = document.createElement('p');
	link.className = 'created-summary__link';
	const url = new URL(readUrl);
	link.textContent = `${url.host}/#${url.hash.slice(1, 9)}…`;

	wrap.append(row, link);
	return wrap;
}

/**
 * "View public page" as an in-app preview instead of navigating to the
 * read link (critique F9): the same viewer, from the in-memory payload,
 * one Back away from this screen (its own history entry, see screens.mjs).
 */
function openPreview(lang, payload) {
	const viewerRoot = document.querySelector('[data-screen="viewer"]');
	const { header } = ui.topBar({
		title: t(lang, 'created.previewTitle'),
		onBack: () => popScreen(),
		backLabel: t(lang, 'nav.back'),
	});
	const render = () => {
		viewerRoot.querySelector('[data-topbar-viewer]').replaceChildren(header);
		renderViewerPage(viewerRoot, payload, lang);
		showViewerState(viewerRoot, 'loaded');
	};
	render();
	pushScreen('viewer', render);
}

/** The one Edit button, the same wherever a page can be edited (share
 * view, payer view of one's own page): pencil and word, quiet like "Le
 * tue pagine", never a lone glyph. */
export function editButton(lang, onClick) {
	const el = ui.button({ variant: 'ghost', size: 'sm', iconName: 'pencil', text: '', onClick });
	// The word in its own span: on the narrowest phones, next to "Fanne
	// una tua", only the pencil shows; the name stays for screen readers.
	const label = document.createElement('span');
	label.className = 'ds-top-bar__text-btn-label';
	label.textContent = t(lang, 'page.edit');
	el.appendChild(label);
	el.setAttribute('aria-label', t(lang, 'page.edit'));
	el.classList.add('ds-top-bar__text-btn');
	return el;
}

/** The labelled Your pages button with how many there are. */
export function pagesButton(lang, count, onClick) {
	const el = ui.button({ variant: 'ghost', size: 'sm', text: t(lang, 'nav.yourPages'), onClick });
	el.classList.add('ds-top-bar__text-btn');
	const n = document.createElement('span');
	n.className = 'ds-count';
	n.textContent = String(count);
	el.appendChild(n);
	return el;
}

/* Where edit mode returns to (critique F1/F2). Following an edit link
 * reloads the app, so this tab remembers, by page id only, that it came
 * from inside the app: edit mode's back arrow then steps Back to it. */
const RETURN_KEY = 'dammeli:returnTo';
const OPEN_KEY = 'dammeli:open';

function session() {
	try {
		return globalThis.sessionStorage ?? null;
	} catch {
		return null;
	}
}

/** Leaves for a page's edit link, so that Back comes back here. */
export function goEdit(pageId, editLink, { mark = true } = {}) {
	if (mark) markCurrent('created', pageId);
	session()?.setItem(RETURN_KEY, pageId);
	navigateHard(editLink);
}

/** Whether this edit session was opened from inside the app in this tab. */
export function cameFromApp(pageId) {
	return session()?.getItem(RETURN_KEY) === pageId && history.length > 1;
}

/** Asks the next home load to open this page's share view (an edit link
 * opened directly has nothing in the app to step Back to). */
export function openOnNextLoad(pageId) {
	session()?.setItem(OPEN_KEY, pageId);
}

/** The page id a home load should open, once. */
export function takeOpenOnLoad() {
	const s = session();
	const id = s?.getItem(OPEN_KEY) ?? null;
	s?.removeItem(OPEN_KEY);
	return id;
}

let confirmSeq = 0;
let renderSeq = 0;

/**
 * Delete with its question under the button (critique F40): the
 * browser's confirm() names the site, not the page, and looks like
 * phishing in some WebViews. Cancel takes focus first.
 */
function deleteControl(lang, page, { store, onDeleted }) {
	const wrap = document.createElement('div');
	wrap.className = 'page-delete';
	const trigger = ui.button({ variant: 'ghost', size: 'md', iconName: 'trash', text: t(lang, 'page.deletePage') });
	trigger.classList.add('page-delete__trigger');
	trigger.setAttribute('aria-expanded', 'false');
	wrap.appendChild(trigger);

	let box = null;
	function close() {
		box?.remove();
		box = null;
		trigger.setAttribute('aria-expanded', 'false');
		trigger.focus();
	}
	trigger.addEventListener('click', () => {
		if (box) return close();
		trigger.setAttribute('aria-expanded', 'true');
		box = document.createElement('div');
		box.className = 'page-confirm';
		box.setAttribute('role', 'group');
		const ask = document.createElement('p');
		ask.className = 'page-confirm__text';
		ask.id = `delete-ask-${++confirmSeq}`;
		ask.textContent = t(lang, 'myPages.deleteAsk');
		box.setAttribute('aria-labelledby', ask.id);
		const error = document.createElement('p');
		error.className = 'ds-field__error';
		error.setAttribute('role', 'alert');
		error.hidden = true;
		const buttons = document.createElement('div');
		buttons.className = 'page-confirm__actions';
		const cancel = ui.button({ text: t(lang, 'common.cancel'), variant: 'secondary', size: 'md', onClick: close });
		const confirm = ui.button({ text: t(lang, 'common.delete'), variant: 'danger', size: 'md' });
		confirm.addEventListener('click', async () => {
			confirm.disabled = true;
			cancel.disabled = true;
			error.hidden = true;
			try {
				await deleteSavedPage(page.editUrl);
				store.remove(page.id);
				ui.announce(t(lang, 'page.deleted'));
				onDeleted();
			} catch {
				confirm.disabled = false;
				cancel.disabled = false;
				error.textContent = t(lang, 'common.deleteError');
				error.hidden = false;
			}
		});
		box.addEventListener('keydown', (event) => {
			if (event.key === 'Escape') close();
		});
		buttons.append(cancel, confirm);
		box.append(ask, error, buttons);
		wrap.appendChild(box);
		cancel.focus();
	});
	return wrap;
}

/** Copy the edit link, said plainly what it grants (critique F9). */
function editLinkControl(lang, editUrl) {
	const wrap = document.createElement('div');
	wrap.className = 'page-editlink';
	wrap.appendChild(
		ui.copyFeedbackButton({
			variant: 'ghost',
			size: 'md',
			iconName: 'copy',
			text: t(lang, 'page.copyEditLink'),
			copiedText: t(lang, 'page.editLinkCopied'),
			failedText: t(lang, 'created.copyFailed'),
			getValue: () => editUrl,
		}),
	);
	const caution = document.createElement('p');
	caution.className = 'page-editlink__caution';
	caution.textContent = t(lang, 'page.editLinkCaution');
	wrap.appendChild(caution);
	return wrap;
}

/**
 * @param {Element} root the created screen
 * @param {string} lang
 * @param {object} opts
 * @param {'created'|'saved'|'manage'} opts.mode
 * @param {{id: string, title: string, readUrl: string, editUrl: string, methods: string[], savedAt?: number}} opts.page
 * @param {object} [opts.payload] known when just created or saved
 * @param {boolean} [opts.kept] whether this browser saved it to Your pages
 * @param {Function} [opts.onLeave] saved mode: leaves edit mode (back arrow)
 */
export function renderPageScreen(root, lang, { mode, page, payload = null, kept = true, store, onEdit, onPages, onDeleted, onLeave }) {
	const isManage = mode === 'manage';
	// Which page this root shows now: a late answer about another page
	// (a slow 404 after Back and a second tap) must not touch it.
	const token = `${page.id}:${++renderSeq}`;
	root.dataset.pageToken = token;
	const current = () => root.dataset.pageToken === token;
	const { header } = ui.topBar({
		onBack: isManage ? () => popScreen() : mode === 'saved' ? onLeave : undefined,
		backLabel: t(lang, 'nav.back'),
		wordmarkFallback: mode === 'created',
		right: [
			editButton(lang, () => {
				// Offline, following the edit link would land on the
				// browser's own error page with the app gone.
				if (globalThis.navigator?.onLine === false) {
					showInlineAlert(root, t(lang, 'viewer.errorNetworkBody'));
					return;
				}
				onEdit();
			}),
		],
	});
	root.querySelector('[data-topbar-created]').replaceChildren(header);

	const status = root.querySelector('[data-created-badge]');
	if (mode === 'manage') {
		const when = typeof page.savedAt === 'number' ? relativeSavedDate(page.savedAt, lang) : null;
		status.replaceChildren(when ? ui.microLabel(t(lang, 'page.savedWhen', { when })) : '');
	} else {
		const b = ui.badge(t(lang, mode === 'saved' ? 'page.savedBadge' : 'created.badge'), { tone: 'ok' });
		b.prepend(ui.icon('check', { size: 14, strokeWidth: 3 }));
		status.replaceChildren(b);
	}
	root.querySelector('[data-created-title]').textContent = page.title || t(lang, 'created.fallbackTitle');
	root.querySelector('[data-created-summary]').replaceChildren(buildSummary(lang, page.methods, page.readUrl));
	// Hidden: the full URLs, readable by scripts/tests only.
	root.querySelector('[data-read-link]').textContent = page.readUrl;
	root.querySelector('[data-edit-link]').textContent = page.editUrl;

	const live = root.querySelector('[data-page-live]');
	const gone = root.querySelector('[data-page-gone]');
	live.hidden = false;
	gone.hidden = true;
	gone.replaceChildren();
	root.querySelector('.created-intro .page-alert')?.remove();

	root.querySelector('[data-copy-link-btn]').replaceChildren(
		ui.copyFeedbackButton({
			variant: 'primary',
			size: 'lg',
			full: true,
			iconName: 'copy',
			text: t(lang, 'created.copyLink'),
			copiedText: t(lang, 'created.linkCopied'),
			failedText: t(lang, 'created.copyFailed'),
			getValue: () => page.readUrl,
		}),
	);
	root.querySelector('[data-whatsapp-btn]').replaceChildren(shareButton(lang, page));
	root.querySelector('[data-qr]').replaceChildren(renderQrCode(page.readUrl, { label: t(lang, 'qr.label') }));
	root.querySelector('[data-qr-hint]').replaceChildren(ui.microLabel(t(lang, 'created.qrHint')));

	// Where this page lives from now on (critique F4), said at the one
	// moment the creator is surely looking. If this browser could not
	// keep it, the edit link is the only way back to it (critique F8).
	const keptEl = root.querySelector('[data-page-kept]');
	keptEl.replaceChildren();
	// Not kept: the warning goes above "Copia link", before anything
	// that reads as "all done" (critique F18).
	root.querySelector('[data-page-warn]').replaceChildren();
	if (mode === 'created' && kept) {
		// Said once, when the page is made; a saved edit already lives
		// there (critique F14). The browser can still clear it: the
		// detail is one tap away, as in the list (critique F8).
		const p = document.createElement('p');
		p.className = 'page-kept__line';
		const link = document.createElement('button');
		link.type = 'button';
		link.className = 'ds-link-btn';
		link.textContent = t(lang, 'nav.yourPages');
		link.addEventListener('click', onPages);
		p.append(`${t(lang, 'page.keptHere')} `, link, '.');
		const details = document.createElement('details');
		details.className = 'page-kept__more';
		const summary = document.createElement('summary');
		summary.className = 'page-kept__summary your-pages-note__more';
		summary.textContent = t(lang, 'myPages.noticeMore');
		const body = document.createElement('p');
		body.className = 'page-kept__body';
		body.textContent = t(lang, 'myPages.noticeDetail');
		details.append(summary, body);
		const wrap = document.createElement('div');
		wrap.className = 'page-kept';
		wrap.append(p, details);
		keptEl.appendChild(wrap);
	} else if (!isManage && !kept) {
		root.querySelector('[data-page-warn]').append(
			ui.notice({ tone: 'keep', iconName: 'circle-alert', title: t(lang, 'page.notKeptTitle'), body: t(lang, 'page.notKept') }),
			editLinkControl(lang, page.editUrl),
		);
	}
	// A saved edit keeps the same link, already sent: the QR is the
	// rarest need here, so it steps aside (critique F14).
	root.querySelector('.created-qr-card').hidden = mode === 'saved';

	// Preview: the payload is in hand right after creating or saving; a
	// page opened from the list fetches it, which also tells whether it
	// still exists at all (critique F11).
	let payloadPromise = payload ? Promise.resolve(payload) : null;
	const viewPublicBtn = ui.button({
		variant: 'ghost',
		size: 'md',
		iconName: 'eye',
		text: t(lang, 'created.viewPublic'),
		onClick: async () => {
			const loaded = await payloadPromise?.catch(() => null);
			if (loaded) openPreview(lang, loaded);
			else ui.announce(t(lang, 'viewer.errorNetworkTitle'));
		},
	});
	root.querySelector('[data-view-public-btn]').replaceChildren(viewPublicBtn);
	root.querySelector('[data-create-another-btn]').replaceChildren(
		mode === 'created'
			? ui.button({ variant: 'ghost', size: 'md', iconName: 'plus', text: t(lang, 'created.createAnother'), onClick: () => navigateHard('/') })
			: '',
	);

	// The rare actions stay folded away: the edit link is powerful and
	// almost never needed, and delete is final.
	const manageEl = root.querySelector('[data-page-manage]');
	manageEl.replaceChildren();
	manageEl.open = false;
	manageEl.hidden = !isManage;
	if (isManage) {
		const summary = document.createElement('summary');
		summary.className = 'page-manage__summary';
		const chevron = ui.icon('chevron-down', { size: 16, strokeWidth: 2.25 });
		chevron.classList.add('page-manage__chevron');
		summary.append(t(lang, 'page.manageHeading'), chevron);
		const body = document.createElement('div');
		body.className = 'page-manage__body';
		body.append(editLinkControl(lang, page.editUrl), deleteControl(lang, page, { store, onDeleted }));
		manageEl.append(summary, body);

		payloadPromise = loadEditLink(page.editUrl).then(({ dammeli, loaded }) => fetchPayload(dammeli, loaded));
		payloadPromise.catch((error) => {
			if (!current() || viewerErrorKind(error) !== 'notFound') return;
			showGone(root, lang, page, { store, onDeleted });
		});
	}
}

/** A saved page that no longer exists: say so, offer to tidy the list. */
function showGone(root, lang, page, { store, onDeleted }) {
	const live = root.querySelector('[data-page-live]');
	const gone = root.querySelector('[data-page-gone]');
	live.hidden = true;
	const title = document.createElement('p');
	title.className = 'page-gone__title';
	title.textContent = t(lang, 'page.goneTitle');
	const text = document.createElement('p');
	text.className = 'page-gone__text';
	text.textContent = t(lang, 'page.goneTextList');
	const remove = ui.button({
		variant: 'secondary',
		size: 'md',
		text: t(lang, 'page.removeFromList'),
		onClick: () => {
			store.remove(page.id);
			ui.announce(t(lang, 'page.removed'));
			onDeleted();
		},
	});
	const note = ui.notice({ tone: 'keep', iconName: 'circle-alert', title: title.textContent, body: text.textContent });
	note.classList.add('ds-notice--stacked');
	gone.replaceChildren(note, remove);
	gone.hidden = false;
	// The link no longer leads anywhere: shown struck through, not as if
	// it could still be sent (critique F12).
	root.querySelector('.created-summary__link')?.classList.add('created-summary__link--dead');
	root.querySelector('[data-created-badge]').replaceChildren();
	// Nothing left to edit: Modifica would only reach the error page.
	root.querySelector('[data-topbar-created] .ds-top-bar__text-btn')?.remove();
	remove.focus();
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** "today", "yesterday", "3 days ago", then a plain date past a month. */
export function relativeSavedDate(savedAt, lang, now = Date.now()) {
	const startOf = (ts) => {
		const d = new Date(ts);
		d.setHours(0, 0, 0, 0);
		return d.getTime();
	};
	const days = Math.round((startOf(now) - startOf(savedAt)) / DAY_MS);
	if (days < 0) return null;
	if (days <= 30) return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(-days, 'day');
	return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(savedAt);
}

/** A short message under the page's title, read out at once. */
function showInlineAlert(root, message) {
	const intro = root.querySelector('.created-intro');
	intro.querySelector('.page-alert')?.remove();
	const p = document.createElement('p');
	p.className = 'ds-field__error page-alert';
	p.setAttribute('role', 'alert');
	p.textContent = message;
	intro.appendChild(p);
}

/**
 * Opens a saved page's share view on top of the current screen. Pages
 * saved before 0.7 have no stored share link: it is derived locally and
 * kept, so the payer view can recognise them too (critique F17).
 */
export async function openSavedPage(lang, saved, { store, onPages, replace = false }) {
	const root = document.querySelector('[data-screen="created"]');
	let readLink = saved.readLink;
	let broken = false;
	if (!readLink) {
		try {
			readLink = (await loadEditLink(saved.editLink)).readLink;
			store.save({ ...saved, readLink });
		} catch {
			// An edit link that does not decode: nothing to share. Never
			// hand out the bare homepage as if it were the page's link.
			readLink = `${location.origin}/`;
			broken = true;
		}
	}
	const page = {
		id: saved.id,
		title: saved.title ?? '',
		readUrl: readLink,
		editUrl: saved.editLink,
		methods: Array.isArray(saved.methods) ? saved.methods : [],
		savedAt: saved.savedAt,
	};
	const render = () => {
		// Deleted meanwhile (Forward after a delete, another tab): this
		// entry no longer has a page to show.
		if (!store.get(page.id)) return false;
		renderPageScreen(root, lang, {
			mode: 'manage',
			page,
			store,
			onPages,
			onEdit: () => goEdit(page.id, saved.editLink),
			onDeleted: () => popScreen(),
		});
		if (broken) showGone(root, lang, page, { store, onDeleted: () => popScreen() });
		return true;
	};
	if (!render()) return false;
	(replace ? replaceScreen : pushScreen)('created', render, page.id);
	return true;
}
