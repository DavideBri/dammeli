import { test } from 'node:test';
import assert from 'node:assert/strict';
import { relativeSavedDate } from '../src/scripts/your-pages.mjs';

const NOW = new Date(2026, 11, 9, 15, 0).getTime();

test('relativeSavedDate: today, yesterday, days ago', () => {
	assert.equal(relativeSavedDate(new Date(2026, 11, 9, 1, 0).getTime(), 'it', NOW), 'oggi');
	assert.equal(relativeSavedDate(new Date(2026, 11, 8, 23, 0).getTime(), 'it', NOW), 'ieri');
	assert.equal(relativeSavedDate(new Date(2026, 11, 6, 12, 0).getTime(), 'en', NOW), '3 days ago');
});

test('relativeSavedDate: a plain date past a month, nothing for the future', () => {
	assert.match(relativeSavedDate(new Date(2026, 5, 1).getTime(), 'en', NOW), /2026/);
	assert.equal(relativeSavedDate(NOW + 3 * 864e5, 'it', NOW), null);
});
