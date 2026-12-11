// Renders a decrypted payload for the public read-only page. Pure
// DOM-building here, no fetch/decrypt: src/scripts/app.mjs does that and
// hands this file the already-decrypted methods array.

import { t } from '../lib/i18n.mjs';
import { isContactBased, APP_SCHEMES, isIOS } from '../lib/contact-methods.mjs';
import { buildVCard, vcardFilename } from '../lib/vcard.mjs';
import { copyText } from '../lib/clipboard.mjs';
import * as ui from './ui.mjs';
import { customTintIndex } from '../vendor/marks.mjs';

const KNOWN_TYPES = new Set(['satispay', 'revolut', 'paypal', 'iban']);

const METHOD_LABELS = {
	satispay: 'Satispay',
	revolut: 'Revolut',
	paypal: 'PayPal',
	iban: 'IBAN',
	bitcoin: 'Bitcoin',
};

export function methodLabel(type) {
	return METHOD_LABELS[type] ?? type;
}

/**
 * Only for methods whose link format is solid enough to trust blindly on
 * a payment page — same honesty bar as the editor's instructions: a wrong
 * link here is worse than no link at all.
 *
 * Satispay is deliberately still left out: unlike revolut.me (Revolut's
 * own public profile-link feature) or paypal.me, there's no verified,
 * documented consumer-to-consumer deep link that opens the app straight
 * to paying a given phone number — it (and any future method like it)
 * gets its own dedicated row instead, see buildContactRow() below.
 */
export function buildDirectLink(method) {
	if (method.type === 'paypal') return `https://paypal.me/${encodeURIComponent(method.value)}`;
	if (method.type === 'revolut') return `https://revolut.me/${encodeURIComponent(method.value.replace(/^@/, ''))}`;
	if (method.type?.toLowerCase() === 'bitcoin') return `bitcoin:${method.value}`;
	return null;
}

/**
 * Moves the `preferred` entry (if any) to the front, keeping everyone
 * else in their saved order — the "shown first" promise the editor's
 * preferred toggle makes only means something if the viewer honors it
 * regardless of where the entry actually sits in the payload array.
 */
function orderWithPreferredFirst(methods) {
	const index = methods.findIndex((m) => m.preferred);
	if (index <= 0) return methods;
	const copy = methods.slice();
	const [preferred] = copy.splice(index, 1);
	copy.unshift(preferred);
	return copy;
}

function preferredBadge(lang) {
	const badge = ui.badge(t(lang, 'viewer.preferredBadge'), { tone: 'preferred' });
	badge.prepend(ui.icon('star', { size: 13, strokeWidth: 2.4 }));
	return badge;
}

/** The tint class a method's card or row takes (same tints as its tile). */
function tintClass(type) {
	if (KNOWN_TYPES.has(type)) return `ds-tint--${type}`;
	// A custom entry's type field doubles as its name (PLAN.md section 5)
	// — hash it the same way ui.methodTile does, so a card's tint always
	// matches its own tile's.
	const name = type?.trim();
	return name ? `ds-tint--custom-${customTintIndex(name)}` : 'ds-tint--crypto';
}

/**
 * A payer card that isn't one single tap target (IBAN, contact-based,
 * a crypto address, an information-only entry): a head in the method's
 * tint with its tile, name and "Preferito", then a body.
 */
function staticCard(method, label, lang) {
	const isKnown = KNOWN_TYPES.has(method.type);
	const card = document.createElement('div');
	card.className = `ds-card ds-card--default ds-detail-card ${tintClass(method.type)}`;
	card.appendChild(
		detailCardHeader(isKnown ? method.type : 'crypto', label, method.preferred, lang, isKnown ? null : method.type),
	);
	return card;
}

/**
 * A free-form "other methods" entry whose value reads as a sentence, not
 * an identifier ("Contanti alla prossima cena"): spaces and no digits.
 * Handles, addresses, phone numbers and IBANs all have either no spaces
 * or some digits. A "Copy" action on a sentence promises something to
 * paste that isn't there, so these rows are information only.
 */
export function isInfoOnly(method) {
	if (KNOWN_TYPES.has(method.type)) return false;
	const value = method.value ?? '';
	return /\s/.test(value.trim()) && !/\d/.test(value);
}

