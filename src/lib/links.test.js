import { expect, test, vi } from 'vitest';

vi.mock('$app/paths', () => ({ asset: (/** @type {string} */ p) => p, resolve: (/** @type {string} */ p) => p }));
const { longDate } = await import('./links.js');

test('a record known by its year or its month is written so, without a day', () => {
	expect(longDate('2013', 'en-GB')).toBe('2013');
	expect(longDate('2013-03', 'en-GB')).toBe('March 2013');
	expect(longDate('2013-03-16', 'en-GB')).toBe('16 March 2013');
	expect(longDate('', 'en-GB')).toBe('');
});
