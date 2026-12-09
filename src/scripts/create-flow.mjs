// Wires the "Create"/"Save changes" button: builds the payload from the
// editor's current state, encrypts it, posts or updates it, and (for a
// new page) shows the "Created" screen. Network and DOM live here on
// purpose — crypto.js stays a pure library (constraint C2 forbids fetch/
// location there), and the actual encrypt/derive calls stay isolated
// behind a dynamic import so this file never needs its own copy of the
// crypto logic.

import { assemblePayload } from '../lib/payload.mjs';
import * as api from '../lib/api.mjs';
import { createLocalPagesStore } from '../lib/local-pages.mjs';
import { renderQrCode } from '../lib/qr.mjs';
import { t } from '../lib/i18n.mjs';
import { showScreen, navigateHard } from './screens.mjs';
import { renderViewerPage, showViewerState, methodLabel } from './viewer.mjs';
import * as ui from './ui.mjs';

function buildWhatsAppUrl(lang, link, title) {
	// The title says which dinner/trip this is about in the chat (F32).
	const text = title
		? t(lang, 'created.whatsappTextTitled', { title, link })
		: t(lang, 'created.whatsappText', { link });
	return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Shown in the sticky bar right above the Create button (index.astro),
 * role="alert": never below the fold, always announced (critique F5). */
function showError(root, message, kind = 'request') {
	const el = root.querySelector('[data-create-error]');
	if (!el) return;
	el.textContent = message;
	el.dataset.kind = kind;
	el.hidden = false;
}

const KNOWN_TILE_TYPES = new Set(['satispay', 'revolut', 'paypal', 'iban']);

/** What a "Your pages" row shows besides the title (critique F31): the
 * method types (no values) and when it was last saved. Local only, like
 * the edit link itself. */
function pageListMeta(payload) {
	return { methods: (payload.methods ?? []).map((m) => m.type), savedAt: Date.now() };
}

/**
 * What was just made, before it is sent (critique F20): the methods'
 * marks and names, and the start of the link. Only the first characters
 * of the fragment are shown, so the screen proves a link exists without
 * putting the whole key on display (screenshots, shoulder-surfing).
 */
function buildCreatedSummary(lang, payload, readUrl) {
	const wrap = document.createDocumentFragment();
	const methods = payload?.methods ?? [];

	const row = document.createElement('div');
	row.className = 'created-summary__methods';
	const marks = document.createElement('span');
	marks.className = 'created-summary__marks';
	for (const method of methods) {
		const known = KNOWN_TILE_TYPES.has(method.type);
		marks.appendChild(
			ui.methodTile({ type: known ? method.type : 'crypto', size: 32, letter: known ? null : method.type }),
		);
	}
	const names = document.createElement('span');
	names.className = 'created-summary__names';
	const list = methods.map((m) => methodLabel(m.type));
	names.textContent = new Intl.ListFormat(lang, { style: 'long', type: 'conjunction' }).format(list);
	row.append(marks, names);

	const link = document.createElement('p');
	link.className = 'created-summary__link';
	const url = new URL(readUrl);
	const fragment = url.hash.slice(1);
	link.textContent = `${url.host}/#${fragment.slice(0, 8)}…`;

	wrap.append(row, link);
	return wrap;
}

/**
 * "View public page" as an in-app preview instead of navigating to the
 * read link (critique F9): rendering the same viewer from the in-memory
 * payload keeps the "Created" screen, its QR and share buttons, one Back
 * away. A history entry with the same URL (no fragment change, so nothing
 * new ever reaches the address bar or the server, constraint C2) makes
 * the browser's own Back button close the preview too.
 */
let previewOpen = false;
let popstateBound = false;
function openPreview(lang, payload) {
	const viewerRoot = document.querySelector('[data-screen="viewer"]');
	const { header } = ui.topBar({
		title: t(lang, 'created.previewTitle'),
		onBack: () => history.back(),
		backLabel: t(lang, 'nav.back'),
	});
	viewerRoot.querySelector('[data-topbar-viewer]').replaceChildren(header);
	renderViewerPage(viewerRoot, payload, lang);
	showViewerState(viewerRoot, 'loaded');
	if (!popstateBound) {
		popstateBound = true;
		window.addEventListener('popstate', () => {
			if (!previewOpen) return;
			previewOpen = false;
			showScreen('created');
		});
	}
	previewOpen = true;
	history.pushState({ dammeliPreview: true }, '');
	showScreen('viewer');
}

/**
 * @param {{title: string, readUrl: string, editUrl: string}} page
 */
function renderCreatedScreen(createdRoot, lang, { title, readUrl, editUrl, payload, isEdit }, { onPages }) {
	// No title text — just the wordmark, like every other screen with
	// nothing of its own to say there (it only ever repeated "pronta"/
	// "ready" right above the badge that already says it). Two icons on
	// the right: back to "Your pages", or straight into editing this one.
	const pagesBtn = ui.iconButton({ iconName: 'bookmark', label: t(lang, 'nav.yourPages'), onClick: onPages });
	// A page just created is edited through its own edit link, in edit
	// mode (Save, PUT): going back to the create-mode editor and pressing
	// Create again made a second, duplicate page (critique F3). Already in
	// edit mode, the editor on screen is that page.
	const editBtn = ui.iconButton({
		iconName: 'pencil',
		label: t(lang, 'nav.edit'),
		onClick: () => (isEdit ? showScreen('editor') : navigateHard(editUrl)),
	});
	const { header } = ui.topBar({ right: [pagesBtn, editBtn] });
	createdRoot.querySelector('[data-topbar-created]').replaceChildren(header);

	createdRoot.querySelector('[data-created-badge]').replaceChildren((() => { const b = ui.badge(t(lang, 'created.badge'), { tone: 'ok' }); b.prepend(ui.icon('check', { size: 14, strokeWidth: 3 })); return b; })());
	createdRoot.querySelector('[data-created-title]').textContent = title || t(lang, 'created.fallbackTitle');
	createdRoot.querySelector('[data-created-summary]').replaceChildren(buildCreatedSummary(lang, payload, readUrl));
	// Stays hidden (see index.astro) — not shown to the visitor, just
	// readable by scripts/tests that need the actual URL.
	createdRoot.querySelector('[data-read-link]').textContent = readUrl;

	const copyLinkBtn = ui.copyFeedbackButton({
		variant: 'primary',
		size: 'lg',
		full: true,
		iconName: 'copy',
		text: t(lang, 'created.copyLink'),
		copiedText: t(lang, 'created.linkCopied'),
		failedText: t(lang, 'created.copyFailed'),
		getValue: () => readUrl,
	});
	createdRoot.querySelector('[data-copy-link-btn]').replaceChildren(copyLinkBtn);

	const whatsappBtn = ui.button({
		variant: 'secondary',
		size: 'lg',
		full: true,
		iconName: 'message-circle',
		text: t(lang, 'created.whatsapp'),
		onClick: () => window.open(buildWhatsAppUrl(lang, readUrl, title), '_blank', 'noopener,noreferrer'),
	});
	createdRoot.querySelector('[data-whatsapp-btn]').replaceChildren(whatsappBtn);

	createdRoot.querySelector('[data-qr]').replaceChildren(renderQrCode(readUrl));
	createdRoot.querySelector('[data-qr-hint]').replaceChildren(ui.microLabel(t(lang, 'created.qrHint')));

	// Same as data-read-link above: stays hidden, just readable by
	// scripts/tests — no button reads from the DOM here either, "Your
	// pages" (topbar bookmark) already keeps every edit link saved per
	// device, so there's nothing on this screen left to copy it for.
	createdRoot.querySelector('[data-edit-link]').textContent = editUrl;

	const viewPublicBtn = ui.button({
		variant: 'ghost',
		size: 'sm',
		iconName: 'eye',
		text: t(lang, 'created.viewPublic'),
		// In-app preview, see openPreview(). (Navigating to the read link
		// lost this screen: Back landed on a stale viewer.)
		onClick: () => openPreview(lang, payload),
	});
	createdRoot.querySelector('[data-view-public-btn]').replaceChildren(viewPublicBtn);

	// A second page (personal and work, two events) without hunting for
	// the "+" in Your pages (critique F21). A clean load: the editor on
	// this document still holds the page just made.
	const anotherBtn = ui.button({
		variant: 'ghost',
		size: 'sm',
		iconName: 'plus',
		text: t(lang, 'created.createAnother'),
		onClick: () => navigateHard('/'),
	});
	createdRoot.querySelector('[data-create-another-btn]').replaceChildren(anotherBtn);
}

/**
 * `existingPage` (from `dammeli.loadFromFragment` on a write fragment —
 * `{ master, readKey, writeToken, id }`, all raw bytes) switches this
 * into edit mode: PUT instead of POST, no new links generated (they're
 * unchanged) — but the "Created" screen (here doubling as a "Saved"
 * screen) is shown again regardless, since that's the only place the
 * read link is easy to re-share from.
 */
export function initCreateFlow(
	editorRoot,
	editor,
	lang,
	{ localPages = createLocalPagesStore(), existingPage = null, onPages, onCreated } = {},
) {
	const button = editorRoot.querySelector('[data-create]');
	if (!button) return;
	const idleLabel = existingPage ? t(lang, 'editor.saveButton') : t(lang, 'editor.createButton');
	button.textContent = idleLabel;

	button.addEventListener('click', async () => {
		const errorEl = editorRoot.querySelector('[data-create-error]');
		if (errorEl) errorEl.hidden = true;

		const payload = assemblePayload(editor.getCards(), { title: editor.getTitle() });
		// The button stays enabled with nothing filled in (critique F34): a
		// greyed-out button gave no reason; pressing it now says what's
		// missing and points at the methods.
		if (payload.methods.length === 0) {
			showError(editorRoot, t(lang, 'editor.needOneMethod'), 'empty');
			editorRoot.querySelector('.ds-method-grid__btn[data-method-id]')?.focus();
			return;
		}
		// An invalid IBAN blocks Create: the editor opens it with the error.
		if (!editor.checkBeforeSubmit()) return;

		button.disabled = true;
		editor.setDisabled(true);
		button.textContent = existingPage ? t(lang, 'editor.saving') : t(lang, 'editor.creating');

		try {
			// @vite-ignore: /crypto.js is a runtime URL to the unbundled file in
			// public/ (PLAN.md section 9), not a module Vite should resolve or
			// bundle at build time.
			const dammeli = await import(/* @vite-ignore */ '/crypto.js');
			const plaintext = new TextEncoder().encode(JSON.stringify(payload));

			if (existingPage) {
				const { nonce, ciphertext } = await dammeli.encrypt(existingPage.readKey, dammeli.pad(plaintext));
				await api.updatePage(dammeli.toHex(existingPage.id), {
					nonce: dammeli.toHex(nonce),
					ct: dammeli.toHex(ciphertext),
					wt: dammeli.toHex(existingPage.writeToken),
				});

				const editUrl = location.href;
				const readUrl = `${location.origin}/#${dammeli.encodeFragment('r', existingPage.readKey)}`;
				// Re-save in case this device's localStorage lost track of it
				// (e.g. the edit link was opened from a bookmark saved
				// elsewhere): idempotent either way.
				localPages.save({
					id: dammeli.toHex(existingPage.id),
					editLink: editUrl,
					readLink: readUrl,
					title: payload.title ?? '',
					...pageListMeta(payload),
				});

				const createdRoot = document.querySelector('[data-screen="created"]');
				renderCreatedScreen(createdRoot, lang, { title: payload.title ?? '', readUrl, editUrl, payload, isEdit: true }, { onPages });
				showScreen('created');
				button.disabled = false;
				editor.setDisabled(false);
				button.textContent = idleLabel;
				return;
			}

			const page = await dammeli.createPage();
			const { nonce, ciphertext } = await dammeli.encrypt(page.readKey, dammeli.pad(plaintext));
			const wth = await dammeli.deriveWriteTokenHash(page.writeToken);

			await api.createPage({
				id: dammeli.toHex(page.id),
				nonce: dammeli.toHex(nonce),
				ct: dammeli.toHex(ciphertext),
				wth: dammeli.toHex(wth),
			});

			const readUrl = `${location.origin}/${page.readFragment}`;
			const editUrl = `${location.origin}/${page.writeFragment}`;

			localPages.save({
				id: dammeli.toHex(page.id),
				editLink: editUrl,
				readLink: readUrl,
				title: payload.title ?? '',
				...pageListMeta(payload),
			});

			onCreated?.();
			const createdRoot = document.querySelector('[data-screen="created"]');
			renderCreatedScreen(createdRoot, lang, { title: payload.title ?? '', readUrl, editUrl, payload, isEdit: false }, { onPages });
			showScreen('created');
			button.disabled = false;
			editor.setDisabled(false);
			button.textContent = idleLabel;
		} catch (error) {
			// fetch() rejects with a TypeError when the network is gone;
			// say so, and that nothing typed was lost (it's all still in
			// the form, and in the draft).
			const offline = globalThis.navigator?.onLine === false || error instanceof TypeError;
			showError(
				editorRoot,
				offline
					? t(lang, 'editor.createErrorOffline')
					: existingPage
						? t(lang, 'editor.saveError')
						: t(lang, 'editor.createError'),
			);
			button.disabled = false;
			editor.setDisabled(false);
			button.textContent = idleLabel;
		}
	});
}
