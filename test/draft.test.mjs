import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createDraftStore } from '../src/lib/draft.mjs';
import { validateIban } from '../src/lib/normalize.mjs';

function memoryStorage() {
	const m = new Map();
	return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('draft: round-trips a payload', () => {
	const store = createDraftStore(memoryStorage());
	const payload = { v: 1, title: 'Cena', methods: [{ type: 'revolut', value: 'bruno' }] };
	store.save(payload);
	assert.deepEqual(store.load(), payload);
	store.clear();
	assert.equal(store.load(), null);
});

test('draft: an empty form is not a draft', () => {
	const storage = memoryStorage();
	const store = createDraftStore(storage);
	store.save({ v: 1, title: 'x', methods: [] });
	store.save({ v: 1, methods: [] });
	assert.equal(store.load(), null);
});

test('draft: broken or unavailable storage never throws', () => {
	const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('x'); } };
	const store = createDraftStore(broken);
	assert.equal(store.load(), null);
	store.save({ methods: [{ type: 'iban', value: 'x' }] });
	store.clear();
	const garbage = memoryStorage();
	garbage.setItem('dammeli:draft', '{not json');
	assert.equal(createDraftStore(garbage).load(), null);
	assert.equal(createDraftStore(undefined).load(), null);
});

test('validateIban: valid IBANs from several countries', () => {
	for (const iban of ['IT60X0542811101000000123456', 'DE89370400440532013000', 'ES9121000418450200051332', 'GB82WEST12345698765432', 'LT121000011101001000', 'NL91ABNA0417164300', 'FR1420041010050500013M02606']) {
		assert.deepEqual(validateIban(iban), { ok: true }, iban);
	}
});

test('validateIban: one wrong or swapped digit fails the checksum', () => {
	assert.equal(validateIban('IT60X0542811101000000123457').reason, 'checksum');
	assert.equal(validateIban('IT60X0542811101000000124356').reason, 'checksum');
	assert.equal(validateIban('DE89370400440532013001').reason, 'checksum');
});

test('validateIban: wrong length for a known country', () => {
	assert.deepEqual(validateIban('IT60X054281110100000012345'), { ok: false, reason: 'length', country: 'IT', expected: 27, actual: 26 });
});

test('validateIban: not shaped like an IBAN at all', () => {
	assert.equal(validateIban('').reason, 'format');
	assert.equal(validateIban('12345678901234567').reason, 'format');
	assert.equal(validateIban('IT6').reason, 'format');
	assert.equal(validateIban('ITXX0542811101000000123456').reason, 'format');
});

test('validateIban: an unlisted country still gets the checksum', () => {
	// Saudi Arabia (not in the SEPA table), real example IBAN.
	assert.deepEqual(validateIban('SA0380000000608010167519'), { ok: true });
	assert.equal(validateIban('SA0380000000608010167518').reason, 'checksum');
});
