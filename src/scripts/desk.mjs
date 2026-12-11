// The editor on a wide screen (critique of 2026-12-11: the empty sides
// read as unfinished). Left: the three steps, for whoever lands here
// for the first time. Right: the page as the payer will see it, drawn
// by the payer page's own renderer from what is in the form right now.
// Only shown from 1100px up (CSS); on phones nothing changes.
//
// Nothing here is interactive: the preview is inert and hidden from
// assistive tech, since the same content is in the form itself.

import { t } from '../lib/i18n.mjs';
import { renderViewerPage } from './viewer.mjs';
import * as ui from './ui.mjs';

function buildSteps(lang) {
	const aside = document.createElement('aside');
	aside.className = 'desk-aside desk-aside--steps';
	aside.setAttribute('aria-label', t(lang, 'desk.stepsLabel'));
	const list = document.createElement('ol');
	list.className = 'desk-steps';
	for (const n of [1, 2, 3]) {
		const item = document.createElement('li');
		item.className = `desk-step desk-step--${n}`;
		const num = document.createElement('span');
		num.className = 'desk-step__num';
		num.setAttribute('aria-hidden', 'true');
		num.textContent = String(n);
		const text = document.createElement('span');
		text.className = 'desk-step__text';
		const title = document.createElement('span');
		title.className = 'desk-step__title';
		title.textContent = t(lang, `desk.step${n}`);
		const sub = document.createElement('span');
		sub.className = 'desk-step__sub';
		sub.textContent = t(lang, `desk.step${n}Sub`);
		text.append(title, sub);
		item.append(num, text);
		list.appendChild(item);
	}
	aside.appendChild(list);
	return aside;
}

function buildPhone(lang) {
	const aside = document.createElement('aside');
	aside.className = 'desk-aside desk-aside--preview';
	aside.setAttribute('aria-hidden', 'true');
	aside.inert = true;

	const label = document.createElement('p');
	label.className = 'desk-preview__label';
	label.textContent = t(lang, 'desk.previewLabel');

	const phone = document.createElement('div');
	phone.className = 'desk-phone';
	const screen = document.createElement('div');
	screen.className = 'desk-phone__screen';

	// The payer page's own structure (index.astro, data-screen="viewer"),
	// so renderViewerPage() and the viewer's CSS apply unchanged.
	const bar = document.createElement('div');
	bar.className = 'desk-phone__bar';
	bar.appendChild(ui.wordmark(17));
	const body = document.createElement('div');
	body.className = 'ds-body ds-body--lg-gap';
	const loaded = document.createElement('div');
	loaded.className = 'viewer-loaded';
	const heading = document.createElement('div');
	heading.className = 'viewer-heading';
	const h = document.createElement('p');
	h.className = 'viewer-title';
	h.dataset.pageTitle = '';
	const kicker = document.createElement('p');
	kicker.className = 'viewer-subtitle';
	kicker.dataset.pageKicker = '';
	heading.append(h, kicker);
	const methods = document.createElement('div');
	methods.className = 'viewer-methods';
	methods.dataset.methods = '';
	const footer = document.createElement('p');
	footer.className = 'viewer-footer';
	footer.dataset.viewerFooter = '';
	loaded.append(heading, methods, footer);
	body.appendChild(loaded);
	screen.append(bar, body);
	phone.appendChild(screen);
	aside.append(label, phone);
	return { aside, screen, methods };
}

/** The promise, bottom left: only what the product truly keeps. */
function buildClaim(lang) {
	const aside = document.createElement('aside');
	aside.className = 'desk-aside desk-aside--claim';
	const head = document.createElement('p');
	head.className = 'desk-claim__title';
	head.append(ui.icon('lock', { size: 16, strokeWidth: 2.25 }), t(lang, 'desk.claimTitle'));
	const text = document.createElement('p');
	text.className = 'desk-claim__text';
	text.textContent = t(lang, 'desk.claimText');
	const link = document.createElement('a');
	link.className = 'desk-claim__link';
	link.href = '/privacy';
	link.textContent = t(lang, 'desk.claimLink');
	aside.append(head, text, link);
	return aside;
}

/** Ghost rows where the methods will go: the shape of the page, no words. */
function ghostRows() {
	const wrap = document.createDocumentFragment();
	for (let i = 0; i < 3; i++) {
		const row = document.createElement('div');
		row.className = 'desk-ghost-row';
		wrap.appendChild(row);
	}
	return wrap;
}

/**
 * Adds the two sides to the editor screen. Returns `update(payload)`,
 * to call with the form's current payload (title and filled methods).
 */
export function initDesk(editorRoot, lang) {
	const steps = buildSteps(lang);
	const { aside, screen, methods } = buildPhone(lang);
	editorRoot.append(steps, buildClaim(lang), aside);

	return function update(payload) {
		const data = { title: payload?.title ?? '', methods: payload?.methods ?? [] };
		renderViewerPage(screen, data, lang);
		if (data.methods.length === 0) methods.replaceChildren(ghostRows());
		screen.classList.toggle('desk-phone__screen--overflow', screen.scrollHeight > screen.clientHeight + 1);
	};
}
