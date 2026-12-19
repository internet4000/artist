// The CMS preview: the site's own components, shown in Sveltia's preview pane with the entry being edited.
// <artist-view> is a custom element (light DOM, so the site's stylesheet applies), defined in the preview's
// frame; its `data` is a page's data, as the build would give it. The page around it (frame, menu,
// player bar) and the site's theme (background, icons, its CSS) are the same as on the site.
/* global __ARTIST_PREVIEW__, CMS */
import { mount, unmount } from 'svelte';
import theme from 'virtual:artist-theme';
import { assets } from './paths.js';
import View from './View.svelte';
import { artistOf, eventOf, mediumOf, pageOf, personOf, projectOf, releaseOf, artworkOf } from '../content.js';

/** @typedef {import('../site.js').LayoutData & { texts: Record<string, { intro: string, description: string }>, home: any }} Layout */
const layouts = /** @type {Record<string, Layout>} */ (__ARTIST_PREVIEW__);
const locale = Object.keys(layouts)[0];
const layout = layouts[locale];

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

/** An entry's fields, as plain data. */
const fieldsOf = (/** @type {any} */ entry) => entry.getIn(['data'])?.toJS?.() ?? {};
const slugOf = (/** @type {any} */ entry) => entry.get('slug') || 'new';

/** What each collection's entry looks like on the site. */
const pages = {
	records: (/** @type {any} */ entry) => {
		const release = releaseOf(slugOf(entry), fieldsOf(entry));
		return { view: 'release', path: `${layout.paths.music}/${release.slug}`, text: layout.texts.music, release, others: [] };
	},
	events: (/** @type {any} */ entry) => {
		const event = eventOf(slugOf(entry), fieldsOf(entry));
		return { view: 'dates', path: layout.paths.dates, text: layout.texts.dates, events: [event], pages: [] };
	},
	artworks: (/** @type {any} */ entry) => ({ view: 'artwork', path: `${layout.paths.works}/${slugOf(entry)}`, text: layout.texts.works, work: artworkOf(slugOf(entry), fieldsOf(entry)), others: [], by: [] }),
	projects: (/** @type {any} */ entry) => ({ view: 'project', path: `${layout.paths.projects}/${slugOf(entry)}`, text: layout.texts.projects, project: projectOf(slugOf(entry), fieldsOf(entry)), musicians: [], works: [], groups: [], media: [], events: [] }),
	people: (/** @type {any} */ entry) => ({ view: 'musician', path: `${layout.paths.musicians}/${slugOf(entry)}`, text: layout.texts.musicians, musician: personOf(slugOf(entry), fieldsOf(entry)), projects: [] }),
	media: (/** @type {any} */ entry) => ({ view: 'music', path: layout.paths.music, text: layout.texts.music, groups: [], media: [mediumOf(slugOf(entry), fieldsOf(entry))] }),
	pages: (/** @type {any} */ entry) => ({ view: 'page', path: slugOf(entry), text: { intro: '', description: '' }, page: pageOf(slugOf(entry), fieldsOf(entry)) }),
	site: (/** @type {any} */ entry) => ({ ...layout.home, artist: artistOf(fieldsOf(entry)) }),
};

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
				const page = toPage(entry);
				el.data = { ...layout, ...page, ...(page.artist ? { artist: page.artist } : {}) };
			},
		});
	CMS.registerPreviewTemplate(name, Preview);
}
// Beside this file (a variable, so the bundler leaves the address alone).
const css = 'preview.css';
CMS.registerPreviewStyle(new URL(css, import.meta.url).href);
