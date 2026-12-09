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
import { t } from '../lib/i18n.mjs';
import { setBaseScreen, pushScreen, popScreen } from './screens.mjs';
import { renderPageScreen, goEdit } from './page-view.mjs';

/** Shown in the sticky bar right above the Create button (index.astro),
 * role="alert": never below the fold, always announced (critique F5). */
function showError(root, message, kind = 'request') {
	const el = root.querySelector('[data-create-error]');
	if (!el) return;
	el.textContent = message;
	el.dataset.kind = kind;
	el.hidden = false;
}

/** What a "Your pages" row shows besides the title (critique F31): the
 * method types (no values) and when it was last saved. Local only, like
 * the edit link itself. */
function pageListMeta(payload) {
	return { methods: (payload.methods ?? []).map((m) => m.type), savedAt: Date.now() };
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
	{ localPages = createLocalPagesStore(), existingPage = null, onPages, onCreated, onSaved, onLeave } = {},
) {
	const button = editorRoot.querySelector('[data-create]');
	if (!button) return;
	let idleLabel = existingPage ? t(lang, 'editor.saveButton') : t(lang, 'editor.createButton');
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

				// Built from the keys, never from location.href: after Back
				// the address bar can show another page's fragment while this
				// one is still on screen, and saving that would store the
				// wrong edit link for good.
				const editUrl = `${location.origin}/#${dammeli.encodeFragment('m', existingPage.master)}`;
				const readUrl = `${location.origin}/#${dammeli.encodeFragment('r', existingPage.readKey)}`;
				// Re-save in case this browser lost track of it (e.g. the edit
				// link was kept elsewhere and opened here): idempotent either way.
				const id = dammeli.toHex(existingPage.id);
				const kept = localPages.save({
					id,
					editLink: editUrl,
					readLink: readUrl,
					title: payload.title ?? '',
					...pageListMeta(payload),
				});
				onSaved?.();

				const createdRoot = document.querySelector('[data-screen="created"]');
				const savedRender = () => renderPageScreen(createdRoot, lang, {
					mode: 'saved',
					page: { id, title: payload.title ?? '', readUrl, editUrl, methods: payload.methods.map((m) => m.type) },
					payload,
					kept,
					store: localPages,
					onPages,
					// The editor underneath is this same page: Back to it.
					onEdit: () => popScreen(),
					// The arrow leaves edit mode, to where it was opened from.
					onLeave: () => onLeave?.(2),
				});
				savedRender();
				pushScreen('created', savedRender);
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

			const id = dammeli.toHex(page.id);
			const kept = localPages.save({
				id,
				editLink: editUrl,
				readLink: readUrl,
				title: payload.title ?? '',
				...pageListMeta(payload),
			});

			onCreated?.();
			const createdRoot = document.querySelector('[data-screen="created"]');
			const createdRender = () => renderPageScreen(createdRoot, lang, {
				mode: 'created',
				page: { id, title: payload.title ?? '', readUrl, editUrl, methods: payload.methods.map((m) => m.type) },
				payload,
				kept,
				store: localPages,
				onPages,
				// Its own edit link, in edit mode (PUT): going back to this
				// create-mode editor and pressing Create again made a second,
				// duplicate page (critique F3).
				onEdit: () => goEdit(id, editUrl, { mark: kept }),
			});
			// The Created screen replaces the editor as the place Back
			// returns to: the form below still holds the page just made.
			// Redrawn on the way back, since a saved page opened from the
			// list meanwhile draws into the same screen.
			createdRender();
			setBaseScreen('created', createdRender);
			button.disabled = false;
			editor.setDisabled(false);
			button.textContent = idleLabel;
		} catch (error) {
			// Deleted meanwhile (another tab or device): retrying a save can
			// never work. The typed changes are still here, so the next
			// press makes them a new page, with a new link (red team P2-6).
			if (existingPage && error?.status === 404) {
				const dammeli = await import(/* @vite-ignore */ '/crypto.js');
				localPages.remove(dammeli.toHex(existingPage.id));
				existingPage = null;
				idleLabel = t(lang, 'editor.createButton');
				showError(editorRoot, t(lang, 'edit.goneOnSave'));
				button.disabled = false;
				editor.setDisabled(false);
				button.textContent = idleLabel;
				return;
			}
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
