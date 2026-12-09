// "Your pages": the list of pages this device has created (PLAN.md
// section 8), as a bottom sheet over whichever screen is already showing
// (editor or "created") rather than a screen of its own — reachable from
// the editor's topbar and from the "Created" screen's topbar, dismissed
// without losing whatever was underneath. Never the immediately usable
// default, which stays the editor ("the home page is already the editor").

import { copyText } from '../lib/clipboard.mjs';
import { createLocalPagesStore } from '../lib/local-pages.mjs';
import * as api from '../lib/api.mjs';
import { t } from '../lib/i18n.mjs';
import { navigateHard } from './screens.mjs';
import { methodLabel } from './viewer.mjs';
import * as ui from './ui.mjs';

/**
 * Everything derivable from a saved edit link: write-auth (to delete)
 * and the read link (to share). A write fragment carries the master, so
 * this needs no network round trip — see PLAN.md section 3.
 */
async function loadEditLink(editLink) {
	// @vite-ignore: see src/scripts/create-flow.mjs for why.
	const dammeli = await import(/* @vite-ignore */ '/crypto.js');
	const loaded = await dammeli.loadFromFragment(new URL(editLink).hash);
	if (loaded.type !== 'm') {
		throw new Error('not an edit link');
	}
	return {
		idHex: dammeli.toHex(loaded.id),
		wtHex: dammeli.toHex(loaded.writeToken),
		readLink: `${location.origin}/#${dammeli.encodeFragment('r', loaded.readKey)}`,
	};
}

let confirmSeq = 0;

const KNOWN_TILE_TYPES = new Set(['satispay', 'revolut', 'paypal', 'iban']);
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

/**
 * Tells rows apart when titles are alike or missing (critique F31): the
 * methods' marks and when the page was last saved. Pages saved before
 * this existed have neither and keep the title alone.
 */
function buildRowMeta(page, lang) {
	const methods = Array.isArray(page.methods) ? page.methods : [];
	const when = typeof page.savedAt === 'number' ? relativeSavedDate(page.savedAt, lang) : null;
	if (methods.length === 0 && !when) return null;
	const meta = document.createElement('span');
	meta.className = 'ds-page-row__meta';
	if (methods.length) {
		const marks = document.createElement('span');
		marks.className = 'ds-page-row__marks';
		for (const type of methods) {
			const known = KNOWN_TILE_TYPES.has(type);
			marks.appendChild(ui.methodTile({ type: known ? type : 'crypto', size: 20, letter: known ? null : type }));
		}
		meta.appendChild(marks);
		const names = document.createElement('span');
		names.className = 'ds-sr-only';
		names.textContent = methods.map(methodLabel).join(', ');
		meta.appendChild(names);
	}
	if (when) {
		const date = document.createElement('span');
		date.className = 'ds-page-row__date';
		date.textContent = when;
		meta.appendChild(date);
	}
	return meta;
}

