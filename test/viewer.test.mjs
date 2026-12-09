import { test } from 'node:test';
import assert from 'node:assert/strict';

import { methodLabel, buildDirectLink, groupIban, isInfoOnly, viewerErrorKind } from '../src/scripts/viewer.mjs';

test('methodLabel: known types get a proper display name', () => {
	assert.equal(methodLabel('satispay'), 'Satispay');
	assert.equal(methodLabel('revolut'), 'Revolut');
	assert.equal(methodLabel('paypal'), 'PayPal');
	assert.equal(methodLabel('iban'), 'IBAN');
	assert.equal(methodLabel('bitcoin'), 'Bitcoin');
});

test('methodLabel: an unknown type falls back to itself rather than crashing', () => {
	assert.equal(methodLabel('lightning'), 'lightning');
});

test('buildDirectLink: paypal.me, well-established format', () => {
	assert.equal(buildDirectLink({ type: 'paypal', value: 'brunoxyz' }), 'https://paypal.me/brunoxyz');
});

test('buildDirectLink: bitcoin URI (BIP21)', () => {
	assert.equal(buildDirectLink({ type: 'bitcoin', value: 'bc1qxyz' }), 'bitcoin:bc1qxyz');
});

test('buildDirectLink: revolut.me, Revolut\'s own public profile-link format', () => {
	assert.equal(buildDirectLink({ type: 'revolut', value: 'brunoxyz' }), 'https://revolut.me/brunoxyz');
});

test('buildDirectLink: a leading @ on a revolut tag is stripped, same as paypal expects a bare handle', () => {
	assert.equal(buildDirectLink({ type: 'revolut', value: '@brunoxyz' }), 'https://revolut.me/brunoxyz');
});

test('buildDirectLink: no confident link format for satispay/iban', () => {
	assert.equal(buildDirectLink({ type: 'satispay', value: 'brunoxyz' }), null);
	assert.equal(buildDirectLink({ type: 'iban', value: 'IT60X0542811101000000123456' }), null);
});

test('groupIban: groups of 4 for display, last group may be shorter', () => {
	assert.equal(groupIban('IT60X0542811101000000123456'), 'IT60 X054 2811 1010 0000 0123 456');
	assert.equal(groupIban('DE89370400440532013000'), 'DE89 3704 0044 0532 0130 00');
	assert.equal(groupIban('ES9121000418450200051332'), 'ES91 2100 0418 4502 0005 1332');
});

test('groupIban: already-spaced input is regrouped, not double-spaced', () => {
	assert.equal(groupIban('IT60 X054 2811 1010 0000 0123 456'), 'IT60 X054 2811 1010 0000 0123 456');
});

test('isInfoOnly: a sentence with no digits has nothing to copy', () => {
	assert.equal(isInfoOnly({ type: 'Contanti', value: 'alla prossima cena' }), true);
});

test('isInfoOnly: identifiers stay copyable', () => {
	assert.equal(isInfoOnly({ type: 'Bitcoin', value: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' }), false);
	assert.equal(isInfoOnly({ type: 'Wise', value: 'brunorossi' }), false);
	assert.equal(isInfoOnly({ type: 'PostePay', value: '+39 340 118 4417' }), false);
	assert.equal(isInfoOnly({ type: 'Hype', value: 'IT60 X054 2811 1010' }), false);
	assert.equal(isInfoOnly({ type: 'revolut', value: 'bruno rossi' }), false, 'known types never');
});

test('viewerErrorKind: unparseable fragment is a truncated link', () => {
	assert.equal(viewerErrorKind(new Error('bad'), { stage: 'link', online: true }), 'link');
});

test('viewerErrorKind: offline, fetch TypeError, 5xx and 429 are retryable network errors', () => {
	assert.equal(viewerErrorKind(new Error('x'), { online: false }), 'network');
	assert.equal(viewerErrorKind(new TypeError('Failed to fetch'), { online: true }), 'network');
	assert.equal(viewerErrorKind(Object.assign(new Error('x'), { status: 503 }), { online: true }), 'network');
	assert.equal(viewerErrorKind(Object.assign(new Error('x'), { status: 429 }), { online: true }), 'network');
});

test('viewerErrorKind: 404 and decrypt failures are "not found"', () => {
	assert.equal(viewerErrorKind(Object.assign(new Error('not_found'), { status: 404 }), { online: true }), 'notFound');
	assert.equal(viewerErrorKind(new DOMException('', 'OperationError'), { online: true }), 'notFound');
});
