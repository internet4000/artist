import { expect, test, vi } from 'vitest';

vi.mock('$app/paths', () => ({ asset: (/** @type {string} */ p) => p, resolve: (/** @type {string} */ p) => p }));
const { longDate, dateRange } = await import('./links.js');

test('a record known by its year or its month is written so, without a day', () => {
	expect(longDate('2013', 'en-GB')).toBe('2013');
	expect(longDate('2013-03', 'en-GB')).toBe('March 2013');
	expect(longDate('2013-03-16', 'en-GB')).toBe('16 March 2013');
	expect(longDate('', 'en-GB')).toBe('');
});

test('a date that lasts is written as one span, as the language writes it', () => {
	const plain = (/** @type {string} */ s) => s.replace(/\s/g, ' '); // Intl puts thin spaces around the dash.
	expect(plain(dateRange('2026-12-01', '2027-01-15', 'en-GB'))).toBe('1 December 2026 – 15 January 2027');
	expect(plain(dateRange('2026-03-03', '2026-03-09', 'en-GB'))).toBe('3 – 9 March 2026');
	expect(plain(dateRange('2026-03-03', '2026-03-09', 'de'))).toBe('3.–9. März 2026');
});
