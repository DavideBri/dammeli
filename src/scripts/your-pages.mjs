// "Your pages" (PLAN.md section 8): the pages this browser has created,
// on their own screen (data-screen="your-pages"), from the labelled
// "Your pages" button with its count in the top bar.
// A row opens that page's share view (page-view.mjs): sending it again
// or showing its QR is the common return task, editing is one labelled
// tap further (critique F5). Deleting lives there too, not in the row.

import { copyText } from '../lib/clipboard.mjs';
import * as api from '../lib/api.mjs';
import { createLocalPagesStore } from '../lib/local-pages.mjs';
import { t } from '../lib/i18n.mjs';
import { pushScreen, replaceScreen } from './screens.mjs';
import { methodLabel } from './viewer.mjs';
import { relativeSavedDate, openSavedPage } from './page-view.mjs';
import * as ui from './ui.mjs';

export { relativeSavedDate };

const KNOWN_TILE_TYPES = new Set(['satispay', 'revolut', 'paypal', 'iban']);

/** The name a row shows. Untitled pages keep one generic name; their
 * meta carries the time, which never shifts when another page goes
 * (critique F18), unlike the old "Untitled page 2". */
function rowName(page, lang) {
	return page.title || t(lang, 'myPages.untitledName');
}

/** When it was last changed. Pages sharing a name (or untitled) also
 * get the time, so two rows never read the same (critique F11). */
function rowWhen(page, lang, sameName) {
	if (typeof page.savedAt !== 'number') return null;
	const when = relativeSavedDate(page.savedAt, lang);
	if (!when) return null;
	if (page.title && !sameName) return t(lang, 'myPages.changedWhen', { when });
	const time = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' }).format(page.savedAt);
	return t(lang, 'myPages.changedAt', { when, time });
}

/* Which saved pages still exist, asked once per page per visit (critique
 * F5): a row for a deleted page said nothing until opened, and its copy
 * button handed out a dead link. Only the page id goes over the wire. */
const existence = new Map();
function checkExists(id) {
	if (!existence.has(id)) {
		existence.set(
			id,
			api.getPage(id).then(
				() => true,
				(error) => (error?.status === 404 ? false : null),
			),
		);
	}
	return existence.get(id);
}

