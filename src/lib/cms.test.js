import { describe, expect, it } from 'vitest';
import { CMS_LOCALES, cmsConfig, cmsPage } from './cms.js';
import { defineArtist } from './config.js';
import { messages } from './i18n.js';

const SECTIONS = /** @type {const} */ ([[], ['music'], ['works'], ['projects', 'music'], ['projects', 'works'], ['musicians', 'music'], ['music', 'dates', 'press'], ['works', 'dates'], ['projects', 'musicians', 'music', 'dates', 'press', 'works']]);
const config = (/** @type {any} */ sections, /** @type {string[]} */ locales = ['en'], /** @type {string | undefined} */ locale = undefined) =>
	defineArtist({ url: 'https://a.example', locales, sections, cms: { repo: 'a/a', ...(locale ? { locale } : {}) }, ...(sections.includes('dates') ? { offers: { concert: 'live' } } : {}) });

/** Every label, hint, description and pattern message of a CMS config. */
const texts = (/** @type {unknown} */ value, /** @type {string[]} */ out = []) => {
	if (Array.isArray(value)) value.forEach((v) => texts(v, out));
	else if (value && typeof value === 'object')
		for (const [key, v] of Object.entries(value)) {
			if (['label', 'label_singular', 'hint', 'description'].includes(key) && typeof v === 'string') out.push(v);
			else if (key === 'pattern' && Array.isArray(v)) out.push(v[1]);
			else texts(v, out);
		}
	return out;
};

describe('the CMS’s language', () => {
	it('is English for a site in English, whatever else it speaks', () => {
		expect(cmsConfig(config(['music'], ['en', 'fr'])).collections[0].label).toBe('Records');
	});
	it('is the site’s first language when the CMS speaks it, or the one the config says', () => {
		expect(cmsConfig(config(['music'], ['fr'])).collections[0].label).toBe('Disques');
		expect(cmsConfig(config(['music'], ['ko', 'en'])).collections[0].label).toBe('Records');
		expect(cmsConfig(config(['music'], ['en'], 'de')).collections[0].label).toBe('Veröffentlichungen');
		expect(cmsPage(config([], ['fr']))).toContain('<html lang="fr">');
	});
	it('loads the site’s own widgets, when it has some', () => {
		expect(cmsPage(defineArtist({ url: 'https://a.example', cms: { repo: 'a/a', widgets: 'venue.js' } }))).toContain('(await import("./venue.js")).default(CMS);');
		expect(cmsPage(config([]))).not.toContain('import("./');
	});
	it('says everything in each of its languages: no English left but the words that are the same', () => {
		const english = new Set(SECTIONS.flatMap((s) => texts(cmsConfig(config(s)))));
		for (const lang of CMS_LOCALES.filter((l) => l !== 'en')) {
			const same = new Set(Object.values(messages(lang)));
			const left = new Set(SECTIONS.flatMap((s) => texts(cmsConfig(config(s, [lang])))).filter((t) => english.has(t) && !same.has(t)));
			// Words that are the same in both (Date, Article…) are written in the translation as they are.
			expect([...left].filter((t) => !isTranslated(lang, t)), lang).toEqual([]);
		}
	});
});

import fr from './messages/cms/fr.json' with { type: 'json' };
import de from './messages/cms/de.json' with { type: 'json' };
import es from './messages/cms/es.json' with { type: 'json' };
const isTranslated = (/** @type {string} */ lang, /** @type {string} */ text) => text in /** @type {Record<string, Record<string, string>>} */ ({ fr, de, es })[lang];
