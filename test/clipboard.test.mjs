import { test } from 'node:test';
import assert from 'node:assert/strict';

import { copyText } from '../src/lib/clipboard.mjs';
import { isIOS } from '../src/lib/contact-methods.mjs';

function fakeDoc({ execResult = true, execThrows = false } = {}) {
	const appended = [];
	const doc = {
		body: { appendChild: (el) => appended.push(el) },
		createElement: () => ({
			value: '',
			setAttribute() {},
			select() {},
			setSelectionRange() {},
			remove() {
				appended.splice(appended.indexOf(this), 1);
			},
		}),
		execCommand: () => {
			if (execThrows) throw new Error('nope');
			return execResult;
		},
	};
	return { doc, appended };
}

test('copyText: uses the async clipboard when it works', async () => {
	let written;
	const nav = { clipboard: { writeText: async (v) => (written = v) } };
	assert.equal(await copyText('IT60', { nav, doc: fakeDoc().doc }), true);
	assert.equal(written, 'IT60');
});

test('copyText: falls back to execCommand when the clipboard is refused', async () => {
	const nav = { clipboard: { writeText: async () => Promise.reject(new Error('denied')) } };
	const { doc, appended } = fakeDoc();
	assert.equal(await copyText('IT60', { nav, doc }), true);
	assert.equal(appended.length, 0, 'the temporary textarea is removed');
});

test('copyText: reports failure instead of throwing when everything fails', async () => {
	const nav = { clipboard: { writeText: async () => Promise.reject(new Error('denied')) } };
	assert.equal(await copyText('x', { nav, doc: fakeDoc({ execResult: false }).doc }), false);
	assert.equal(await copyText('x', { nav, doc: fakeDoc({ execThrows: true }).doc }), false);
	assert.equal(await copyText('x', { nav: {}, doc: undefined }), false);
});

test('isIOS: iPhone and iPadOS yes, Android and desktop no', () => {
	assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }), true);
	assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5 }), true);
	assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 0 }), false);
	assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)' }), false);
	assert.equal(isIOS(undefined), false);
});
