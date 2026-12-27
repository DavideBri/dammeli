// The editor screen: title field + the tile-grid method picker (tap a
// tile, a popover opens below with that method's field(s)). Owns all
// editor form state itself — src/scripts/create-flow.mjs just reads it
// back out via getTitle()/getCards() at submit time. No network calls,
// no persistence: this file only manages the form.

import { normalizeHandleFromUrl, normalizeIban, validateIban, confirmationSuffix, maskMiddle } from '../lib/normalize.mjs';
import { isContactBased, CONTACT_BASED_METHODS } from '../lib/contact-methods.mjs';
import { t } from '../lib/i18n.mjs';
import * as ui from './ui.mjs';

const ORDER = ['iban', 'paypal', 'revolut', 'satispay'];
const MAX_CUSTOM = 5;

const HANDLE_DOMAINS = {
	satispay: ['satispay.com'],
	revolut: ['revolut.me'],
	paypal: ['paypal.me', 'paypal.com'],
};

/** What's wrong with an IBAN, in the user's language, or null if it's fine
 * (or empty: an empty IBAN just isn't one of the page's methods). */
function ibanProblem(lang, rawValue) {
	const value = normalizeIban(rawValue);
	if (!value) return null;
	const result = validateIban(value);
	if (result.ok) return null;
	if (result.reason === 'length') return t(lang, 'editor.ibanErrorLength', result);
	if (result.reason === 'checksum') return t(lang, 'editor.ibanErrorChecksum');
	return t(lang, 'editor.ibanErrorFormat');
}

/** What's wrong with a PayPal/Revolut handle, or null if it's fine (or
 * empty). Doesn't check the account is real — only that what's left
 * after peeling off a pasted profile link doesn't still look wrong: a
 * space (a name, not a handle) or an "@"/"/" left over (an email, or a
 * link normalizeHandleFromUrl didn't recognize). Satispay stays out of
 * this: its value is a phone number, where a space is normal. */
function handleProblem(lang, method, rawValue) {
	if (method !== 'paypal' && method !== 'revolut') return null;
	const value = normalizeValue(method, rawValue);
	if (!value) return null;
	return /[\s@/]/.test(value) ? t(lang, 'editor.handleErrorFormat') : null;
}

function normalizeValue(method, rawValue) {
	if (method === 'iban') return normalizeIban(rawValue);
	const domains = HANDLE_DOMAINS[method];
	if (domains) return normalizeHandleFromUrl(rawValue, domains);
	return (rawValue ?? '').trim();
}

/**
 * @param {Element} root the `[data-screen="editor"]` section
 * @param {string} lang
 * @param {{title?: string, methods?: Array}} [prefill] an already-decrypted
 *   payload, for opening a write (edit) link on an existing page. Every
 *   non-main entry becomes its own custom slot (never truncated to
 *   MAX_CUSTOM here — editing must never drop existing data, even if it
 *   was written by a future version that allows more). The incoming
 *   array's order becomes the starting point for `state.order`, and
 *   whichever entry (if any) has `preferred: true` seeds `state.preferred`.
 */