function renderRow(page, lang, fallbackName, onDeleted) {
	const row = document.createElement('li');
	row.className = 'ds-page-row';

	const main = document.createElement('a');
	main.className = 'ds-page-row__main';
	main.href = page.editLink;
	main.addEventListener('click', (event) => {
		// A plain click on this same-path-different-hash link would never
		// reload (see navigateHard's doc comment) and boot() would never
		// re-run. Modified clicks (ctrl/cmd/middle/shift) are left alone so
		// "open in a new tab" still works — a genuinely new tab always does
		// a real load, no matter the hash.
		if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
		event.preventDefault();
		navigateHard(page.editLink);
	});
	const name = document.createElement('span');
	name.className = 'ds-page-row__name';
	name.textContent = page.title || fallbackName;
	main.appendChild(name);
	const meta = buildRowMeta(page, lang);
	if (meta) main.appendChild(meta);
	row.appendChild(main);

	// The share (read) link, not the edit link this row navigates to on
	// click — that's the one the copy button hands out. Pages saved before
	// 0.7 didn't store it, so it's derived lazily for those. Nothing in the
	// row displays it anymore, only the copy button needs the resolved value.
	const readLinkPromise = page.readLink
		? Promise.resolve(page.readLink)
		: loadEditLink(page.editLink)
				.then(({ readLink }) => readLink)
				.catch(() => null);

	const actions = document.createElement('div');
	actions.className = 'ds-page-row__actions';

	const copyBtn = document.createElement('button');
	copyBtn.type = 'button';
	copyBtn.className = 'ds-page-row__action';
	copyBtn.setAttribute('aria-label', t(lang, 'created.copyLink'));
	copyBtn.title = t(lang, 'created.copyLink');
	copyBtn.appendChild(ui.icon('copy', { size: 18, strokeWidth: 2 }));
	copyBtn.addEventListener('click', async (event) => {
		event.preventDefault();
		const link = (await readLinkPromise) ?? page.editLink;
		const ok = await copyText(link);
		copyBtn.replaceChildren(ui.icon(ok ? 'check' : 'circle-alert', { size: 18, strokeWidth: 2 }));
		copyBtn.title = ok ? t(lang, 'created.linkCopied') : t(lang, 'created.copyFailed');
		ui.announce(copyBtn.title);
		setTimeout(() => {
			copyBtn.replaceChildren(ui.icon('copy', { size: 18, strokeWidth: 2 }));
			copyBtn.title = t(lang, 'created.copyLink');
		}, ok ? 1500 : 3000);
	});
	actions.appendChild(copyBtn);

	const deleteBtn = document.createElement('button');
	deleteBtn.type = 'button';
	deleteBtn.className = 'ds-page-row__action';
	deleteBtn.setAttribute('aria-label', t(lang, 'common.delete'));
	deleteBtn.title = t(lang, 'common.delete');
	deleteBtn.appendChild(ui.icon('trash', { size: 18, strokeWidth: 2 }));
	// Confirmation inside the row instead of the browser's confirm() and
	// alert() (critique F40): those name the site, not the page, block the
	// tab and look like phishing in some WebViews. The question, the error
	// and both answers live under the row they are about.
	let confirmBox = null;
	function closeConfirm({ focusTrash = true } = {}) {
		confirmBox?.remove();
		confirmBox = null;
		row.classList.remove('is-confirming');
		deleteBtn.setAttribute('aria-expanded', 'false');
		if (focusTrash) deleteBtn.focus();
	}
	function openConfirm() {
		if (confirmBox) return;
		row.classList.add('is-confirming');
		deleteBtn.setAttribute('aria-expanded', 'true');
		confirmBox = document.createElement('div');
		confirmBox.className = 'ds-page-row__confirm';
		confirmBox.setAttribute('role', 'group');
		const ask = document.createElement('p');
		ask.className = 'ds-page-row__confirm-text';
		ask.id = `delete-ask-${++confirmSeq}`;
		ask.textContent = t(lang, 'myPages.deleteAsk');
		confirmBox.setAttribute('aria-labelledby', ask.id);
		const error = document.createElement('p');
		error.className = 'ds-field__error';
		error.setAttribute('role', 'alert');
		error.hidden = true;
		const buttons = document.createElement('div');
		buttons.className = 'ds-page-row__confirm-actions';
		const cancel = ui.button({ text: t(lang, 'common.cancel'), variant: 'ghost', size: 'sm', onClick: () => closeConfirm() });
		const confirmDelete = ui.button({ text: t(lang, 'common.delete'), variant: 'danger', size: 'sm' });
		confirmDelete.addEventListener('click', async () => {
			confirmDelete.disabled = true;
			cancel.disabled = true;
			error.hidden = true;
			try {
				const { idHex, wtHex } = await loadEditLink(page.editLink);
				await api.deletePage(idHex, { wt: wtHex });
				onDeleted(page.id);
			} catch {
				confirmDelete.disabled = false;
				cancel.disabled = false;
				error.textContent = t(lang, 'common.deleteError');
				error.hidden = false;
			}
		});
		confirmBox.addEventListener('keydown', (event) => {
			if (event.key !== 'Escape') return;
			// Closes the question only, not the sheet around it.
			event.stopPropagation();
			closeConfirm();
		});
		buttons.append(cancel, confirmDelete);
		confirmBox.append(ask, error, buttons);
		row.appendChild(confirmBox);
		// Cancel first: the safe answer is the one under the thumb/Enter.
		cancel.focus();
	}
	deleteBtn.setAttribute('aria-expanded', 'false');
	deleteBtn.addEventListener('click', (event) => {
		event.preventDefault();
		if (confirmBox) closeConfirm();
		else openConfirm();
	});
	actions.appendChild(deleteBtn);

	row.appendChild(actions);
	return row;
}

/**
 * @param {HTMLElement} sheet the `.ds-sheet` element itself
 * @param {HTMLElement} backdrop its `.ds-sheet-backdrop` sibling
 */
