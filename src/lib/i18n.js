// Interface text: the package's own words in each language it knows, then the site's changes
// (src/content/settings/ui.json, « Interface » in the CMS). A language the package doesn't know
// starts from English until the site translates it.
import en from './messages/en.json' with { type: 'json' };
import es from './messages/es.json' with { type: 'json' };
import fr from './messages/fr.json' with { type: 'json' };
import de from './messages/de.json' with { type: 'json' };
import ro from './messages/ro.json' with { type: 'json' };

/** @typedef {keyof typeof en} Key */
/** @typedef {Record<Key, string>} Messages */

/** @type {Record<string, Messages>} */
export const builtIn = { en, es, fr, de, ro };

/** Language names, each in its own language. */
/** @type {Record<string, string>} */
export const languageNames = { en: 'English', es: 'Español', fr: 'Français', de: 'Deutsch', it: 'Italiano', pt: 'Português', nl: 'Nederlands', ro: 'Română' };

/** The words for one language: the package's, with the site's own on top. */
export function messages(/** @type {string} */ locale, /** @type {Partial<Messages>} */ overrides = {}) {
	const own = Object.fromEntries(Object.entries(overrides).filter(([, v]) => typeof v === 'string' && v.trim()));
	return /** @type {Messages} */ ({ ...en, ...builtIn[locale], ...own });
}

/** A message with its {placeholders} filled. */
export const fill = (/** @type {string} */ text, /** @type {Record<string, string | number>} */ vars = {}) => text.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? String(vars[k]) : all));

/** The keys, for the CMS. */
export const keys = /** @type {Key[]} */ (Object.keys(en));