export function initEditor(root, lang, { prefill = null, onChange = null } = {}) {
	/**
	 * Every method entry — the four starter slots and anything added beyond
	 * them — lives in one array, main methods and "other methods" alike.
	 * A starter entry's own id is its type ('iban', 'paypal', …); anything
	 * added afterwards (a second IBAN, a custom crypto slot) gets a fresh
	 * id instead, so `id === type` is exactly the "this is the original,
	 * un-removable starter tile" check used throughout below.
	 * @typedef {{id: string, type: string, value: string, label: string, holder?: string, name?: string}} Entry
	 * @type {Entry[]}
	 */
	const entries = [];
	for (const type of ORDER) {
		const entry = { id: type, type, value: '', label: '' };
		if (type === 'iban') entry.holder = '';
		if (isContactBased(type)) entry.name = '';
		entries.push(entry);
	}

	const state = {
		title: prefill?.title ?? '',
		entries,
		/** Every id, in payload/display order. */
		order: ORDER.slice(),
		/** The one id shown first on the public page, or null. */
		preferred: null,
	};
	let nextExtraId = 1;

	function findEntry(id) {
		return state.entries.find((e) => e.id === id);
	}
	/** Every entry sharing a type — including `id` itself, if it's one of
	 * them — used to decide whether an optional label is worth showing: a
	 * lone IBAN needs no name to tell it apart from nothing. */
	function entriesOfType(type) {
		return state.entries.filter((e) => e.type === type);
	}
	/** The original, always-present tile for a method — the only kind that
	 * can never be removed, only cleared. */
	function isStarter(id) {
		return ORDER.includes(id);
	}

	const seenMain = new Set();
	for (const entry of prefill?.methods ?? []) {
		if (ORDER.includes(entry.type) && !seenMain.has(entry.type)) {
			// The first occurrence of a type fills the starter tile in place —
			// same id as always, so an old payload with one of each method
			// loads exactly as it used to.
			const starter = findEntry(entry.type);
			starter.value = entry.value ?? '';
			starter.label = entry.label ?? '';
			if (entry.type === 'iban' && entry.holder) starter.holder = entry.holder;
			if (isContactBased(entry.type) && entry.name) starter.name = entry.name;
			seenMain.add(entry.type);
			if (entry.preferred) state.preferred = entry.type;
		} else if (ORDER.includes(entry.type)) {
			// A second (or third…) entry of a type already seen: its own
			// fresh tile, same shape as the starter.
			const id = `m${nextExtraId++}`;
			const extra = { id, type: entry.type, value: entry.value ?? '', label: entry.label ?? '' };
			if (entry.type === 'iban' && entry.holder) extra.holder = entry.holder;
			if (isContactBased(entry.type) && entry.name) extra.name = entry.name;
			state.entries.push(extra);
			state.order.push(id);
			if (entry.preferred) state.preferred = id;
		} else {
			const id = `c${nextExtraId++}`;
			state.entries.push({ id, type: 'crypto', value: entry.value ?? '', label: entry.type ?? '' });
			state.order.push(id);
			if (entry.preferred) state.preferred = id;
		}
	}

	/** Selection: null, or an entry's id. Closed by default — nothing is
	 * pre-selected, whether creating a new page or editing an existing one. */
	let selected = null;
	let disabled = false;

	const titleFieldSlot = root.querySelector('[data-title-field]');
	const tilesEl = root.querySelector('[data-method-tiles]');
	const popoverWrap = root.querySelector('[data-method-popover-wrap]');
	const createBtn = root.querySelector('[data-create]');
	const stickyBar = createBtn?.closest('.ds-sticky') ?? null;

	/*
	 * While a method's popover is open the Create bar stops floating over
	 * the page and waits at its end, so the whole popover can be scrolled
	 * into view instead of hiding under it. It slides out, and back in
	 * once the popover closes.
	 */
	let barDocked = true;
	let barTimer = 0;
	const reducedMotion = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
	function setBarDocked(docked) {
		if (!stickyBar || docked === barDocked) return;
		barDocked = docked;
		clearTimeout(barTimer);
		stickyBar.classList.remove('ds-sticky--leaving', 'ds-sticky--entering');
		if (docked) {
			stickyBar.classList.remove('ds-sticky--inline');
			if (!reducedMotion()) {
				// Restart the entrance even if it ran a moment ago.
				void stickyBar.offsetWidth;
				stickyBar.classList.add('ds-sticky--entering');
				barTimer = setTimeout(() => stickyBar.classList.remove('ds-sticky--entering'), 220);
			}
		} else if (reducedMotion()) {
			stickyBar.classList.add('ds-sticky--inline');
		} else {
			stickyBar.classList.add('ds-sticky--leaving');
			barTimer = setTimeout(() => {
				stickyBar.classList.remove('ds-sticky--leaving');
				stickyBar.classList.add('ds-sticky--inline');
			}, 160);
		}
	}

	// The headline doubles as the "how it works" pointer: its one link word
	// (e.g. "one link"/"un link") goes straight to that page, no separate
	// subtitle sentence needed just to hold a link.
	const h1El = root.querySelector('[data-editor-h1]');
	const h1Link = document.createElement('a');
	h1Link.href = '/how-it-works';
	h1Link.className = 'ds-text-accent';
	h1Link.textContent = t(lang, 'editor.h1LinkWord');
	h1El.replaceChildren(t(lang, 'editor.h1Prefix'), h1Link, t(lang, 'editor.h1Suffix'));
	root.querySelector('[data-editor-methods-heading]').textContent = t(lang, 'editor.methodsHeading');
	const footnoteEl = root.querySelector('[data-editor-footnote]');
	const privacyLink = document.createElement('a');
	privacyLink.href = '/privacy';
	privacyLink.className = 'ds-text-accent';
	privacyLink.textContent = t(lang, 'privacy.title');
	footnoteEl.replaceChildren(privacyLink);

	const titleField = ui.field({
		id: 'page-title',
		label: t(lang, 'editor.titleFieldLabel'),
		hint: t(lang, 'editor.titleFieldHint'),
		hintToggleLabel: t(lang, 'editor.hintToggle'),
		placeholder: t(lang, 'editor.titleFieldPlaceholder'),
		value: state.title,
		clearLabel: t(lang, 'editor.clearField'),
	});
	titleField.input.addEventListener('input', () => {
		state.title = titleField.input.value;
		notifyChange();
	});
	titleFieldSlot.replaceChildren(titleField.wrap);

	function isCustomId(id) {
		return findEntry(id)?.type === 'crypto';
	}
	function isFilled(id) {
		return !!findEntry(id)?.value.trim();
	}
	/** Filled and valid: what earns the tile its check and a place in the preview. */
	function isReady(id) {
		const entry = findEntry(id);
		if (!isFilled(id)) return false;
		if (!entry) return true;
		if (entry.type === 'iban') return !ibanProblem(lang, entry.value);
		return !handleProblem(lang, entry.type, entry.value);
	}
	/** The method name on the tile/popover head — a custom label once one's
	 * been set (every "other methods" entry always has one; a main method
	 * only once a sibling makes it worth naming), the generic type name
	 * otherwise. */
	function tileLabel(id) {
		const entry = findEntry(id);
		if (!entry) return '';
		const custom = entry.label.trim();
		if (custom) return custom;
		return entry.type === 'crypto' ? t(lang, 'methods.crypto.label') : t(lang, `methods.${entry.type}.label`);
	}
	/** A custom entry's tile shows its own label's initial once it has one
	 * — a main method keeps its drawn mark instead, label or not. */
	function tileLetter(id) {
		const entry = findEntry(id);
		return entry?.type === 'crypto' ? entry.label.trim() || null : null;
	}
	/** The tiles currently on the grid — never includes the "add" affordance. */
	function tileIds() {
		return state.order;
	}
	function filledCount() {
		return tileIds().filter(isFilled).length;
	}
	function updateCreateButton() {
		createBtn.disabled = disabled;
		// "Add at least one method" goes away as soon as there is one.
		if (filledCount() > 0) {
			const error = root.querySelector('[data-create-error][data-kind="empty"]');
			if (error) error.hidden = true;
		}
		notifyChange();
	}

	/** Coalesced "the form changed" signal (app.mjs saves the draft on it). */
	let changeTimer = null;
	function notifyChange() {
		if (!onChange) return;
		clearTimeout(changeTimer);
		changeTimer = setTimeout(() => onChange(), 250);
	}

	/** The IBAN field and the holder field, while an IBAN popover is open —
	 * whichever IBAN entry that is, starter or an extra one. */
	let ibanFieldRef = null;
	let holderFieldRef = null;
	/** Soft warning under the holder field: the IBAN is there, the name
	 * isn't. Not blocking (some creators may not want it on the page), but
	 * without it the payer types the name from memory and the bank's
	 * Verification of Payee check may flag a mismatch (critique F17). */
	function refreshHolderWarning() {
		if (!holderFieldRef || !selected) return;
		const entry = findEntry(selected);
		if (!entry || entry.type !== 'iban') return;
		const missing = !!entry.value.trim() && !ibanProblem(lang, entry.value) && !entry.holder.trim();
		holderFieldRef.setWarning(missing ? t(lang, 'methods.iban.holderMissing') : null);
	}

	/** Removes `id` from wherever it sits in `order` and reinserts it at
	 * `targetId`'s current index — a normal "drop it here" move, not a
	 * pairwise swap. */
	function moveIdTo(id, targetId) {
		if (id === targetId) return;
		const from = state.order.indexOf(id);
		if (from < 0) return;
		state.order.splice(from, 1);
		const to = state.order.indexOf(targetId);
		state.order.splice(to < 0 ? state.order.length : to, 0, id);
	}
	function moveIdToFront(id) {
		const from = state.order.indexOf(id);
		if (from <= 0) return;
		state.order.splice(from, 1);
		state.order.unshift(id);
	}

	function selectMethod(id) {
		if (id === '__add__') {
			if (state.entries.filter((e) => e.type === 'crypto').length >= MAX_CUSTOM) return;
			const newId = `c${nextExtraId++}`;
			state.entries.push({ id: newId, type: 'crypto', value: '', label: '' });
			state.order.push(newId);
			selected = newId;
		} else {
			selected = selected === id ? null : id;
		}
		renderTiles();
		renderPopover();
		updateCreateButton();
		if (selected) {
			// The popover appears below the grid, often below the fold on a
			// phone — bring it into view instead of leaving the user to
			// scroll and find it themselves.
			popoverWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		}
	}

	/** A second (or third…) copy of a method already on the grid — same
	 * type, own tile, own popover, right next to its siblings. */
	function addAnotherOfType(type) {
		const id = `m${nextExtraId++}`;
		const extra = { id, type, value: '', label: '' };
		if (type === 'iban') extra.holder = '';
		if (isContactBased(type)) extra.name = '';
		state.entries.push(extra);
		const siblings = entriesOfType(type).map((e) => e.id);
		const lastSiblingIndex = Math.max(...siblings.map((sid) => state.order.indexOf(sid)));
		state.order.splice(lastSiblingIndex + 1, 0, id);
		selected = id;
		renderTiles();
		renderPopover();
		updateCreateButton();
		popoverWrap.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
	}

	function buildTile(id) {
		const entry = findEntry(id);
		const isSelected = selected === id;
		const tileBtn = document.createElement('button');
		tileBtn.type = 'button';
		tileBtn.className = `ds-method-grid__btn${isSelected ? ' ds-method-grid__btn--selected' : ''}`;
		tileBtn.dataset.methodId = id;
		tileBtn.setAttribute('aria-pressed', String(isSelected));
		tileBtn.setAttribute('aria-label', tileLabel(id));
		tileBtn.disabled = disabled;
		tileBtn.appendChild(
			ui.methodTile({
				type: entry.type,
				size: 56,
				// No green check on an IBAN that fails validation: the check
				// would be the same false reassurance the field error fixes.
				checked: isReady(id),
				selected: isSelected,
				letter: tileLetter(id),
				preferred: state.preferred === id,
			}),
		);
		const label = document.createElement('span');
		label.className = 'ds-method-grid__label';
		label.textContent = tileLabel(id);
		tileBtn.appendChild(label);
		tileBtn.addEventListener('click', () => selectMethod(id));
		return tileBtn;
	}

	/** A method emptied out stops being the preferred one: an empty method
	 * isn't on the page, so its red "preferred" ring would point at nothing.
	 * The star in the open popover goes with it. */
	function dropEmptyPreferred() {
		if (!state.preferred || isFilled(state.preferred)) return;
		state.preferred = null;
		refreshFilledDependents();
		notifyChange();
	}

	function renderTiles() {
		dropEmptyPreferred();
		notifyChange();
		tilesEl.replaceChildren();
		for (const id of tileIds()) tilesEl.appendChild(buildTile(id));
		// At the limit the "+" tile stays, disabled and saying why (critique
		// F42): vanishing made it look like adding was never possible.
		const full = state.entries.filter((e) => e.type === 'crypto').length >= MAX_CUSTOM;
		const addBtn = document.createElement('button');
		addBtn.type = 'button';
		addBtn.className = `ds-method-grid__btn${full ? ' ds-method-grid__btn--full' : ''}`;
		addBtn.dataset.addTile = '';
		addBtn.setAttribute('aria-label', full ? t(lang, 'editor.addMethodFullLabel', { max: MAX_CUSTOM }) : t(lang, 'editor.addMethodLabel'));
		addBtn.disabled = disabled || full;
		addBtn.appendChild(ui.addTile(56));
		const label = document.createElement('span');
		label.className = 'ds-method-grid__label';
		label.textContent = full ? t(lang, 'editor.addMethodFull', { max: MAX_CUSTOM }) : t(lang, 'editor.addMethodLabel');
		addBtn.appendChild(label);
		addBtn.addEventListener('click', () => selectMethod('__add__'));
		tilesEl.appendChild(addBtn);
		placeArrow();
	}

	/**
	 * Points the popover's arrow at the selected tile (critique F22). The
	 * popover sits under the whole grid, so the arrow only shows when the
	 * selected tile is on the grid's last row: from any other row it would
	 * point at whatever tile sits below it. Position comes from a class in
	 * 5% steps (CSP: no inline style), close enough for a 56px tile.
	 */
	let arrowEl = null;
	function placeArrow() {
		if (!arrowEl) return;
		arrowEl.className = 'ds-method-grid__arrow';
		const tile = selected && tilesEl.querySelector(`[data-method-id="${selected}"]`);
		if (!tile) return;
		const grid = tilesEl.getBoundingClientRect();
		const box = tile.getBoundingClientRect();
		const lastRowTop = Math.max(...[...tilesEl.children].map((el) => el.getBoundingClientRect().top));
		if (box.top < lastRowTop - 1 || grid.width === 0) {
			arrowEl.classList.add('ds-method-grid__arrow--hidden');
			return;
		}
		const pct = Math.round(((box.left + box.width / 2 - grid.left) / grid.width) * 20) * 5;
		arrowEl.classList.add(`ds-method-grid__arrow--at-${Math.min(95, Math.max(5, pct))}`);
	}
	window.addEventListener('resize', () => placeArrow());

	function mainFieldConfig(method) {
		return {
			id: `field-${selected}`,
			label: t(lang, `methods.${method}.fieldLabel`),
			placeholder: t(lang, `methods.${method}.placeholder`),
			mono: method === 'iban',
			inputMode: method === 'satispay' ? 'tel' : undefined,
			clearLabel: t(lang, 'editor.clearField'),
		};
	}

	function buildMainField(id) {
		const entry = findEntry(id);
		const method = entry.type;
		const f = ui.field({ ...mainFieldConfig(method), value: entry.value });
		f.input.disabled = disabled;
		// None of the four main methods show a green "Ends with X" anymore:
		// on IBAN/Satispay it just repeated back what was just typed; on
		// PayPal/Revolut, the format check below replaces it. Clearing the
		// slot on every keystroke also drops a stale error while typing.
		const clearConfirm = () => f.setConfirmNode(null);
		// Validated on blur (and once up front, for a popover reopened on an
		// already-filled value), never while typing, so a half-entered value
		// doesn't shout at the user. A no-op for Satispay (no check exists).
		const showProblem = () => {
			const problem = method === 'iban' ? ibanProblem(lang, entry.value) : handleProblem(lang, method, entry.value);
			if (problem) f.setError(problem);
			return !!problem;
		};
		if (method === 'iban') ibanFieldRef = { field: f, showProblem };
		f.input.addEventListener('input', () => {
			entry.value = f.input.value;
			clearConfirm();
			updateCreateButton();
			renderTilesInPlace();
			if (isContactBased(method)) refreshContactSuggestion();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = normalizeValue(method, f.input.value);
			entry.value = f.input.value;
			clearConfirm();
			showProblem();
			if (method === 'iban') {
				// No renderTilesInPlace() here: blur fires on the mousedown of
				// a tile tap, and replacing that tile would swallow the click.
				// The input handler already keeps the tile's check in sync.
				refreshHolderWarning();
			}
			// Not renderPopover(): this can fire mid-fill, as focus moves to a
			// sibling field the caller is about to fill in too (Playwright's
			// fill() does this; so does a user tabbing between fields) —
			// rebuilding the whole popover here would replace that sibling
			// field out from under whoever's about to type into it. Only the
			// bits that depend on "is this filled now" get touched instead.
			refreshFilledDependents();
		});
		clearConfirm();
		showProblem();
		return f.wrap;
	}

	function buildHolderField(id) {
		const entry = findEntry(id);
		const f = ui.field({
			id: `field-${id}-holder`,
			label: t(lang, 'methods.iban.holderLabel'),
			hint: t(lang, 'methods.iban.holderHint'),
			hintToggleLabel: t(lang, 'editor.hintToggle'),
			placeholder: t(lang, 'methods.iban.holderPlaceholder'),
			value: entry.holder,
			clearLabel: t(lang, 'editor.clearField'),
		});
		f.input.disabled = disabled;
		holderFieldRef = f;
		f.input.addEventListener('input', () => {
			entry.holder = f.input.value;
			if (entry.holder.trim()) refreshHolderWarning();
			notifyChange();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = f.input.value.trim();
			entry.holder = f.input.value;
			refreshHolderWarning();
		});
		refreshHolderWarning();
		return f.wrap;
	}

	function buildContactNameField(id) {
		const entry = findEntry(id);
		const f = ui.field({
			id: `field-${id}-name`,
			label: t(lang, 'contact.nameFieldLabel'),
			hint: t(lang, 'contact.nameFieldHint'),
			hintToggleLabel: t(lang, 'editor.hintToggle'),
			placeholder: t(lang, 'contact.nameFieldPlaceholder'),
			value: entry.name,
			clearLabel: t(lang, 'editor.clearField'),
		});
		f.input.disabled = disabled;
		f.input.addEventListener('input', () => {
			entry.name = f.input.value;
			notifyChange();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = f.input.value.trim();
			entry.name = f.input.value;
		});
		return f.wrap;
	}

	/** An optional name to tell same-type entries apart — pointless, so
	 * hidden, while an entry is the only one of its type. Main methods
	 * only: an "other methods" entry already has its own mandatory label
	 * field (buildCustomFields), serving the same purpose from the start. */
	function buildEntryLabelField(id) {
		const entry = findEntry(id);
		const f = ui.field({
			id: `field-${id}-label`,
			label: t(lang, 'editor.entryLabelFieldLabel'),
			placeholder: t(lang, 'editor.entryLabelFieldPlaceholder'),
			value: entry.label,
			clearLabel: t(lang, 'editor.clearField'),
		});
		f.input.disabled = disabled;
		f.input.addEventListener('input', () => {
			entry.label = f.input.value;
			if (popoverTitleEl) popoverTitleEl.textContent = tileLabel(id);
			renderTilesInPlace();
			notifyChange();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = f.input.value.trim();
			entry.label = f.input.value;
			renderTilesInPlace();
			refreshFilledDependents();
		});
		return f.wrap;
	}

	/** Another already-filled contact-based entry's phone+name, if any —
	 * offered as a one-click "reuse this" chip instead of retyping the same
	 * contact twice (src/lib/contact-methods.mjs: Satispay today, any
	 * future method added to that list for free). Only while the selected
	 * entry itself is still empty — once it has its own value, there's
	 * nothing left to suggest a replacement for. */
	function contactSuggestionSource(id) {
		const current = findEntry(id);
		if (!current || current.value.trim()) return null;
		for (const other of state.entries) {
			if (other.id === id || !isContactBased(other.type)) continue;
			const value = other.value?.trim();
			const name = other.name?.trim();
			if (value && name) return { value, name };
		}
		return null;
	}

	function buildCustomFields(id) {
		const wrap = document.createDocumentFragment();
		const entry = findEntry(id);

		const labelField = ui.field({
			id: 'field-custom-label',
			label: t(lang, 'methods.crypto.labelFieldLabel'),
			placeholder: t(lang, 'methods.crypto.labelFieldPlaceholder'),
			value: entry.label,
			clearLabel: t(lang, 'editor.clearField'),
		});
		labelField.input.disabled = disabled;
		labelField.input.addEventListener('input', () => {
			entry.label = labelField.input.value;
			if (popoverTitleEl) {
				popoverTitleEl.textContent = tileLabel(id);
				// The head's mark follows the label's initial, like the tile.
				popoverTitleEl.previousElementSibling?.replaceWith(
					ui.methodTile({ type: 'crypto', size: 32, letter: tileLetter(id) }),
				);
			}
			renderTilesInPlace();
			notifyChange();
		});
		labelField.input.addEventListener('blur', () => {
			labelField.input.value = labelField.input.value.trim();
			entry.label = labelField.input.value;
			renderTilesInPlace();
			// See buildMainField's blur handler for why this isn't renderPopover().
			refreshFilledDependents();
		});
		wrap.appendChild(labelField.wrap);

		const valueField = ui.field({
			id: 'field-custom-value',
			label: t(lang, 'methods.crypto.valueFieldLabel'),
			placeholder: t(lang, 'methods.crypto.valuePlaceholder'),
			mono: true,
			value: entry.value,
			clearLabel: t(lang, 'editor.clearField'),
		});
		valueField.input.disabled = disabled;
		const refreshConfirm = () => {
			const value = entry.value.trim();
			valueField.setConfirmNode(
				value ? ui.pasteConfirm(t(lang, 'editor.pasteConfirmPrefix'), confirmationSuffix(value, 6)) : null,
			);
		};
		valueField.input.addEventListener('input', () => {
			entry.value = valueField.input.value;
			refreshConfirm();
			updateCreateButton();
			renderTilesInPlace();
		});
		valueField.input.addEventListener('blur', () => {
			valueField.input.value = valueField.input.value.trim();
			entry.value = valueField.input.value;
			refreshConfirm();
			// See buildMainField's blur handler for why this isn't renderPopover().
			refreshFilledDependents();
		});
		refreshConfirm();
		wrap.appendChild(valueField.wrap);

		wrap.appendChild(buildRemoveButton(id));

		return wrap;
	}

	/** Removes any non-starter entry — a custom slot or an extra copy of a
	 * main method alike. The four starter tiles can't be removed, only
	 * cleared: there's always something to tap for each of them. */
	function buildRemoveButton(id) {
		const removeBtn = ui.button({
			variant: 'ghost',
			size: 'sm',
			iconName: 'trash',
			text: t(lang, 'editor.removeMethod'),
			onClick: () => {
				const entry = findEntry(id);
				const type = entry.type;
				state.entries = state.entries.filter((e) => e.id !== id);
				state.order = state.order.filter((orderId) => orderId !== id);
				if (state.preferred === id) state.preferred = null;
				// Back down to one of this type: its name no longer needs to
				// tell it apart from a sibling that isn't there anymore.
				const remaining = entriesOfType(type);
				if (remaining.length === 1) remaining[0].label = '';
				selected = null;
				renderTiles();
				renderPopover();
				updateCreateButton();
			},
		});
		removeBtn.disabled = disabled;
		return removeBtn;
	}

	/** The "preferred" star — top-right of the popover (positioned via CSS),
	 * shown once the method has a value. Turning it on moves the method to
	 * the front of the grid; turning it off just removes the star. */
	function buildPreferredStar(id) {
		return ui.starToggle({
			active: state.preferred === id,
			label: t(lang, 'editor.preferredShort'),
			hint: t(lang, 'editor.preferredHint'),
			onClick: () => {
				if (state.preferred === id) {
					state.preferred = null;
				} else {
					state.preferred = id;
					moveIdToFront(id);
				}
				renderTiles();
				renderPopover();
			},
		});
	}

	/** Slots inside the currently-open popover that depend on "is this
	 * filled now", refreshed in place after a field blurs — never a full
	 * renderPopover(), which would also replace the field inputs
	 * themselves (see buildMainField's blur handler). */
	let preferredSlot = null;
	let suggestionSlot = null;
	let addAnotherSlot = null;
	let popoverTitleEl = null;
	function refreshFilledDependents() {
		if (!selected) return;
		if (preferredSlot) {
			preferredSlot.replaceChildren();
			if (isFilled(selected)) preferredSlot.appendChild(buildPreferredStar(selected));
		}
		if (addAnotherSlot) {
			addAnotherSlot.replaceChildren();
			const entry = findEntry(selected);
			if (entry && entry.type !== 'crypto' && isFilled(selected)) {
				addAnotherSlot.appendChild(buildAddAnotherLink(entry.type));
			}
		}
	}

	/** "+ Add another IBAN" — only once this one actually has a value: an
	 * empty starter tile is already the obvious place to add the first. */
	function buildAddAnotherLink(type) {
		const link = document.createElement('button');
		link.type = 'button';
		link.className = 'ds-text-accent ds-method-grid__add-another';
		link.textContent = t(lang, 'editor.addAnotherOfType', { method: t(lang, `methods.${type}.label`) });
		link.disabled = disabled;
		link.addEventListener('click', () => addAnotherOfType(type));
		return link;
	}

	/** The "reuse this contact" chip — live, not just on blur, so it
	 * disappears the moment the user starts typing their own value instead
	 * of accepting the suggestion (see buildMainField's input handler). */
	function refreshContactSuggestion() {
		if (!suggestionSlot) return;
		suggestionSlot.replaceChildren();
		const suggestion = contactSuggestionSource(selected);
		if (suggestion) {
			suggestionSlot.appendChild(
				ui.suggestionChip(t(lang, 'contact.useSuggestion', { value: maskMiddle(suggestion.value) }), () => {
					const entry = findEntry(selected);
					entry.value = suggestion.value;
					entry.name = suggestion.name;
					renderPopover();
					renderTilesInPlace();
					updateCreateButton();
				}),
			);
		}
	}

	function renderPopover() {
		popoverWrap.replaceChildren();
		preferredSlot = null;
		suggestionSlot = null;
		addAnotherSlot = null;
		popoverTitleEl = null;
		arrowEl = null;
		ibanFieldRef = null;
		holderFieldRef = null;
		setBarDocked(!selected);
		if (!selected) return;
		const entry = findEntry(selected);
		if (!entry) return;

		const arrow = document.createElement('span');
		arrow.setAttribute('aria-hidden', 'true');
		arrowEl = arrow;

		const pop = document.createElement('div');
		pop.className = 'ds-method-grid__popover';

		// Head: the method's own mark and name, and the "Preferred" toggle
		// on the same line (critique F36: the name was repeated by the field
		// label right under it; see the sr-only check below).
		const head = document.createElement('div');
		head.className = 'ds-method-grid__popover-head';
		const titleGroup = document.createElement('span');
		titleGroup.className = 'ds-method-grid__popover-name';
		titleGroup.appendChild(ui.methodTile({ type: entry.type, size: 32, letter: tileLetter(selected) }));
		const titleSpan = document.createElement('span');
		titleSpan.className = 'ds-method-grid__popover-title';
		titleSpan.textContent = tileLabel(selected);
		popoverTitleEl = titleSpan;
		titleGroup.appendChild(titleSpan);
		preferredSlot = document.createElement('span');
		preferredSlot.className = 'ds-method-grid__popover-preferred';
		head.append(titleGroup, preferredSlot);
		pop.appendChild(head);

		if (entry.type === 'crypto') {
			pop.appendChild(buildCustomFields(selected));
			const hint = document.createElement('p');
			hint.className = 'ds-method-grid__popover-hint';
			hint.textContent = t(lang, 'methods.crypto.hint');
			pop.appendChild(hint);
		} else {
			pop.appendChild(buildMainField(selected));
			if (entry.type === 'iban') {
				pop.appendChild(buildHolderField(selected));
			} else if (isContactBased(entry.type)) {
				suggestionSlot = document.createElement('div');
				pop.appendChild(suggestionSlot);
				refreshContactSuggestion();
				pop.appendChild(buildContactNameField(selected));
			}
			if (entriesOfType(entry.type).length > 1) {
				pop.appendChild(buildEntryLabelField(selected));
			}
			const hint = document.createElement('p');
			hint.className = 'ds-method-grid__popover-hint';
			hint.textContent = t(lang, `methods.${entry.type}.hint`);
			pop.appendChild(hint);
			// "IBAN" over "IBAN": a field label equal to the head says it
			// twice. It stays for screen readers, hidden on screen.
			const mainLabel = pop.querySelector(`label[for="field-${selected}"]`);
			if (mainLabel && mainLabel.textContent.trim() === titleSpan.textContent.trim()) {
				mainLabel.classList.add('ds-sr-only');
			}
			addAnotherSlot = document.createElement('div');
			pop.appendChild(addAnotherSlot);
			if (!isStarter(selected)) pop.appendChild(buildRemoveButton(selected));
		}

		refreshFilledDependents();

		const outer = document.createElement('div');
		outer.className = 'ds-method-grid__popover-wrap';
		outer.append(arrow, pop);
		popoverWrap.appendChild(outer);
		placeArrow();
	}

	/** Re-renders just the checkmarks/labels/selection styling, without losing focus mid-typing. */
	function renderTilesInPlace() {
		dropEmptyPreferred();
		const ids = tileIds();
		for (const [i, id] of ids.entries()) {
			const tileBtn = tilesEl.children[i];
			if (!tileBtn) continue;
			const fresh = buildTile(id);
			tileBtn.replaceWith(fresh);
		}
	}

	/** Moves the existing tile nodes to match `state.order` — never
	 * recreates them, so an in-progress drag's node identity (and pointer
	 * capture) survives every reorder step. */
	function reflowTileOrder() {
		const addBtn = tilesEl.querySelector('[data-add-tile]');
		for (const id of state.order) {
			const node = tilesEl.querySelector(`[data-method-id="${id}"]`);
			if (node) tilesEl.appendChild(node);
		}
		if (addBtn) tilesEl.appendChild(addBtn);
		notifyChange();
	}

	/**
	 * Press-and-hold (or drag past a small threshold) a tile to reorder it
	 * — a quick tap still opens its popover as usual. Pointer Events cover
	 * mouse and touch alike; the dragged tile itself never visually
	 * follows the pointer (that needs an inline transform, which CSP
	 * forbids — see PLAN.md's "no inline style=""" note). Instead, other
	 * tiles swap out from under it live as the pointer crosses them,
	 * exactly like a real card being pushed through a stack.
	 */
	function initDragReorder() {
		const LONG_PRESS_MS = 200;
		const MOVE_THRESHOLD_PX = 8;
		let drag = null;

		function activate(id) {
			if (!drag || drag.id !== id || drag.active) return;
			drag.active = true;
			clearTimeout(drag.timer);
			// Captured only once a drag is actually happening, not on every
			// pointerdown: capturing on the container confuses the browser's
			// own click synthesis for a plain, un-dragged tap.
			tilesEl.setPointerCapture(drag.pointerId);
			tilesEl.querySelector(`[data-method-id="${id}"]`)?.classList.add('ds-method-grid__btn--dragging');
		}

		function endDrag() {
			if (!drag) return;
			clearTimeout(drag.timer);
			// No explicit "was this a drag, suppress the click" bookkeeping
			// needed: browsers don't fire a click at all after the pointer
			// moved this much between down and up, on mouse or touch alike
			// — the popover only (re)opens for an actual tap.
			if (drag.active) {
				tilesEl.querySelector(`[data-method-id="${drag.id}"]`)?.classList.remove('ds-method-grid__btn--dragging');
			}
			drag = null;
		}

		tilesEl.addEventListener('pointerdown', (event) => {
			if (disabled || drag) return;
			const tileBtn = event.target.closest('.ds-method-grid__btn[data-method-id]');
			if (!tileBtn) return;
			const id = tileBtn.dataset.methodId;
			drag = { id, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, active: false, timer: null };
			drag.timer = setTimeout(() => activate(id), LONG_PRESS_MS);
		});

		tilesEl.addEventListener('pointermove', (event) => {
			if (!drag || drag.pointerId !== event.pointerId) return;
			if (!drag.active) {
				const dx = event.clientX - drag.startX;
				const dy = event.clientY - drag.startY;
				if (Math.hypot(dx, dy) > MOVE_THRESHOLD_PX) activate(drag.id);
				if (!drag.active) return;
			}
			const overTile = document.elementFromPoint(event.clientX, event.clientY)?.closest('.ds-method-grid__btn[data-method-id]');
			if (overTile && overTile.dataset.methodId !== drag.id) {
				moveIdTo(drag.id, overTile.dataset.methodId);
				reflowTileOrder();
			}
		});

		const onPointerEnd = (event) => {
			if (!drag || drag.pointerId !== event.pointerId) return;
			endDrag();
		};
		tilesEl.addEventListener('pointerup', onPointerEnd);
		tilesEl.addEventListener('pointercancel', onPointerEnd);
	}
	initDragReorder();

	renderTiles();
	renderPopover();
	updateCreateButton();

	return {
		getTitle: () => state.title.trim(),
		/** Like getCards, minus the methods without a check (empty or invalid IBAN). */
		getReadyCards() {
			const ready = new Set(state.order.filter(isReady));
			return this.getCards().filter((_, i) => ready.has(state.order[i]));
		},
		getCards() {
			return state.order.map((id) => {
				const entry = findEntry(id);
				const preferred = state.preferred === id || undefined;
				if (entry.type === 'crypto') {
					return { method: 'crypto', value: entry.value, cryptoType: entry.label, preferred };
				}
				return {
					method: entry.type,
					value: entry.value,
					holder: entry.type === 'iban' ? entry.holder : undefined,
					name: isContactBased(entry.type) ? entry.name : undefined,
					label: entry.label,
					preferred,
				};
			});
		},
		/**
		 * Last check before Create/Save. Any invalid IBAN or PayPal/Revolut
		 * handle blocks it: the popover opens on the first offending one with
		 * the error shown and the field focused.
		 * @returns {boolean} whether the form can be submitted
		 */
		checkBeforeSubmit() {
			const bad = state.entries.find((e) =>
				e.type === 'iban' ? ibanProblem(lang, e.value) : handleProblem(lang, e.type, e.value),
			);
			if (!bad) return true;
			selected = bad.id;
			renderTiles();
			renderPopover();
			const input = root.querySelector(`#field-${bad.id}`);
			input?.focus();
			input?.scrollIntoView({ block: 'center' });
			return false;
		},
		setDisabled(value) {
			disabled = value;
			titleField.input.disabled = value;
			renderTiles();
			renderPopover();
			updateCreateButton();
		},
	};
}