/**
 * When copying fails even with the legacy fallback (clipboard.mjs), show
 * the value right under what was tapped, as plain selectable text, and
 * pre-select it: the payer can still copy it by hand. Announced via
 * role="status". One per anchor, replaced on retry.
 */
function showCopyFallback(anchor, value, lang) {
	const next = anchor.nextElementSibling;
	if (next?.classList.contains('ds-copy-fallback')) next.remove();
	const box = document.createElement('div');
	box.className = 'ds-copy-fallback';
	box.setAttribute('role', 'status');
	const msg = document.createElement('span');
	msg.className = 'ds-copy-fallback__msg';
	msg.textContent = t(lang, 'copy.failed');
	const valueEl = document.createElement('span');
	valueEl.className = 'ds-copy-fallback__value';
	valueEl.textContent = value;
	box.append(msg, valueEl);
	anchor.after(box);
	window.getSelection()?.selectAllChildren(valueEl);
}

/** Copies `value`; on failure falls back to selectable text under `anchor`. */
async function copyOrFallback(value, anchor, lang) {
	const ok = await copyText(value);
	const next = anchor.nextElementSibling;
	if (ok) {
		if (next?.classList.contains('ds-copy-fallback')) next.remove();
	} else {
		showCopyFallback(anchor, value, lang);
	}
	return ok;
}

/** The "Apri ↗" / "Copia ⧉" indicator every one-tap row carries. */
function actionIndicator(text, iconName, tag = 'span') {
	const el = document.createElement(tag);
	el.className = 'ds-pay-btn__action';
	if (tag === 'button') el.type = 'button';
	const label = document.createElement('span');
	label.textContent = text;
	el.append(label, ui.icon(iconName, { size: 15, strokeWidth: 2.5 }));
	return { el, label };
}

/** Briefly swaps an indicator to "Copiato!" with a check, then back. */
function flashCopied(indicator, lang, restoreText, restoreIcon) {
	ui.announce(t(lang, 'common.copied'));
	indicator.label.textContent = t(lang, 'common.copied');
	indicator.el.lastElementChild.replaceWith(ui.icon('check', { size: 15, strokeWidth: 2.5 }));
	setTimeout(() => {
		indicator.label.textContent = restoreText;
		indicator.el.lastElementChild.replaceWith(ui.icon(restoreIcon, { size: 15, strokeWidth: 2.5 }));
	}, 1500);
}

function methodInfo(label, note, preferred, lang) {
	const info = document.createElement('span');
	info.className = 'ds-pay-btn__info';
	const labelRow = document.createElement('span');
	labelRow.className = 'ds-pay-btn__label-row';
	const labelSpan = document.createElement('span');
	labelSpan.className = 'ds-pay-btn__label';
	labelSpan.textContent = label;
	labelRow.appendChild(labelSpan);
	if (preferred) labelRow.appendChild(preferredBadge(lang));
	const noteSpan = document.createElement('span');
	noteSpan.className = 'ds-pay-btn__note';
	noteSpan.textContent = note;
	info.append(labelRow, noteSpan);
	return info;
}

function methodTileFor(method) {
	const isKnown = KNOWN_TYPES.has(method.type);
	return ui.methodTile({
		type: isKnown ? method.type : 'crypto',
		size: 48,
		letter: isKnown ? null : method.type,
		preferred: !!method.preferred,
	});
}

/**
 * Every non-IBAN, non-contact method. Three shapes:
 * - a trusted pay link (PayPal, Revolut): the whole row is one button, "Apri ↗";
 * - a bitcoin address: two actions, "Copia" (works everywhere) and "Apri ↗"
 *   (bitcoin: URI, only useful with a wallet app installed);
 * - any other free-form entry: the whole row copies, "Copia ⧉", unless its
 *   value is a sentence (isInfoOnly), then it's a plain, selectable row.
 * Copy uses the copy icon, open the outbound arrow: the arrow promises
 * leaving the page, which copying doesn't do.
 */
