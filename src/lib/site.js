// The site, read from its content files: what each page shows, in each language.
// The site passes its files (import.meta.glob on src/content) and its config; the routes ask for
// the layout and the page, and everything is resolved at build time: no content ships as JavaScript.
// Each entry is read by content.js, which the CMS preview uses too.
import { error } from '@sveltejs/kit';
import { messages, languageName } from './i18n.js';
import { pathIn } from './paths.js';
import { artistOf, artworkOf, byDate, byOrder, eventOf, excerpt, groups, localDay, localize, offerOf, pageOf, plain, playing as playable, personOf, pressOf, projectOf, releaseOf, sectionsOf, mediumOf, split } from './content.js';

/** @typedef {import('./config.js').ArtistConfig} ArtistConfig */
/** @typedef {import('./content.js').Data} Data */
/** @typedef {import('./config.js').Section} Section */

/**
 * @param {ArtistConfig} config
 * @param {Record<string, unknown>} files The site's content: `import.meta.glob('./content/**\/*.json', { eager: true, import: 'default' })`.
 * @param {{ paths?: () => string[] }} [own] The addresses of the site's own pages, in no language: for the sitemap and prerendering.
 */
export function createSite(config, files, own = {}) {
	// A site linked to an atproto account (`atproto` in artist.config.js): its menu is the account's, and its pages tell
	// visitors' browsers where to look for what changed since the build (live.svelte.js).
	const linked = config.atproto ? /** @type {Data | undefined} */ (files['./content/settings/atproto.json']) : undefined;
	const live = linked ? { did: linked.did, handle: linked.handle, pds: linked.pds, fingerprint: linked.fingerprint, pictures: linked.pictures ?? [], thumbnails: linked.thumbnails ?? [], config } : null;
	if (linked?.layout) config = { ...config, ...linked.layout };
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
	/** Records: albums, EPs, singles, tracks, mixes (`src/content/records`). */
	const releases = (/** @type {string} */ locale) => each('records', locale).map(({ slug, data }) => releaseOf(slug, data)).sort(byDate);
	/** Media: videos, sounds, photos (`src/content/media`), after the records on the music page. */
	const media = (/** @type {string} */ locale) => each('media', locale).map(({ slug, data }) => mediumOf(slug, data)).sort(byDate);
	/** Artworks (`src/content/artworks`, Works in the CMS), in their order, then newest first. */
	const artworks = (/** @type {string} */ locale) => (config.sections.includes('works') ? each('artworks', locale).map(({ slug, data }) => artworkOf(slug, data)).sort(byOrder) : []);
	/** Every date, soonest first. Pages get them all: which are coming is decided on the visitor's day (`split`). */
	const events = (/** @type {string} */ locale) => each('events', locale).map(({ slug, data }) => eventOf(slug, data)).sort((a, b) => a.date.localeCompare(b.date));
	/** What was written about the artist, newest first, when the site has a press section. */
	const press = (/** @type {string} */ locale) => (config.sections.includes('press') ? each('press', locale).map(({ slug, data }) => pressOf(slug, data)).sort(byDate) : []);
	/** The day of the build. */
	const built = localDay();
	/**
	 * What people can book or join (`offers` in artist.config.js), in their order: each with its dates (all of them; the
	 * poster shows those still to come on the visitor's day) and who plays it, by name and page.
	 */
	const offers = (/** @type {string} */ locale) => {
		if (!config.offers.length) return [];
		const dates = events(locale);
		const who = [
			...projects(locale).map((p) => ({ slug: p.slug, title: p.title, path: `${at('projects')}/${p.slug}` })),
			...people(locale).map((m) => ({ slug: m.slug, title: m.title, path: `${at('musicians')}/${m.slug}` })),
		];
		return each('offers', locale)
			.map(({ slug, data }) => {
				const offer = offerOf(slug, data, config.offers);
				return { ...offer, dates: dates.filter((e) => e.offer === slug), who: offer.players.flatMap((s) => who.filter((w) => w.slug === s)) };
			})
			.sort((a, b) => a.order - b.order);
	};
	/** What the offers of a page are, for search engines. */
	const services = (/** @type {string} */ locale, /** @type {ReturnType<typeof offers>} */ list) =>
		list.map((o) => ({
			'@type': 'Service',
			name: o.title,
			serviceType: o.type,
			description: plain(o.text) || o.summary,
			url: `${config.url}/${pathIn(locale, defaultLocale, o.page)}#${o.slug}`,
			...(o.image ? { image: `${config.url}${o.image}` } : {}),
			provider: { '@type': 'Person', '@id': `${config.url}/#artist`, name: artist(locale).name },
		}));
	/** The artist's projects (bands, line-ups, aliases), when the site has a projects section: in their order, then by name. */
	const projects = (/** @type {string} */ locale) =>
		config.sections.includes('projects')
			? each('projects', locale).map(({ slug, data }) => projectOf(slug, data)).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title))
			: [];
	/** The musicians, in their order, then by name. Each has a page; on a site without projects, About lists them. */
	const people = (/** @type {string} */ locale) => each('people', locale).map(({ slug, data }) => personOf(slug, data)).sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
	/** A project's musicians, in the project's order: only those that exist. */
	const membersOf = (/** @type {string} */ locale, /** @type {string[]} */ slugs) => {
		const all = people(locale);
		return slugs.flatMap((slug) => all.filter((m) => m.slug === slug));
	};
	/** What an entry names as its projects, as links: only those that exist. */
	const whose = (/** @type {string} */ locale, /** @type {string[]} */ slugs) => projects(locale).filter((p) => slugs.includes(p.slug)).map((p) => ({ slug: p.slug, title: p.title }));
	const pages = (/** @type {string} */ locale) =>
		each('pages', locale)
			.map(({ slug, data }) => pageOf(slug, data))
			.filter((p) => !reserved().includes(p.path))
			.sort((a, b) => a.order - b.order);

	// ---- Sections: which exist, at which address. An empty section has no page.

	/** The address of a section, in no language ('' for home). */
	const at = (/** @type {Section} */ name) => (name === 'home' ? '' : (config.paths[name] ?? name));
	const reserved = () => [...['works', 'projects', 'musicians', 'music', 'dates', 'press', 'about', 'contact'].map((n) => at(/** @type {Section} */ (n))), 'admin', 'not-found'];

	/** @returns {Record<Section, boolean>} */
	const exists = () => {
		const a = artist(defaultLocale);
		return {
			home: true,
			works: artworks(defaultLocale).length > 0,
			projects: projects(defaultLocale).length > 0,
			musicians: people(defaultLocale).length > 0,
			music: releases(defaultLocale).length + media(defaultLocale).length > 0,
			dates: events(defaultLocale).length > 0,
			press: press(defaultLocale).length > 0,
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
			...(s.includes('works') ? artworks(defaultLocale).map((w) => `${at('works')}/${w.slug}`) : []),
			...(s.includes('music') ? releases(defaultLocale).map((r) => `${at('music')}/${r.slug}`) : []),
			...(s.includes('projects') ? projects(defaultLocale).map((p) => `${at('projects')}/${p.slug}`) : []),
			...people(defaultLocale).map((m) => `${at('musicians')}/${m.slug}`),
			'not-found',
			...pages(defaultLocale).map((p) => p.path),
			...(own.paths?.() ?? []),
		];
	}

	// ---- What the routes ask for.

	/** The layout's data: the artist, the menu, the words, the languages, and the player's queue. */
	function layout(/** @type {string} */ locale) {
		// A word changed in one language stays in that language: the others keep their own wording.
		const words = file('settings/ui');
		const ui = messages(locale, defaultLocale in words ? (words[locale] ?? {}) : words);
		// The music page is « Media » when it has no records.
		const music = releases(defaultLocale).length ? ui.music : ui.media;
		// Musicians are People on a site without music.
		const label = /** @type {Record<Section, string>} */ ({ home: ui.home, works: ui.works, projects: ui.projects, musicians: config.sections.includes('music') ? ui.musicians : ui.people, music, dates: ui.dates, press: ui.press, about: ui.about, contact: ui.contact });
		const nav = [
			...shown().map((name) => ({ section: name, path: at(name), label: label[name] })),
			...pages(locale)
				.filter((p) => p.place === 'menu')
				.map((p) => ({ section: /** @type {const} */ ('page'), path: p.path, label: p.title })),
		];
		// In the music page's order: its groups (albums, singles…), newest first in each.
		const playing = shown().includes('music') ? groups(releases(locale)).flatMap((g) => g.items) : [];
		return {
			locale,
			/** How dates are written: the language, or the region the config gives it (en-GB: 16 March 2026). */
			dates: config.dates[locale] ?? locale,
			defaultLocale,
			/** The build's day, until the visitor's browser says which day it is (today.svelte.js). */
			today: built,
			locales: config.locales.map((code) => ({ code, name: languageName(code) })),
			/** Whether the site is a musician's: its words (Musicians or People), its player. */
			music: config.sections.includes('music'),
			url: config.url,
			/** What its addresses start with: `/@handle` for a profile served by the app, '' for a site of its own. */
			prefix: config.prefix,
			artist: artist(locale),
			ui,
			nav,
			/** Visitor numbers' script, when the site turns them on (`analytics` in artist.config.js), as an HTML tag. */
			analytics: config.analytics ? scriptTag(config.analytics) : '',
			/** The pages in the footer: legal notice, privacy. */
			legal: pages(locale).filter((p) => p.place === 'footer').map((p) => ({ path: p.path, label: p.title })),
			/** Whether each page ends with a link to the next one in the menu (`next` in artist.config.js). Not `next`: a work's page has its next work. */
			wayOn: config.next,
			musicView: config.musicView,
			/** Where the site's account is, for visitors' browsers to show what changed since the build (null without one). */
			live,
			paths: { works: at('works'), projects: at('projects'), musicians: at('musicians'), music: at('music'), dates: at('dates'), press: at('press'), about: at('about'), contact: at('contact') },
			queue: [
				// An EP of separate videos: each of its tracks.
				...playing.flatMap((r) => playable(r).map(({ href, ...item }) => item)),
				// The media that play (videos, sounds), after the records.
				...(shown().includes('music') ? media(locale) : []).flatMap((m) => (m.embed ? [{ slug: m.slug, title: m.title, kind: m.kind === 'video' ? 'video' : 'track', cover: m.picture, embed: m.embed }] : [])),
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
			const r = s.includes('music') ? releases(locale) : [];
			// A site without records shows its newest work instead.
			const w = r.length ? [] : [...artworks(locale)].sort(byDate);
			// What the artist chose for the home page (Settings › Artist › On the home page), else the newest three.
			const chosen = artist(locale).featured;
			const pool = [...r, ...(s.includes('works') ? artworks(locale) : [])];
			const picked = chosen.flatMap((slug) => pool.filter((x) => x.slug === slug));
			const featured = (picked.length ? picked : [...pool].sort(byDate).slice(0, 3)).map((x) => ('cover' in x ? { type: /** @type {const} */ ('release'), release: x } : { type: /** @type {const} */ ('artwork'), work: x }));
			// The first offer of each kind, in the order of artist.config.js.
			const all = offers(locale);
			const firsts = config.offers.flatMap((k) => all.filter((o) => o.kind === k.kind).slice(0, 1));
			return { view: /** @type {const} */ ('home'), path: '', text: texts.home, latest: r[0] ?? null, work: w[0] ?? null, featured, events: split(events(locale), built).upcoming, offers: firsts };
		}
		if (is('projects')) {
			// A project without a photo shows the cover of its newest release.
			const r = releases(locale);
			const pictured = projects(locale).map((p) => {
				const cover = p.image ? null : r.find((x) => x.cover && x.projects.includes(p.slug));
				if (cover) return { ...p, image: cover.cover, imageAlt: cover.coverAlt };
				const work = p.image ? null : artworks(locale).find((w) => w.image && w.projects.includes(p.slug));
				return work ? { ...p, image: work.image, imageAlt: work.imageAlt } : p;
			});
			return { view: /** @type {const} */ ('projects'), path: clean, text: texts.projects, projects: pictured };
		}
		if (s.includes('projects') && clean.startsWith(`${at('projects')}/`)) {
			const project = projects(locale).find((p) => p.slug === clean.slice(at('projects').length + 1));
			if (project) {
				const its = (/** @type {{ projects: string[] }} */ entry) => entry.projects.includes(project.slug);
				return {
					view: /** @type {const} */ ('project'),
					path: clean,
					text: texts.projects,
					project,
					musicians: membersOf(locale, project.people),
					works: s.includes('works') ? artworks(locale).filter(its) : [],
					groups: s.includes('music') ? groups(releases(locale).filter(its)) : [],
					media: s.includes('music') ? media(locale).filter(its) : [],
					events: s.includes('dates') ? events(locale).filter(its) : [],
				};
			}
		}
		if (is('works')) return { view: /** @type {const} */ ('works'), path: clean, text: texts.works, works: artworks(locale) };
		if (s.includes('works') && clean.startsWith(`${at('works')}/`)) {
			const slug = clean.slice(at('works').length + 1);
			const all = artworks(locale);
			const i = all.findIndex((w) => w.slug === slug);
			if (i >= 0) {
				// The four that follow, from the top again after the last; the one before and the one after, around.
				const others = [...all.slice(i + 1), ...all.slice(0, i)].slice(0, 4);
				const around = all.length > 1 ? { previous: all[(i - 1 + all.length) % all.length], next: all[(i + 1) % all.length] } : { previous: null, next: null };
				return { view: /** @type {const} */ ('artwork'), path: clean, text: texts.works, work: all[i], others, ...around, position: i + 1, count: all.length, by: whose(locale, all[i].projects) };
			}
		}
		if (is('musicians')) return { view: /** @type {const} */ ('musicians'), path: clean, text: texts.musicians, musicians: people(locale) };
		if (clean.startsWith(`${at('musicians')}/`)) {
			const musician = people(locale).find((m) => m.slug === clean.slice(at('musicians').length + 1));
			if (musician) {
				const theirs = projects(locale).filter((p) => p.people.includes(musician.slug)).map((p) => ({ slug: p.slug, title: p.title }));
				return { view: /** @type {const} */ ('musician'), path: clean, text: texts.musicians, musician, projects: theirs };
			}
		}
		if (is('music')) {
			const all = releases(locale);
			const shownMedia = media(locale);
			// An artist who plays in several bands: the page can be narrowed to one of them (those with something here).
			const bands = projects(locale).filter((p) => all.some((r) => r.projects.includes(p.slug)) || shownMedia.some((m) => m.projects.includes(p.slug))).map((p) => ({ slug: p.slug, title: p.title }));
			return { view: /** @type {const} */ ('music'), path: clean, text: texts.music, groups: groups(all), media: shownMedia, bands };
		}
		if (s.includes('music') && clean.startsWith(`${at('music')}/`)) {
			const slug = clean.slice(at('music').length + 1);
			const all = releases(locale);
			const release = all.find((r) => r.slug === slug);
			if (release) {
				// The four that follow in the music page's order, from the top again after the last.
				const list = groups(all).flatMap((g) => g.items);
				const at = list.findIndex((r) => r.slug === slug);
				const others = [...list.slice(at + 1), ...list.slice(0, at)].slice(0, 4);
				return { view: /** @type {const} */ ('release'), path: clean, text: texts.music, release, others, by: whose(locale, release.projects) };
			}
		}
		if (is('dates')) return { view: /** @type {const} */ ('dates'), path: clean, text: texts.dates, events: events(locale), pages: pages(locale).filter((p) => p.place === 'dates') };
		if (is('press')) return { view: /** @type {const} */ ('press'), path: clean, text: texts.press, press: press(locale) };
		// A site without projects is one band: its musicians are on About.
		if (clean === at('about')) return { view: /** @type {const} */ ('about'), path: clean, text: texts.about, musicians: config.sections.includes('projects') ? [] : people(locale) };
		if (is('contact')) return { view: /** @type {const} */ ('contact'), path: clean, text: texts.contact, pages: pages(locale).filter((p) => p.place === 'contact') };
		// Built once, then copied to 404.html (artist build), which GitLab Pages serves for unknown addresses.
		if (clean === 'not-found') return { view: /** @type {const} */ ('notfound'), path: clean, text: { intro: '', description: '', searchTitle: '' } };
		const free = pages(locale).find((p) => p.path === clean);
		if (free) {
			// The page of a kind of offers shows them, after its own text.
			const here = offers(locale).filter((o) => o.page === clean);
			const description = here.length ? excerpt(here.map((o) => `${o.title}: ${plain(o.text) || o.summary}`).join(' ')) : '';
			return { view: /** @type {const} */ ('page'), path: clean, text: { intro: '', description, searchTitle: '' }, page: free, offers: here, head: { things: services(locale, here) } };
		}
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
		const p = projects(defaultLocale);
		if (p.length) lines.push('## Projects', '', ...p.map((x) => `- [${x.title}](${url(`${at('projects')}/${x.slug}`)}) (${x.kind})`), '');
		const m = people(defaultLocale);
		if (m.length) lines.push('## Musicians', '', ...m.map((x) => `- [${x.title}](${url(`${at('musicians')}/${x.slug}`)})${x.instrument ? `: ${x.instrument}` : ''}`), '');
		const w = artworks(defaultLocale);
		if (w.length) lines.push('## Works', '', ...w.map((x) => `- [${x.title}](${url(`${at('works')}/${x.slug}`)})${[x.kind, x.technique, x.size, x.date.slice(0, 4)].filter(Boolean).length ? ` (${[x.kind, x.technique, x.size, x.date.slice(0, 4)].filter(Boolean).join(', ')})` : ''}`), '');
		const r = releases(defaultLocale);
		if (r.length) lines.push('## Music', '', ...r.map((x) => `- [${x.title}](${url(`${at('music')}/${x.slug}`)}) (${x.kind}, ${x.date})`), '');
		const e = split(events(defaultLocale), built).upcoming;
		if (e.length) lines.push('## Upcoming dates', '', ...e.map((x) => `- ${x.date}${x.end ? ` to ${x.end}` : ''}: ${x.title}${x.venue ? `, ${x.venue}` : ''}${x.city ? `, ${x.city}` : ''}`), '');
		if (a.links.length) lines.push('## Elsewhere', '', ...a.links.map((l) => `- [${l.name}](${l.url})`), '');
		if (a.email) lines.push('## Contact', '', `- ${a.email}`, '');
		return lines.join('\n');
	}

	/** robots.txt: everything may be read; the sitemap says where. */
	const robots = () => `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${config.url}/sitemap.xml\n`;

	/** What the CMS preview needs besides the entry: the layout of each language, as at the last build. */
	// The CMS counts no visitors.
	const preview = () => Object.fromEntries(config.locales.map((locale) => [locale, { ...layout(locale), analytics: '', texts: sectionTexts(locale), kinds: config.offers }]));

	return { config, layout, page, entries, paths, sitemap, llms, robots, preview, releases, media, events, press, offers, artworks, artist, projects, people };
}

const attribute = (/** @type {string} */ value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
/** The analytics' script tag, its attributes escaped. @param {{ script: string, attributes: Record<string, string> }} a */
const scriptTag = (a) =>
	`<script async src="${attribute(a.script)}"${Object.entries(a.attributes)
		.filter(([name]) => /^[a-z][a-z0-9-]*$/.test(name))
		.map(([name, value]) => ` ${name}="${attribute(value)}"`)
		.join('')}></script>`;

/** What a page may say of itself to search engines, over what the package says. @typedef {{ title?: string, description?: string, image?: string, things?: Record<string, unknown>[] }} Head */
/** @typedef {ReturnType<typeof createSite>} Site */
/** @typedef {ReturnType<Site['layout']>} LayoutData */
/** @typedef {NonNullable<ReturnType<Site['page']>>} PageData */
/** @typedef {import('./content.js').Release} Release */
/** @typedef {import('./content.js').Medium} Medium */
/** @typedef {import('./content.js').Project} Project */
/** @typedef {import('./content.js').Person} Person */
/** @typedef {import('./content.js').Event} Event */
/** @typedef {import('./content.js').Press} Press */
/** @typedef {import('./content.js').Artwork} Artwork */
/** @typedef {import('./content.js').FreePage} FreePage */
