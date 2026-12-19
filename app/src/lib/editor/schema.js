// The record types (lexicons/), as the editor's forms read them: each field's kind, label and hint come from there.
import { Lexicons } from '@atproto/lexicon';
import { NS } from '@internet4000/artist/atproto';

/** @typedef {Record<string, any>} Schema */
const files = import.meta.glob('../../../../lexicons/*.json', { eager: true, import: 'default' });
export const lexicons = /** @type {Schema[]} */ (Object.values(files));
const checker = new Lexicons();
for (const l of lexicons) checker.add(/** @type {any} */ (l));

/** A record type's lexicon, by its short name: `work` → com.internet4000.artist.work. */
export const lexiconOf = (/** @type {string} */ type) => /** @type {Schema} */ (lexicons.find((l) => l.id === `${NS}.${type}`));

/** What a `ref` points to, inside the type's lexicon: `#section`, or as the checker rewrites it once loaded,
 * `lex:com.internet4000.artist.profile#section`. */
export const refOf = (/** @type {Schema} */ lexicon, /** @type {string} */ ref) => {
	const [id, name] = ref.replace(/^lex:/, '').split('#');
	return !id || id === lexicon.id ? lexicon.defs[name || 'main'] : undefined;
};

/** The fields of a record type, in their order. */
export const fieldsOf = (/** @type {string} */ type) => lexiconOf(type).defs.main.record;

/** A field's name in words: `searchTitle` → Search title. */
export const label = (/** @type {string} */ name) => {
	const words = name.replace(/([A-Z])/g, ' $1').toLowerCase();
	return words.charAt(0).toUpperCase() + words.slice(1);
};

/** Whether a text field deserves several lines. */
export const long = (/** @type {Schema} */ s) => (s.maxGraphemes ?? 0) >= 1000 || /markdown/i.test(s.description ?? '');

/** A record without its empty fields: nothing is saved that says nothing. @returns {any} */
export function clean(/** @type {any} */ value) {
	if (Array.isArray(value)) {
		/** @type {any[]} */
		const items = value.map(clean).filter((v) => v !== undefined);
		return items.length ? items : undefined;
	}
	if (value && typeof value === 'object' && value.constructor === Object) {
		/** @type {[string, any][]} */
		const entries = Object.entries(value).map(([k, v]) => /** @type {[string, any]} */ ([k, clean(v)])).filter(([, v]) => v !== undefined);
		return entries.length ? Object.fromEntries(entries) : undefined;
	}
	if (value === '' || value === null || value === undefined || Number.isNaN(value)) return undefined;
	return value;
}

/** What's wrong with a record, in words, or '' when it's right. */
export function problem(/** @type {string} */ type, /** @type {Schema} */ record) {
	try {
		checker.assertValidRecord(`${NS}.${type}`, record);
		return '';
	} catch (e) {
		return /** @type {Error} */ (e).message.replace(/^Record\//, '').replace(/^Record /, '');
	}
}

/** A key from a title: `Décrire / Ça va?` → decrire-ca-va. */
export const slug = (/** @type {string} */ title) =>
	title
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
		.slice(0, 80);