function renderMethodCard(method, lang) {
	const isKnown = KNOWN_TYPES.has(method.type);
	// A custom "other methods" entry has no fixed label of its own — the
	// label the creator typed for it (method.type, see PLAN.md section 5)
	// *is* its title here, same as its tile shows that label's initial
	// instead of a drawn mark. A known method shows its own optional
	// `label` once set — only present at all once there's more than one of
	// that type (editor.mjs), to tell them apart.
	const label = isKnown ? method.label?.trim() || t(lang, `methods.${method.type}.label`) : method.type;
	// Revolut shows tags as "@name" everywhere in its own app; the payload
	// stores the bare handle (PLAN.md section 5), so the "@" is display-only.
	const note = method.type === 'revolut' ? `@${method.value.replace(/^@/, '')}` : method.value;
	const directLink = buildDirectLink(method);
	const isCrypto = method.type?.toLowerCase() === 'bitcoin';

	if (isCrypto || isInfoOnly(method)) {
		const row = staticCard(method, label, lang);
		const body = document.createElement('div');
		body.className = 'ds-detail-card__body';
		const noteEl = document.createElement('p');
		noteEl.className = `ds-detail-card__note${isCrypto ? ' ds-detail-card__note--value' : ''}`;
		noteEl.textContent = note;
		body.appendChild(noteEl);
		row.appendChild(body);
		if (isCrypto) {
			const actions = document.createElement('div');
			actions.className = 'ds-detail-card__actions';
			const copyLabel = t(lang, 'common.copy');
			const copyBtn = ui.button({ variant: 'secondary', size: 'sm', iconName: 'copy', text: copyLabel });
			copyBtn.addEventListener('click', async () => {
				if (!(await copyOrFallback(method.value, row, lang))) return;
				ui.announce(t(lang, 'common.copied'));
				copyBtn.replaceChildren(ui.icon('check', { size: 16 }), document.createTextNode(t(lang, 'common.copied')));
				setTimeout(() => {
					copyBtn.replaceChildren(ui.icon('copy', { size: 16 }), document.createTextNode(copyLabel));
				}, 1500);
			});
			const open = ui.button({ variant: 'secondary', size: 'sm', iconName: 'arrow-up-right', text: t(lang, 'common.open') });
			open.addEventListener('click', () => {
				window.location.href = directLink;
			});
			actions.append(copyBtn, open);
			body.appendChild(actions);
		}
		return row;
	}

	const actionText = directLink ? t(lang, 'common.open') : t(lang, 'common.copy');
	const actionIcon = directLink ? 'arrow-up-right' : 'copy';

	const btn = document.createElement('button');
	btn.type = 'button';
	btn.className = `ds-pay-btn ${tintClass(method.type)}`;
	btn.append(methodTileFor(method), methodInfo(label, note, method.preferred, lang));
	const indicator = actionIndicator(actionText, actionIcon);
	btn.appendChild(indicator.el);

	btn.addEventListener('click', async () => {
		if (directLink) {
			window.open(directLink, '_blank', 'noopener,noreferrer');
			return;
		}
		if (await copyOrFallback(method.value, btn, lang)) flashCopied(indicator, lang, actionText, actionIcon);
	});

	return btn;
}

function copyIconButton(value, label, getAnchor, lang) {
	const btn = document.createElement('button');
	btn.type = 'button';
	btn.className = 'ds-icon-btn ds-icon-btn--outline';
	btn.setAttribute('aria-label', label);
	btn.title = label;
	btn.appendChild(ui.icon('copy', { size: 18, strokeWidth: 2 }));
	btn.addEventListener('click', async () => {
		if (!(await copyOrFallback(value, getAnchor(), lang))) return;
		ui.announce(t(lang, 'common.copied'));
		btn.replaceChildren(ui.icon('check', { size: 18, strokeWidth: 2 }));
		setTimeout(() => {
			btn.replaceChildren(ui.icon('copy', { size: 18, strokeWidth: 2 }));
		}, 1500);
	});
	return btn;
}

/**
 * IBAN in groups of 4 ("IT60 X054 2811 …"), the way banks print it: a
 * payer who has to read it out or retype it can keep their place. Display
 * only — the copy button still copies the bare, space-free value.
 */
export function groupIban(value) {
	return value.replace(/\s+/g, '').replace(/(.{4})(?=.)/g, '$1 ');
}

function detailFieldRow(label, value, { mono = false, display = value, copyLabel, lang }) {
	const row = document.createElement('div');
	row.className = 'ds-detail-card__row';

	const field = document.createElement('div');
	field.className = 'ds-detail-card__field';
	if (label) field.appendChild(ui.microLabel(label));
	const valueSpan = document.createElement('span');
	valueSpan.className = mono ? 'ds-detail-card__value ds-detail-card__value--mono' : 'ds-detail-card__value';
	valueSpan.textContent = display;
	field.appendChild(valueSpan);
	row.appendChild(field);

	row.appendChild(copyIconButton(value, copyLabel, () => row, lang));
	return row;
}

