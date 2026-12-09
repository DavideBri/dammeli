import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createLocalPagesStore } from '../src/lib/local-pages.mjs';

/** Minimal Storage-like fake, enough for localStorage.getItem/setItem. */
function fakeStorage() {
	const map = new Map();
	return {
		getItem: (key) => (map.has(key) ? map.get(key) : null),
		setItem: (key, value) => {
			map.set(key, value);
		},
	};
}

test('save then list: round trips', () => {
	const store = createLocalPagesStore(fakeStorage());
	store.save({ id: 'aa', editLink: 'https://damme.li/#1mAAAA' });
	store.save({ id: 'bb', editLink: 'https://damme.li/#1mBBBB' });

	assert.deepEqual(store.list(), [
		{ id: 'aa', editLink: 'https://damme.li/#1mAAAA' },
		{ id: 'bb', editLink: 'https://damme.li/#1mBBBB' },
	]);
});

test('save with an existing id replaces it instead of duplicating', () => {
	const store = createLocalPagesStore(fakeStorage());
	store.save({ id: 'aa', editLink: 'https://damme.li/#1mOLD' });
	store.save({ id: 'aa', editLink: 'https://damme.li/#1mNEW' });

	assert.deepEqual(store.list(), [{ id: 'aa', editLink: 'https://damme.li/#1mNEW' }]);
});

test('remove: drops just that id', () => {
	const store = createLocalPagesStore(fakeStorage());
	store.save({ id: 'aa', editLink: 'https://damme.li/#1mAAAA' });
	store.save({ id: 'bb', editLink: 'https://damme.li/#1mBBBB' });
	store.remove('aa');

	assert.deepEqual(store.list(), [{ id: 'bb', editLink: 'https://damme.li/#1mBBBB' }]);
});

test('list on an empty store returns an empty array', () => {
	const store = createLocalPagesStore(fakeStorage());
	assert.deepEqual(store.list(), []);
});

test('corrupt stored JSON is treated as empty rather than throwing', () => {
	const storage = fakeStorage();
	storage.setItem('dammeli:pages', 'not json');
	const store = createLocalPagesStore(storage);

	assert.deepEqual(store.list(), []);
});

test('a storage that throws on write does not break save()', () => {
	const storage = {
		getItem: () => null,
		setItem: () => {
			throw new Error('quota exceeded');
		},
	};
	const store = createLocalPagesStore(storage);
	assert.doesNotThrow(() => store.save({ id: 'aa', editLink: 'https://damme.li/#1mAAAA' }));
});

test('save reports whether it was written', () => {
	assert.equal(createLocalPagesStore(fakeStorage()).save({ id: 'aa', editLink: 'https://damme.li/#1mA' }), true);
	const broken = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
	assert.equal(createLocalPagesStore(broken).save({ id: 'aa', editLink: 'https://damme.li/#1mA' }), false);
});

test('save refuses anything that is not an edit link', () => {
	const store = createLocalPagesStore(fakeStorage());
	assert.equal(store.save({ id: 'aa', editLink: 'https://damme.li/' }), false);
	assert.equal(store.save({ id: 'aa', editLink: 'https://damme.li/#1rA' }), false);
	assert.deepEqual(store.list(), []);
});

test('recent: newest savedAt first, undated pages last in reverse stored order', () => {
	const store = createLocalPagesStore(fakeStorage());
	store.save({ id: 'old', editLink: '#1ma' });
	store.save({ id: 'b', editLink: '#1mb', savedAt: 100 });
	store.save({ id: 'c', editLink: '#1mc', savedAt: 300 });
	store.save({ id: 'd', editLink: '#1md', savedAt: 200 });
	assert.deepEqual(store.recent().map((p) => p.id), ['c', 'd', 'b', 'old']);
});

test('get and findByReadFragment', () => {
	const store = createLocalPagesStore(fakeStorage());
	store.save({ id: 'aa', editLink: 'https://damme.li/#1mA', readLink: 'https://damme.li/#1rA' });
	assert.equal(store.get('aa').id, 'aa');
	assert.equal(store.get('zz'), null);
	assert.equal(store.findByReadFragment('#1rA').id, 'aa');
	assert.equal(store.findByReadFragment('#1rB'), null);
	assert.equal(store.findByReadFragment(''), null);
});
