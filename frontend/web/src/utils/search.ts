/**
 * Keeps only unaccented lowercase letters and digits, so "xbacon", "X bacon"
 * and "x-bácon" all find "X-Bacon". Same rule as the backend's NormalizeSearch.
 */
export const normalizeSearch = (text: string) =>
	text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.replace(/[^a-z0-9]/g, '');

/** True when `text` contains `term` under normalizeSearch. Empty terms match. */
export const matchesSearch = (text: string, term: string) =>
	normalizeSearch(text).includes(normalizeSearch(term));
