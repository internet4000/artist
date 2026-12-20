// The CMS preview: the site's own components, shown in Sveltia's preview pane with the entry being edited.
// <artist-view> is a custom element (light DOM, so the site's stylesheet applies), defined in the preview's
// frame; its `data` is a page's data, as the build would give it. The page around it (frame, menu,
// player bar) and the site's theme (background, icons, its CSS) are the same as on the site, in the language
// being edited. A site's own collections are shown by its theme's `previews` (src/theme.js).
/* global __ARTIST_PREVIEW__, CMS */
import { mount, unmount } from 'svelte';
import theme from 'virtual:artist-theme';
import { assets } from './paths.js';
import View from './View.svelte';
import { artistOf, eventOf, localize, mediumOf, offerOf, pageOf, personOf, projectOf, releaseOf, artworkOf } from '../content.js';

/** @typedef {import('../site.js').LayoutData & { texts: Record<string, { intro: string, description: string }>, home: any, kinds: import('../config.js').OfferKind[] }} Layout */
const layouts = /** @type {Record<string, Layout>} */ (__ARTIST_PREVIEW__);
const locales = Object.keys(layouts);

/** @param {Window & typeof globalThis} win */
function define(win) {
	if (win.customElements.get('artist-view')) return;
	win.customElements.define(
		'artist-view',
		class extends win.HTMLElement {
			/** @type {Record<string, any> | null} */
			#app = null;
			/** @type {{ data: any, theme: typeof theme }} */
			#props = $state({ data: null, theme });
			set data(/** @type {any} */ value) {
				this.#props.data = value;
				this.#app ??= mount(View, { target: this, props: this.#props });
			}
			connectedCallback() {
				// Links lead out of the preview: they stay put.
				this.addEventListener('click', (e) => {
					if (/** @type {Element} */ (e.target).closest('a')) e.preventDefault();
				});
			}
			disconnectedCallback() {
				if (this.#app) unmount(this.#app);
				this.#app = null;
			}
		},
	);
}

/**
 * The language being edited, and the entry's fields in it as the site reads them. Sveltia gives the fields
 * of the language in its editor's tab, and the other languages under `i18n`: the one missing there is this
 * one; its untranslated fields come from the default language, as on the site (localize).
 * @param {any} entry
 */
function read(entry) {
	const all = entry.toJS?.() ?? {};
	const others = Object.keys(all.i18n ?? {});
	const locale = locales.find((l) => !others.includes(l)) ?? locales[0];
	const file = { ...Object.fromEntries(others.map((l) => [l, all.i18n[l]?.data ?? {}])), [locale]: all.data ?? {} };
	return { locale, fields: others.length ? localize(file, locale, locales[0]) : (all.data ?? {}), slug: entry.get('slug') || 'new' };
}

/** @typedef {(slug: string, fields: any, layout: Layout) => Record<string, any>} ToPage */
/** What each collection's entry looks like on the site. */
const pages = /** @type {Record<string, ToPage>} */ ({
	records: (slug, fields, layout) => {
		const release = releaseOf(slug, fields);
		return { view: 'release', path: `${layout.paths.music}/${release.slug}`, text: layout.texts.music, release, others: [] };
	},
	events: (slug, fields, layout) => ({ view: 'dates', path: layout.paths.dates, text: layout.texts.dates, events: [eventOf(slug, fields)], pages: [] }),
	artworks: (slug, fields, layout) => ({ view: 'artwork', path: `${layout.paths.works}/${slug}`, text: layout.texts.works, work: artworkOf(slug, fields), others: [], by: [] }),
	projects: (slug, fields, layout) => ({ view: 'project', path: `${layout.paths.projects}/${slug}`, text: layout.texts.projects, project: projectOf(slug, fields), musicians: [], works: [], groups: [], media: [], events: [] }),
	people: (slug, fields, layout) => ({ view: 'musician', path: `${layout.paths.musicians}/${slug}`, text: layout.texts.musicians, musician: personOf(slug, fields), projects: [] }),
	media: (slug, fields, layout) => ({ view: 'music', path: layout.paths.music, text: layout.texts.music, groups: [], media: [mediumOf(slug, fields)] }),
	// An offer: its poster, as on its page (its dates are entries of their own).
	offers: (slug, fields, layout) => {
		const offer = offerOf(slug, fields, layout.kinds ?? []);
		return { view: 'offer', path: offer.page, text: { intro: '', description: '' }, offers: [{ ...offer, dates: [], who: [] }] };
	},
	pages: (slug, fields) => ({ view: 'page', path: slug, text: { intro: '', description: '' }, page: pageOf(slug, fields) }),
	site: (slug, fields, layout) => ({ ...layout.home, artist: artistOf(fields) }),
	// A site's own collections: its component, in the frame, given the entry's fields (theme.previews).
	...Object.fromEntries(
		Object.keys(theme.previews ?? {}).map((name) => [name, (/** @type {string} */ slug, /** @type {any} */ fields) => ({ view: 'own', own: name, path: '', text: { intro: '', description: '' }, slug, fields })]),
	),
});

const h = /** @type {any} */ (window).h;
for (const [name, toPage] of Object.entries(pages)) {
	/** @param {{ entry: any, getAsset: (src: string) => { url?: string } | undefined }} props */
	const Preview = ({ entry, getAsset }) =>
		h('artist-view', {
			ref: (/** @type {any} */ el) => {
				if (!el) return;
				define(el.ownerDocument.defaultView);
				assets.find = (src) => {
					const url = getAsset(src)?.url;
					return url && url !== src ? url : undefined;
				};
				const { locale, fields, slug } = read(entry);
				const layout = layouts[locale];
				const page = toPage(slug, fields, layout);
				el.data = { ...layout, ...page, ...(page.artist ? { artist: page.artist } : {}) };
			},
		});
	CMS.registerPreviewTemplate(name, Preview);
}
// Beside this file (a variable, so the bundler leaves the address alone).
const css = 'preview.css';
CMS.registerPreviewStyle(new URL(css, import.meta.url).href);