function detailCardHeader(type, label, preferred, lang, letter = null) {
	const header = document.createElement('div');
	header.className = 'ds-detail-card__header';
	header.appendChild(ui.methodTile({ type, size: 48, letter }));
	const title = document.createElement('span');
	title.className = 'ds-pay-btn__label';
	title.textContent = label;
	header.appendChild(title);
	if (preferred) header.appendChild(preferredBadge(lang));
	return header;
}

/**
 * IBAN gets a bigger, dedicated card instead of a plain pay-button row:
 * the number and the account holder are "two different blocks" (in the
 * literal sense — separately copyable), not one handle like every other
 * method.
 */
function buildIbanCard(method, lang) {
	const label = method.label?.trim() || t(lang, 'methods.iban.label');
	const card = staticCard(method, label, lang);

	// No micro-label on this row — the header above it already says "IBAN".
	card.appendChild(
		detailFieldRow(null, method.value, {
			mono: true,
			display: groupIban(method.value),
			copyLabel: `${t(lang, 'common.copy')} IBAN`,
			lang,
		}),
	);

	if (method.holder) {
		card.appendChild(
			detailFieldRow(t(lang, 'methods.iban.holderTitle'), method.holder, {
				copyLabel: `${t(lang, 'common.copy')} ${t(lang, 'methods.iban.holderTitle')}`,
				lang,
			}),
		);
	}

	return card;
}

/**
 * A contact-based method (src/lib/contact-methods.mjs — Satispay today):
 * no direct pay-link exists, the app only sends to someone already in the
 * payer's contacts, so there's no one button that "pays" like every other
 * method's row has. Same row chrome as those (`.ds-pay-btn`, just not
 * itself a click target — `--static`) so it doesn't stand out as its own
 * bigger card. A note under the label explains what the row is for, then
 * two separate actions, on their own line below the name and note (two
 * tiers: side by side they squeezed the label down to nothing on a phone), stand in for the usual single "open"/"copy"
 * indicator: "Salva contatto" (a vCard, gets the creator into the payer's
 * contacts, name and number both right, in one tap) and, where a scheme
 * is known, "Apri" — styled and colored exactly like every other row's
 * action, for the same reason "open the app" is a real action here and
 * not a lesser one.
 */
function buildContactRow(method, lang) {
	const label = method.label?.trim() || t(lang, `methods.${method.type}.label`);

	const card = staticCard(method, label, lang);
	const body = document.createElement('div');
	body.className = 'ds-detail-card__body';
	const noteEl = document.createElement('p');
	noteEl.className = 'ds-detail-card__note';
	noteEl.textContent = t(lang, 'contact.rowNote');
	body.appendChild(noteEl);

	const actions = document.createElement('div');
	actions.className = 'ds-detail-card__actions';
	actions.appendChild(
		ui.button({
			variant: 'secondary',
			size: 'sm',
			iconName: 'phone',
			text: t(lang, 'contact.saveButton'),
			onClick: () => downloadVCard(method),
		}),
	);
	// iOS only (isIOS): the scheme is confirmed there and nowhere else, and
	// an "Open" that does nothing on Android is worse than no button.
	const scheme = APP_SCHEMES[method.type];
	if (scheme && isIOS()) {
		const open = ui.button({ variant: 'secondary', size: 'sm', iconName: 'arrow-up-right', text: t(lang, 'common.open') });
		const openLabel = t(lang, 'contact.openAppLabel', { app: label });
		open.setAttribute('aria-label', openLabel);
		open.title = openLabel;
		open.addEventListener('click', () => {
			window.location.href = scheme;
		});
		actions.appendChild(open);
	}
	body.appendChild(actions);
	card.appendChild(body);

	return card;
}