/** Marks of the methods and when it was last saved (critique F31). */
function buildRowMeta(page, lang, sameName) {
	const methods = Array.isArray(page.methods) ? page.methods : [];
	const when = rowWhen(page, lang, sameName);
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

/**
 * One saved page. The row is a button, not a link to the edit URL: a
 * long-press "copy link" or "share" on an <a> handed out write access by
 * accident (critique F21).
 */
function renderRow(page, lang, onOpen, sameName, check) {
	const row = document.createElement('li');
	row.className = 'ds-page-row';
	let gone = false;

	const main = document.createElement('button');
	main.type = 'button';
	main.className = 'ds-page-row__main';
	const text = document.createElement('span');
	text.className = 'ds-page-row__text';
	const name = document.createElement('span');
	name.className = 'ds-page-row__name';
	name.textContent = rowName(page, lang);
	text.appendChild(name);
	const meta = buildRowMeta(page, lang, sameName);
	if (meta) text.appendChild(meta);
	const chevron = ui.icon('chevron-right', { size: 20, strokeWidth: 2.25 });
	chevron.classList.add('ds-page-row__chevron');
	main.append(text, chevron);
	main.addEventListener('click', () => onOpen(page));
	row.appendChild(main);

	// Quick copy of the share link, the most common return task, right on
	// the row; named after its page for screen readers (critique F23).
	const copyLabel = t(lang, 'myPages.copyLinkOf', { name: rowName(page, lang) });
	const copyBtn = document.createElement('button');
	copyBtn.type = 'button';
	copyBtn.className = 'ds-page-row__action';
	copyBtn.setAttribute('aria-label', copyLabel);
	copyBtn.title = copyLabel;
	copyBtn.appendChild(ui.icon('copy', { size: 18, strokeWidth: 2 }));
	let fallback = null;
	copyBtn.addEventListener('click', async () => {
		const link = page.readLink;
		// A dead link is never copied: the page view says what happened.
		if (!link || gone) return onOpen(page);
		const ok = await copyText(link);
		copyBtn.replaceChildren(ui.icon(ok ? 'check' : 'circle-alert', { size: 18, strokeWidth: 2 }));
		ui.announce(ok ? t(lang, 'created.linkCopied') : t(lang, 'myPages.copyManual'));
		setTimeout(() => copyBtn.replaceChildren(ui.icon('copy', { size: 18, strokeWidth: 2 })), 1500);
		// A failed copy shows the link itself, selectable (critique F16):
		// a bare alert icon with a tooltip said nothing on a phone.
		if (!ok && !fallback) {
			fallback = document.createElement('div');
			fallback.className = 'ds-page-row__fallback';
			const label = document.createElement('label');
			const input = document.createElement('input');
			input.readOnly = true;
			input.value = link;
			input.className = 'ds-page-row__fallback-input';
			label.append(t(lang, 'myPages.copyManual'), input);
			fallback.appendChild(label);
			row.appendChild(fallback);
			input.focus();
			input.select();
		}
	});
	row.appendChild(copyBtn);

	// Asked only while the list is on screen: loading the app must not
	// call the server about every saved page.
	if (check) checkExists(page.id).then((exists) => {
		if (exists !== false || !row.isConnected) return;
		gone = true;
		row.classList.add('ds-page-row--gone');
		const flag = document.createElement('span');
		flag.className = 'ds-page-row__gone';
		flag.textContent = t(lang, 'myPages.gone');
		text.appendChild(flag);
		const goneLabel = t(lang, 'myPages.openGoneOf', { name: rowName(page, lang) });
		copyBtn.setAttribute('aria-label', goneLabel);
		copyBtn.title = goneLabel;
		copyBtn.replaceChildren(ui.icon('circle-alert', { size: 18, strokeWidth: 2 }));
	});
	return row;
}

export function initYourPages(root, lang, { store = createLocalPagesStore(), onNew } = {}) {
	const list = root.querySelector('[data-your-pages-list]');
	const open = (page, opts = {}) => openSavedPage(lang, page, { store, onPages: () => showList(), ...opts });

	const newBtn = ui.iconButton({ iconName: 'plus', label: t(lang, 'nav.newPage'), onClick: onNew });
	const { header } = ui.topBar({
		title: t(lang, 'myPages.title'),
		titleTag: 'h1',
		onBack: () => history.back(),
		backLabel: t(lang, 'nav.back'),
		right: [newBtn],
	});
	root.querySelector('[data-topbar-your-pages]').replaceChildren(header);

	const noticeWrap = root.querySelector('[data-your-pages-notice]');

	function render() {
		const pages = store.recent();
		const check = !root.hidden;
		noticeWrap.replaceChildren(buildStorageNote(lang));
		// Empty, the list's own button is the one way to a new page: the
		// bar's + said the same thing twice (critique F15).
		newBtn.hidden = pages.length === 0;
		if (pages.length === 0) {
			// An <li>: the list is a <ul>, and a <div> straight inside one is
			// invalid markup that screen readers announce oddly.
			const empty = document.createElement('li');
			empty.className = 'ds-page-row-empty';
			const text = document.createElement('p');
			text.className = 'ds-page-row-empty__text';
			text.textContent = t(lang, 'myPages.emptyText');
			empty.append(text, ui.button({ variant: 'secondary', text: t(lang, 'myPages.emptyCta'), iconName: 'plus', onClick: onNew }));
			list.replaceChildren(empty);
			noticeWrap.hidden = true;
			return;
		}
		noticeWrap.hidden = false;
		const names = new Map();
		for (const page of pages) {
			const key = rowName(page, lang);
			names.set(key, (names.get(key) ?? 0) + 1);
		}
		list.replaceChildren(...pages.map((page) => renderRow(page, lang, open, names.get(rowName(page, lang)) > 1, check)));
	}

	function showList() {
		render();
		pushScreen('your-pages');
	}

	// Re-rendered whenever it comes back into view (Back from a page that
	// was just deleted, or a page saved meanwhile).
	document.addEventListener('dammeli:screen', (event) => {
		if (event.detail === 'your-pages') render();
	});

	// Another tab created or deleted a page: keep this list honest.
	window.addEventListener('storage', (event) => {
		if (event.key === 'dammeli:pages' && !root.hidden) render();
	});

	render();
	return {
		show: showList,
		open,
		count: () => store.list().length,
		// Redraws the list in place of an entry left by an earlier document.
		revive: () => {
			render();
			replaceScreen('your-pages');
			return true;
		},
	};
}

/**
 * One line, with the detail one tap away (critique F7/F22): the old
 * paragraph was 40 words of warning on every visit, below the list, and
 * said "this phone" when it is really this browser.
 */
function buildStorageNote(lang) {
	const details = document.createElement('details');
	details.className = 'your-pages-note';
	const summary = document.createElement('summary');
	summary.className = 'your-pages-note__summary';
	summary.append(ui.icon('info', { size: 16, strokeWidth: 2 }), `${t(lang, 'myPages.notice')} `);
	const more = document.createElement('span');
	more.className = 'your-pages-note__more';
	more.textContent = t(lang, 'myPages.noticeMore');
	summary.appendChild(more);
	const body = document.createElement('p');
	body.className = 'your-pages-note__body';
	body.textContent = t(lang, 'myPages.noticeDetail');
	details.append(summary, body);
	return details;
}