export function initYourPages(sheet, backdrop, lang, { store = createLocalPagesStore(), onNew } = {}) {
	const list = sheet.querySelector('[data-your-pages-list]');

	// A modal sheet for keyboards and screen readers too: the screens
	// under it are inert while it's open, focus moves to its title, and
	// goes back to whatever opened it on close.
	sheet.setAttribute('role', 'dialog');
	sheet.setAttribute('aria-modal', 'true');
	let returnFocus = null;
	const screens = () => document.querySelectorAll('[data-screen]');

	function close() {
		if (sheet.hidden) return;
		sheet.classList.remove('ds-sheet--open');
		backdrop.classList.remove('ds-sheet-backdrop--open');
		document.body.classList.remove('ds-body-locked');
		for (const el of screens()) el.inert = false;
		const hide = () => {
			sheet.hidden = true;
			backdrop.hidden = true;
		};
		// With reduced motion there is no transition, so no transitionend:
		// hide right away instead of leaving an invisible sheet in place.
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) hide();
		else sheet.addEventListener('transitionend', hide, { once: true });
		returnFocus?.focus?.();
		returnFocus = null;
	}

	function open() {
		returnFocus = document.activeElement;
		sheet.hidden = false;
		backdrop.hidden = false;
		for (const el of screens()) el.inert = true;
		// Forces the browser to register the pre-transition (slid-down) state
		// before the next line flips the class, otherwise both changes land
		// in the same frame and the slide-up never plays.
		void sheet.offsetHeight;
		sheet.classList.add('ds-sheet--open');
		backdrop.classList.add('ds-sheet-backdrop--open');
		document.body.classList.add('ds-body-locked');
		const title = sheet.querySelector('.ds-top-bar__title-text');
		if (title) {
			title.tabIndex = -1;
			title.focus({ preventScroll: true });
		}
	}

	document.addEventListener('keydown', (event) => {
		if (event.key === 'Escape' && !sheet.hidden) close();
	});
	backdrop.addEventListener('click', close);

	const handleNew = () => {
		close();
		onNew();
	};

	const { header } = ui.topBar({
		title: t(lang, 'myPages.title'),
		// h2: the sheet sits over a screen that already has its h1.
		titleTag: 'h2',
		onBack: close,
		backLabel: t(lang, 'nav.back'),
		right: [ui.iconButton({ iconName: 'plus', label: t(lang, 'nav.newPage'), onClick: handleNew })],
	});
	sheet.querySelector('[data-topbar-your-pages]').replaceChildren(header);
	const titleEl = header.querySelector('.ds-top-bar__title-text');
	if (titleEl) {
		titleEl.id = 'your-pages-title';
		sheet.setAttribute('aria-labelledby', titleEl.id);
	}
	sheet.querySelector('[data-your-pages-notice]').replaceChildren(
		ui.notice({ iconName: 'info', body: t(lang, 'myPages.notice') }),
	);

	function render() {
		const pages = store.list();
		if (pages.length === 0) {
			// An <li>: the list is a <ul>, and a <div> straight inside one is
			// invalid markup that screen readers announce oddly.
			const empty = document.createElement('li');
			empty.className = 'ds-page-row-empty';
			const iconWrap = document.createElement('span');
			iconWrap.className = 'ds-page-row-empty__icon';
			iconWrap.appendChild(ui.icon('layers', { size: 28 }));
			empty.appendChild(iconWrap);
			const text = document.createElement('p');
			text.className = 'ds-page-row-empty__text';
			text.textContent = t(lang, 'myPages.emptyText');
			empty.appendChild(text);
			empty.appendChild(ui.button({ variant: 'secondary', text: t(lang, 'myPages.emptyCta'), onClick: handleNew }));
			list.replaceChildren();
			list.appendChild(empty);
			return;
		}
		// Untitled pages share one generic name, numbered from the second one
		// on — the first stays plain, since "Untitled page 1" reads odd when
		// there's nothing yet to distinguish it from.
		let untitledCount = 0;
		list.replaceChildren(
			...pages.map((page) => {
				let fallbackName = null;
				if (!page.title) {
					untitledCount += 1;
					const base = t(lang, 'myPages.untitledName');
					fallbackName = untitledCount === 1 ? base : `${base} ${untitledCount}`;
				}
				return renderRow(page, lang, fallbackName, (id) => {
					store.remove(id);
					render();
				});
			}),
		);
	}

	render();
	return { showAndRefresh: () => { render(); open(); } };
}
