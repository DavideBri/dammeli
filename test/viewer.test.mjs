import { test } from 'node:test';
import assert from 'node:assert/strict';

import { methodLabel, buildDirectLink, groupIban } from '../src/scripts/viewer.mjs';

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
