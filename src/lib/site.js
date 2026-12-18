// The site, read from its content files: what each page shows, in each language.
// The site passes its files (import.meta.glob on src/content) and its config; the routes ask for
// the layout and the page, and everything is resolved at build time: no content ships as JavaScript.
// Each entry is read by content.js, which the CMS preview uses too.
import { error } from '@sveltejs/kit';
import { messages, languageNames } from './i18n.js';
import { pathIn } from './paths.js';
import { artistOf, byDate, eventOf, groups, localize, pageOf, plain, releaseOf, sectionsOf, videoOf } from './content.js';

/** @typedef {import('./config.js').ArtistConfig} ArtistConfig */
/** @typedef {import('./content.js').Data} Data */
/** @typedef {import('./config.js').Section} Section */

/**
 * @param {ArtistConfig} config
 * @param {Record<string, unknown>} files The site's content: `import.meta.glob('./content/**\/*.json', { eager: true, import: 'default' })`.
 * @param {{ paths?: () => string[] }} [own] The addresses of the site's own pages, in no language: for the sitemap and prerendering.
 */
export function createSite(config, files, own = {}) {
	const { defaultLocale } = config;

	/** The entries of a folder, each with its file name as slug. */
	const folder = (/** @type {string} */ name) =>
		Object.entries(files)
			.filter(([path]) => path.includes(`/content/${name}/`))
			.map(([path, data]) => ({ slug: /** @type {string} */ (path.split('/').pop()).replace(/\.json$/, ''), data: /** @type {Data} */ (data) }));
	const file = (/** @type {string} */ name) => /** @type {Data} */ (Object.entries(files).find(([path]) => path.endsWith(`/content/${name}.json`))?.[1] ?? {});
	const each = (/** @type {string} */ name, /** @type {string} */ locale) => folder(name).map(({ slug, data }) => ({ slug, data: localize(data, locale, defaultLocale) }));

	// ---- Each kind of entry, as the pages use it.

	const artist = (/** @type {string} */ locale) => artistOf(localize(file('settings/site'), locale, defaultLocale));
	const sectionTexts = (/** @type {string} */ locale) => sectionsOf(localize(file('settings/sections'), locale, defaultLocale));
	const releases = (/** @type {string} */ locale) => each('releases', locale).map(({ slug, data }) => releaseOf(slug, data)).sort(byDate);
	const videos = (/** @type {string} */ locale) => each('videos', locale).map(({ slug, data }) => videoOf(slug, data)).sort(byDate);
	const events = (/** @type {string} */ locale) => {
		const today = new Date().toISOString().slice(0, 10);
		const all = each('events', locale).map(({ slug, data }) => eventOf(slug, data)).sort((a, b) => a.date.localeCompare(b.date));
		return { upcoming: all.filter((e) => e.date >= today), past: all.filter((e) => e.date < today).reverse() };
	};
	const pages = (/** @type {string} */ locale) =>
		each('pages', locale)
			.map(({ slug, data }) => pageOf(slug, data))
			.filter((p) => !reserved().includes(p.slug))
			.sort((a, b) => a.order - b.order);

	// ---- Sections: which exist, at which address. An empty section has no page.

	/** The address of a section, in no language ('' for home). */
	const at = (/** @type {Section} */ name) => (name === 'home' ? '' : (config.paths[name] ?? name));
	const reserved = () => [...['music', 'videos', 'dates', 'about', 'contact'].map((n) => at(/** @type {Section} */ (n))), 'admin', 'not-found'];

	/** @returns {Record<Section, boolean>} */
	const exists = () => {
		const e = events(defaultLocale);
		const a = artist(defaultLocale);
		return {
			home: true,
			music: releases(defaultLocale).length > 0,
			videos: videos(defaultLocale).length > 0,
			dates: e.upcoming.length + e.past.length > 0,
			about: true,
			contact: Boolean(a.email || a.links.length),
		};
	};
	const shown = () => config.sections.filter((name) => exists()[name]);

	/** Every page's path, in no language. */
	function paths() {
		const s = shown();
		return [
			'',
			...s.filter((name) => name !== 'home').map(at),
			...(s.includes('music') ? releases(defaultLocale).map((r) => `${at('music')}/${r.slug}`) : []),
			'not-found',
			...pages(defaultLocale).map((p) => p.slug),
			...(own.paths?.() ?? []),
		];
	}

	// ---- What the routes ask for.

	/** The layout's data: the artist, the menu, the words, the languages, and the player's queue. */
	function layout(/** @type {string} */ locale) {
		// A word changed in one language stays in that language: the others keep their own wording.
		const words = file('settings/ui');
		const ui = messages(locale, defaultLocale in words ? (words[locale] ?? {}) : words);
		const label = /** @type {Record<Section, string>} */ ({ home: ui.home, music: ui.music, videos: ui.videos, dates: ui.dates, about: ui.about, contact: ui.contact });
		const nav = [
			...shown().map((name) => ({ section: name, path: at(name), label: label[name] })),
			...pages(locale)
				.filter((p) => p.place === 'menu')
				.map((p) => ({ section: /** @type {const} */ ('page'), path: p.slug, label: p.title })),
		];
		// In the music page's order: its groups (albums, singles…), newest first in each.
		const playing = shown().includes('music') ? groups(releases(locale)).flatMap((g) => g.items).filter((r) => r.embed) : [];
		return {
			locale,
			/** How dates are written: the language, or the region the config gives it (en-GB: 16 March 2026). */
			dates: config.dates[locale] ?? locale,
			defaultLocale,
			locales: config.locales.map((code) => ({ code, name: languageNames[code] ?? code })),
			url: config.url,
			artist: artist(locale),
			ui,
			nav,
			/** The pages in the footer: legal notice, privacy. */
			legal: pages(locale).filter((p) => p.place === 'footer').map((p) => ({ path: p.slug, label: p.title })),
			next: config.next,
			musicView: config.musicView,
			paths: { music: at('music'), videos: at('videos'), dates: at('dates'), about: at('about'), contact: at('contact') },
			queue: [
				...playing.map((r) => ({ slug: r.slug, title: r.title, kind: r.kind, cover: r.cover, embed: /** @type {NonNullable<typeof r.embed>} */ (r.embed) })),
				// The videos too, after the music, when the site shows them.
				...(shown().includes('videos') ? videos(locale) : []).flatMap((v) => (v.embed ? [{ slug: v.slug, title: v.title, kind: 'video', cover: v.thumbnail, embed: v.embed }] : [])),
			],
		};
	}

	/** One page's data, from its path in no language. */
	function page(/** @type {string} */ locale, path = '') {
		const clean = path.replace(/^\/|\/$/g, '');
		const s = shown();
		const texts = sectionTexts(locale);
		const is = (/** @type {Section} */ name) => s.includes(name) && clean === at(name);
		if (clean === '') {
			const r = releases(locale);
			return { view: /** @type {const} */ ('home'), path: '', text: texts.home, latest: r[0] ?? null, upcoming: events(locale).upcoming.slice(0, 3) };
		}
		if (is('music')) return { view: /** @type {const} */ ('music'), path: clean, text: texts.music, groups: groups(releases(locale)) };
		if (s.includes('music') && clean.startsWith(`${at('music')}/`)) {
			const slug = clean.slice(at('music').length + 1);
			const all = releases(locale);
			const release = all.find((r) => r.slug === slug);
			if (release) {
				// The four that follow in the music page's order, from the top again after the last.
				const list = groups(all).flatMap((g) => g.items);
				const at = list.findIndex((r) => r.slug === slug);
				const others = [...list.slice(at + 1), ...list.slice(0, at)].slice(0, 4);
				return { view: /** @type {const} */ ('release'), path: clean, text: texts.music, release, others };
			}
		}
		if (is('videos')) return { view: /** @type {const} */ ('videos'), path: clean, text: texts.videos, videos: videos(locale) };
		if (is('dates')) return { view: /** @type {const} */ ('dates'), path: clean, text: texts.dates, ...events(locale), pages: pages(locale).filter((p) => p.place === 'dates') };
		if (clean === at('about')) return { view: /** @type {const} */ ('about'), path: clean, text: texts.about };
		if (is('contact')) return { view: /** @type {const} */ ('contact'), path: clean, text: texts.contact, pages: pages(locale).filter((p) => p.place === 'contact') };
		// Built once, then copied to 404.html (artist build), which GitLab Pages serves for unknown addresses.
		if (clean === 'not-found') return { view: /** @type {const} */ ('notfound'), path: clean, text: { intro: '', description: '', searchTitle: '' } };
		const free = pages(locale).find((p) => p.slug === clean);
		if (free) return { view: /** @type {const} */ ('page'), path: clean, text: { intro: '', description: '', searchTitle: '' }, page: free };
		error(404, 'Not found');
	}

	/** Every address, in every language, for prerendering. */
	const entries = () => config.locales.flatMap((locale) => paths().map((path) => `/${pathIn(locale, defaultLocale, path)}`));

	/** sitemap.xml, with each page's other languages. */
	function sitemap() {
		const url = (/** @type {string} */ locale, /** @type {string} */ path) => `${config.url}/${pathIn(locale, defaultLocale, path)}`;
		const pagesXml = paths()
			.filter((p) => p !== 'not-found')
			.flatMap((path) =>
				config.locales.map(
					(locale) =>
						`<url><loc>${url(locale, path)}</loc>${config.locales.map((other) => `<xhtml:link rel="alternate" hreflang="${other}" href="${url(other, path)}"/>`).join('')}</url>`,
				),
			);
		return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${pagesXml.join('\n')}\n</urlset>\n`;
	}

	/** llms.txt: the same site, in plain words, for agents. */
	function llms() {
		const a = artist(defaultLocale);
		const url = (/** @type {string} */ path) => `${config.url}/${pathIn(defaultLocale, defaultLocale, path)}`;
		const lines = [`# ${a.name}`, ''];
		const line = [a.role, a.location, a.genres.join(', ')].filter(Boolean).join(' · ');
		if (line) lines.push(`> ${line}`, '');
		if (a.tagline) lines.push(a.tagline, '');
		if (a.bio) lines.push(plain(a.bio), '');
		const r = releases(defaultLocale);
		if (r.length) lines.push('## Music', '', ...r.map((x) => `- [${x.title}](${url(`${at('music')}/${x.slug}`)}) (${x.kind}, ${x.date})`), '');
		const e = events(defaultLocale).upcoming;
		if (e.length) lines.push('## Upcoming dates', '', ...e.map((x) => `- ${x.date}: ${x.title}${x.city ? `, ${x.city}` : ''}`), '');
		if (a.links.length) lines.push('## Elsewhere', '', ...a.links.map((l) => `- [${l.name}](${l.url})`), '');
		if (a.email) lines.push('## Contact', '', `- ${a.email}`, '');
		return lines.join('\n');
	}

	/** robots.txt: everything may be read; the sitemap says where. */
	const robots = () => `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${config.url}/sitemap.xml\n`;

	/** What the CMS preview needs besides the entry: the layout of each language, as at the last build. */
	const preview = () => Object.fromEntries(config.locales.map((locale) => [locale, { ...layout(locale), texts: sectionTexts(locale) }]));

	return { config, layout, page, entries, paths, sitemap, llms, robots, preview, releases, videos, events, artist };
}

/** What a page may say of itself to search engines, over what the package says. @typedef {{ title?: string, description?: string, image?: string, things?: Record<string, unknown>[] }} Head */
/** @typedef {ReturnType<typeof createSite>} Site */
/** @typedef {ReturnType<Site['layout']>} LayoutData */
/** @typedef {NonNullable<ReturnType<Site['page']>>} PageData */
/** @typedef {import('./content.js').Release} Release */
/** @typedef {import('./content.js').Video} Video */
/** @typedef {import('./content.js').Event} Event */
/** @typedef {import('./content.js').FreePage} FreePage */
