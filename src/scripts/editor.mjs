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
	const state = {
		title: prefill?.title ?? '',
		values: { satispay: '', revolut: '', paypal: '', iban: '' },
		holder: '',
		/** Contact-based methods' name field (src/lib/contact-methods.mjs),
		 * keyed by method id — same idea as `holder`, but generic to any
		 * number of such methods instead of being IBAN-only. */
		names: Object.fromEntries(CONTACT_BASED_METHODS.map((m) => [m, ''])),
		/** @type {Array<{id: string, label: string, value: string}>} */
		custom: [],
		/** Every id (main + custom), in payload/display order. */
		order: [],
		/** The one id shown first on the public page, or null. */
		preferred: null,
	};
	let nextCustomId = 1;
	const seenMain = new Set();
	for (const entry of prefill?.methods ?? []) {
		if (ORDER.includes(entry.type)) {
			state.values[entry.type] = entry.value ?? '';
			if (entry.type === 'iban' && entry.holder) state.holder = entry.holder;
			if (isContactBased(entry.type) && entry.name) state.names[entry.type] = entry.name;
			state.order.push(entry.type);
			seenMain.add(entry.type);
			if (entry.preferred) state.preferred = entry.type;
		} else {
			const id = `c${nextCustomId++}`;
			state.custom.push({ id, label: entry.type ?? '', value: entry.value ?? '' });
			state.order.push(id);
			if (entry.preferred) state.preferred = id;
		}
	}
	for (const method of ORDER) {
		if (!seenMain.has(method)) state.order.push(method);
	}

	/** Selection: null, a main method name, or a custom entry's id. Closed
	 * by default — nothing is pre-selected, whether creating a new page or
	 * editing an existing one. */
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

	function findCustom(id) {
		return state.custom.find((entry) => entry.id === id);
	}
	function isCustomId(id) {
		return !ORDER.includes(id);
	}
	function isFilled(id) {
		return ORDER.includes(id) ? !!state.values[id].trim() : !!findCustom(id)?.value.trim();
	}
	/** Filled and valid: what earns the tile its check and a place in the preview. */
	function isReady(id) {
		return isFilled(id) && !(id === 'iban' && ibanProblem(lang, state.values.iban));
	}
	function tileLabel(id) {
		if (ORDER.includes(id)) return t(lang, `methods.${id}.label`);
		return findCustom(id)?.label.trim() || t(lang, 'methods.crypto.label');
	}
	/** A custom entry's tile shows its own label's initial once it has one. */
	function tileLetter(id) {
		return isCustomId(id) ? findCustom(id)?.label.trim() || null : null;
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

	/** The IBAN field and the holder field, while the IBAN popover is open. */
	let ibanFieldRef = null;
	let holderFieldRef = null;
	/** Soft warning under the holder field: the IBAN is there, the name
	 * isn't. Not blocking (some creators may not want it on the page), but
	 * without it the payer types the name from memory and the bank's
	 * Verification of Payee check may flag a mismatch (critique F17). */
	function refreshHolderWarning() {
		if (!holderFieldRef) return;
		const missing = !!state.values.iban.trim() && !ibanProblem(lang, state.values.iban) && !state.holder.trim();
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
			if (state.custom.length >= MAX_CUSTOM) return;
			const newId = `c${nextCustomId++}`;
			state.custom.push({ id: newId, label: '', value: '' });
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

	function buildTile(id) {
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
				type: isCustomId(id) ? 'crypto' : id,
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
		const full = state.custom.length >= MAX_CUSTOM;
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
			id: `field-${method}`,
			label: t(lang, `methods.${method}.fieldLabel`),
			placeholder: t(lang, `methods.${method}.placeholder`),
			mono: method === 'iban',
			inputMode: method === 'satispay' ? 'tel' : undefined,
			clearLabel: t(lang, 'editor.clearField'),
		};
	}

	function buildMainField(method) {
		const f = ui.field({ ...mainFieldConfig(method), value: state.values[method] });
		f.input.disabled = disabled;
		const refreshConfirm = () => {
			const value = state.values[method].trim();
			// No green "Ends with" on an IBAN that doesn't validate (yet): it
			// would read as approval. Clearing also drops a stale error while typing.
			const ok = value && !(method === 'iban' && ibanProblem(lang, value));
			f.setConfirmNode(ok ? ui.pasteConfirm(t(lang, 'editor.pasteConfirmPrefix'), confirmationSuffix(value)) : null);
		};
		// IBAN only: validated on blur (and when the popover opens on one
		// already typed), never while typing, so a half-entered number
		// doesn't shout at the user.
		const showIbanProblem = () => {
			const problem = ibanProblem(lang, state.values.iban);
			if (problem) f.setError(problem);
			return !!problem;
		};
		if (method === 'iban') ibanFieldRef = { field: f, showProblem: showIbanProblem };
		f.input.addEventListener('input', () => {
			state.values[method] = f.input.value;
			refreshConfirm();
			updateCreateButton();
			renderTilesInPlace();
			if (isContactBased(method)) refreshContactSuggestion();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = normalizeValue(method, f.input.value);
			state.values[method] = f.input.value;
			refreshConfirm();
			if (method === 'iban') {
				// No renderTilesInPlace() here: blur fires on the mousedown of
				// a tile tap, and replacing that tile would swallow the click.
				// The input handler already keeps the tile's check in sync.
				showIbanProblem();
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
		refreshConfirm();
		if (method === 'iban') showIbanProblem();
		return f.wrap;
	}

	function buildHolderField() {
		const f = ui.field({
			id: 'field-iban-holder',
			label: t(lang, 'methods.iban.holderLabel'),
			hint: t(lang, 'methods.iban.holderHint'),
			hintToggleLabel: t(lang, 'editor.hintToggle'),
			placeholder: t(lang, 'methods.iban.holderPlaceholder'),
			value: state.holder,
			clearLabel: t(lang, 'editor.clearField'),
		});
		f.input.disabled = disabled;
		holderFieldRef = f;
		f.input.addEventListener('input', () => {
			state.holder = f.input.value;
			if (state.holder.trim()) refreshHolderWarning();
			notifyChange();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = f.input.value.trim();
			state.holder = f.input.value;
			refreshHolderWarning();
		});
		refreshHolderWarning();
		return f.wrap;
	}

	function buildContactNameField(method) {
		const f = ui.field({
			id: `field-${method}-name`,
			label: t(lang, 'contact.nameFieldLabel'),
			hint: t(lang, 'contact.nameFieldHint'),
			hintToggleLabel: t(lang, 'editor.hintToggle'),
			placeholder: t(lang, 'contact.nameFieldPlaceholder'),
			value: state.names[method],
			clearLabel: t(lang, 'editor.clearField'),
		});
		f.input.disabled = disabled;
		f.input.addEventListener('input', () => {
			state.names[method] = f.input.value;
			notifyChange();
		});
		f.input.addEventListener('blur', () => {
			f.input.value = f.input.value.trim();
			state.names[method] = f.input.value;
		});
		return f.wrap;
	}

	/** Another already-filled contact-based method's phone+name, if any —
	 * offered as a one-click "reuse this" chip instead of retyping the same
	 * contact twice (src/lib/contact-methods.mjs: Satispay today, any
	 * future method added to that list for free). Only while `method`
	 * itself is still empty — once it has its own value, there's nothing
	 * left to suggest a replacement for. */
	function contactSuggestionSource(method) {
		if (state.values[method].trim()) return null;
		for (const other of CONTACT_BASED_METHODS) {
			if (other === method) continue;
			const value = state.values[other]?.trim();
			const name = state.names[other]?.trim();
			if (value && name) return { value, name };
		}
		return null;
	}

	function buildCustomFields(id) {
		const wrap = document.createDocumentFragment();
		const entry = findCustom(id);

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

		const removeBtn = ui.button({
			variant: 'ghost',
			size: 'sm',
			iconName: 'trash',
			text: t(lang, 'editor.removeMethod'),
			onClick: () => {
				state.custom = state.custom.filter((e) => e.id !== id);
				state.order = state.order.filter((orderId) => orderId !== id);
				if (state.preferred === id) state.preferred = null;
				selected = null;
				renderTiles();
				renderPopover();
				updateCreateButton();
			},
		});
		removeBtn.disabled = disabled;
		wrap.appendChild(removeBtn);

		return wrap;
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
	let popoverTitleEl = null;
	function refreshFilledDependents() {
		if (!selected) return;
		if (preferredSlot) {
			preferredSlot.replaceChildren();
			if (isFilled(selected)) preferredSlot.appendChild(buildPreferredStar(selected));
		}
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
					state.values[selected] = suggestion.value;
					state.names[selected] = suggestion.name;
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
		popoverTitleEl = null;
		arrowEl = null;
		ibanFieldRef = null;
		holderFieldRef = null;
		setBarDocked(!selected);
		if (!selected) return;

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
		titleGroup.appendChild(
			ui.methodTile({ type: isCustomId(selected) ? 'crypto' : selected, size: 32, letter: tileLetter(selected) }),
		);
		const titleSpan = document.createElement('span');
		titleSpan.className = 'ds-method-grid__popover-title';
		titleSpan.textContent = tileLabel(selected);
		popoverTitleEl = titleSpan;
		titleGroup.appendChild(titleSpan);
		preferredSlot = document.createElement('span');
		preferredSlot.className = 'ds-method-grid__popover-preferred';
		head.append(titleGroup, preferredSlot);
		pop.appendChild(head);

		if (isCustomId(selected)) {
			pop.appendChild(buildCustomFields(selected));
			const hint = document.createElement('p');
			hint.className = 'ds-method-grid__popover-hint';
			hint.textContent = t(lang, 'methods.crypto.hint');
			pop.appendChild(hint);
		} else {
			pop.appendChild(buildMainField(selected));
			if (selected === 'iban') {
				pop.appendChild(buildHolderField());
			} else if (isContactBased(selected)) {
				suggestionSlot = document.createElement('div');
				pop.appendChild(suggestionSlot);
				refreshContactSuggestion();
				pop.appendChild(buildContactNameField(selected));
			}
			const hint = document.createElement('p');
			hint.className = 'ds-method-grid__popover-hint';
			hint.textContent = t(lang, `methods.${selected}.hint`);
			pop.appendChild(hint);
			// "IBAN" over "IBAN": a field label equal to the head says it
			// twice. It stays for screen readers, hidden on screen.
			const mainLabel = pop.querySelector(`label[for="field-${selected}"]`);
			if (mainLabel && mainLabel.textContent.trim() === titleSpan.textContent.trim()) {
				mainLabel.classList.add('ds-sr-only');
			}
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
				const preferred = state.preferred === id || undefined;
				if (ORDER.includes(id)) {
					return {
						method: id,
						value: state.values[id],
						holder: id === 'iban' ? state.holder : undefined,
						name: isContactBased(id) ? state.names[id] : undefined,
						preferred,
					};
				}
				const entry = findCustom(id);
				return { method: 'crypto', value: entry?.value ?? '', cryptoType: entry?.label ?? '', preferred };
			});
		},
		/**
		 * Last check before Create/Save. An invalid IBAN blocks it: the
		 * popover opens on IBAN with the error shown and the field focused.
		 * @returns {boolean} whether the form can be submitted
		 */
		checkBeforeSubmit() {
			if (!ibanProblem(lang, state.values.iban)) return true;
			selected = 'iban';
			renderTiles();
			renderPopover();
			const input = root.querySelector('#field-iban');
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