function downloadVCard(method) {
	const name = method.name || methodLabel(method.type);
	const blob = new Blob([buildVCard({ name, phone: method.value })], { type: 'text/vcard' });
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = vcardFilename(method.name);
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Renders every method into one ordered list — IBAN as its own bigger
 * card, everything else (including contact-based methods,
 * src/lib/contact-methods.mjs) at the same pay-button row height — with
 * the preferred one (if any) moved to the front, badged, and
 * tile-bordered in accent.
 */
export function renderMethods(container, methods, lang) {
	const ordered = orderWithPreferredFirst(methods);
	container.replaceChildren(
		...ordered.map((method) => {
			if (method.type === 'iban') return buildIbanCard(method, lang);
			if (isContactBased(method.type)) return buildContactRow(method, lang);
			return renderMethodCard(method, lang);
		}),
	);
}

/**
 * Which error a failed load is, for the payer: a fragment that doesn't
 * parse is a truncated link; a network failure or a 5xx/429 is worth a
 * retry; anything else (404, a blob that won't decrypt) is "not found".
 * The API's uniform 404 (PLAN.md section 6) means "deleted" and "never
 * existed" can't be told apart, so the copy names both.
 */
export function viewerErrorKind(error, { stage, online = globalThis.navigator?.onLine } = {}) {
	if (stage === 'link') return 'link';
	if (online === false) return 'network';
	if (error instanceof TypeError) return 'network';
	const status = error?.status;
	if (status === 429 || (typeof status === 'number' && status >= 500)) return 'network';
	return 'notFound';
}

const ERROR_COPY = {
	link: ['viewer.errorLinkTitle', 'viewer.errorLinkBody'],
	notFound: ['viewer.errorNotFoundTitle', 'viewer.errorNotFoundBody'],
	network: ['viewer.errorNetworkTitle', 'viewer.errorNetworkBody'],
};

/** Fills the viewer's error state: icon, heading, what to do, and a retry
 * button when retrying can actually help. */
export function renderViewerError(container, kind, lang, { onRetry } = {}) {
	const [titleKey, bodyKey] = ERROR_COPY[kind] ?? ERROR_COPY.notFound;
	const mark = document.createElement('span');
	mark.className = 'viewer-error__mark';
	mark.appendChild(ui.icon('circle-alert', { size: 28, strokeWidth: 2 }));
	const title = document.createElement('h1');
	title.className = 'viewer-title';
	title.textContent = t(lang, titleKey);
	const body = document.createElement('p');
	body.className = 'viewer-error__body';
	body.textContent = t(lang, bodyKey);
	container.className = 'viewer-error';
	container.replaceChildren(mark, title, body);
	if (kind === 'network' && onRetry) {
		const retry = ui.button({ variant: 'secondary', size: 'md', iconName: null, text: t(lang, 'viewer.retry'), onClick: onRetry });
		container.appendChild(retry);
	}
	document.title = `${t(lang, titleKey)} — dammeli`;
}

/**
 * Fills the viewer's "loaded" state from a decrypted payload: heading,
 * methods, footer. Shared by the real read-only page (app.mjs) and the
 * creator's in-app preview (create-flow.mjs), so the preview is exactly
 * what the payer will see.
 */
export function renderViewerPage(viewerRoot, payload, lang) {
	viewerRoot.querySelector('[data-page-kicker]').textContent = t(lang, 'viewer.kicker');

	const titleEl = viewerRoot.querySelector('[data-page-title]');
	titleEl.textContent = payload.title || t(lang, 'viewer.defaultTitle');

	renderMethods(viewerRoot.querySelector('[data-methods]'), payload.methods, lang);

	const footerEl = viewerRoot.querySelector('[data-viewer-footer]');
	footerEl.replaceChildren();
	const brand = document.createElement('b');
	brand.textContent = 'dammeli';
	footerEl.append(`${t(lang, 'viewer.footerPre')} `, brand, t(lang, 'viewer.footerPost'));
	const links = document.createElement('span');
	links.className = 'viewer-footer__links';
	// The "make your own" CTA lives in the topbar now (buildViewerTopBar),
	// not here — seen without scrolling, instead of buried at the bottom.
	const howItWorksLink = document.createElement('a');
	howItWorksLink.href = '/how-it-works';
	howItWorksLink.textContent = t(lang, 'viewer.howItWorks');
	const privacyLink = document.createElement('a');
	privacyLink.href = '/privacy';
	privacyLink.textContent = t(lang, 'privacy.title');
	links.append(howItWorksLink, privacyLink);
	footerEl.appendChild(links);
}

/** Shows exactly one `[data-viewer-state="<state>"]` child, hides the rest. */
export function showViewerState(root, state) {
	for (const el of root.querySelectorAll('[data-viewer-state]')) {
		el.hidden = el.dataset.viewerState !== state;
	}
}
