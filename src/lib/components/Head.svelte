<script>
	// A page's head: title, description, its other languages, how it looks when shared, and what it is in
	// schema.org's words (a person, a video, a record, a concert), for search engines.
	// A site's own page brings its own: `data.head`.
	import { excerpt, split } from '../content.js';
	import { href, media } from '../links.js';

	/** @typedef {import('../site.js').Head} Head */
	/** @typedef {{ view: 'custom', path: string, text: { intro: string, description: string, searchTitle?: string } }} Custom A page the site draws itself. */

	/** @type {{ data: import('../site.js').LayoutData & (import('../site.js').PageData | Custom) & { head?: Head } }} */
	let { data } = $props();
	const { artist, ui } = $derived(data);

	// data.url may end with the base path, which href() already adds.
	const origin = $derived(new URL(data.url).origin);
	const absolute = (/** @type {string} */ path, locale = data.locale) => `${origin}${href(data, path, locale)}`;
	const file = (/** @type {string} */ src) => new URL(media(src), origin).href;

	const summary = $derived([artist.role, artist.location].filter(Boolean).join(', '));
	/** What a page is, then its text; a text of a few words ("Flamenco Fusion") is followed by who made it, so that
	 * the description says enough for search results, whatever the artist wrote. */
	const describe = (/** @type {string} */ lead, /** @type {string | undefined} */ about, by = [artist.name, summary].filter(Boolean).join(', ')) =>
		excerpt(/** @type {string[]} */ ([lead, ...(about && about.length >= 60 ? [about] : [about, by])].filter(Boolean)).map((part) => part.trim().replace(/[:;,]$/, '')).map((part) => (/[.!?…]$/.test(part) ? part : `${part}.`)).join(' '));

	/** @type {Head} */
	const own = $derived.by(() => {
		switch (data.view) {
			case 'release': {
				const { title, kind, date, label, about, cover } = data.release;
				const facts = [ui[kind], date.slice(0, 4), label].filter(Boolean).join(', ');
				return { title, description: describe(`${title} (${facts})`, about), image: cover };
			}
			case 'works': return { title: ui.works };
			case 'press': return { title: ui.press };
			case 'artwork': {
				const { title, kind, technique, size, date, about, image } = data.work;
				const facts = [kind ? ui[kind] : '', technique, size, date.slice(0, 4)].filter(Boolean).join(', ');
				return { title, description: describe(`${title}${facts ? ` (${facts})` : ''}`, about), image };
			}
			case 'projects': return { title: ui.projects };
			case 'project': {
				const p = data.project;
				return { title: p.title, description: describe(`${p.title}: ${[ui[p.kind], p.tagline].filter(Boolean).join(', ')}`, p.about, [artist.name, artist.tagline].filter(Boolean).join(': ')), image: p.image };
			}
			case 'musicians': return { title: ui.musicians };
			case 'musician': {
				const m = data.musician;
				// Without a text of their own, the projects they play in say enough, then whose site it is.
				const playsIn = data.projects.length ? `${ui.playsIn} ${data.projects.map((p) => p.title).join(', ')}` : '';
				return { title: m.title, description: describe(`${m.title}${m.instrument ? `, ${m.instrument}` : ''}`, m.about, [playsIn, [artist.name, summary].filter(Boolean).join(', ')].filter(Boolean).join('. ')), image: m.image };
			}
			case 'music': return { title: data.groups.length ? ui.music : ui.media };
			case 'dates': return { title: ui.dates };
			case 'about': return { title: ui.about };
			case 'contact': return { title: ui.contact };
			case 'page': return { title: data.page.searchTitle || data.page.title, description: data.page.description || excerpt(data.page.body) };
			case 'notfound': return { title: ui.notFound };
			default: return {};
		}
	});
	const name = $derived(data.head?.title || (data.view === 'release' || data.view === 'artwork' || data.view === 'project' || data.view === 'musician' ? '' : data.text.searchTitle) || own.title || '');
	/** The artist's name ends every title, unless it is already in it. */
	const title = $derived(
		name ? (name.includes(artist.name) ? name : `${name} · ${artist.name}`) : [artist.name, artist.tagline || summary].filter(Boolean).join(' · '),
	);
	const description = $derived(data.head?.description || own.description || data.text.description || data.text.intro || artist.tagline || summary);
	const image = $derived(data.head?.image || own.image || artist.image);

	// ---- What the page is, in schema.org's words.

	const me = $derived(`${absolute('', data.defaultLocale)}#artist`);
	const person = $derived({
		'@type': 'Person',
		'@id': me,
		name: artist.name,
		url: absolute('', data.defaultLocale),
		...(artist.image ? { image: file(artist.image) } : {}),
		...(artist.role ? { jobTitle: artist.role } : {}),
		...(artist.location ? { homeLocation: { '@type': 'Place', name: artist.location } } : {}),
		...(artist.genres.length ? { knowsAbout: artist.genres } : {}),
		sameAs: artist.links.map((l) => l.url),
	});
	const by = $derived({ '@type': 'Person', '@id': me, name: artist.name });
	const trail = (/** @type {[string, string][]} */ ...steps) => ({
		'@type': 'BreadcrumbList',
		itemListElement: steps.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absolute(path) })),
	});

	const things = $derived.by(() => {
		const url = absolute(data.path);
		switch (data.view) {
			case 'home': return [{ '@type': 'WebSite', name: artist.name, url: absolute('', data.defaultLocale), inLanguage: data.locales.map((l) => l.code) }, person];
			case 'about': return [{ '@type': 'ProfilePage', url, mainEntity: person }];
			case 'release': {
				const r = data.release;
				const what = { name: r.title, url, description, ...(r.cover ? { image: file(r.cover) } : {}) };
				const thing =
					r.embed?.video && r.cover && r.date.length === 10
						? { '@type': 'VideoObject', ...what, thumbnailUrl: file(r.cover), uploadDate: `${r.date}T00:00:00Z`, embedUrl: r.embed.src.split('?')[0], contributor: by }
						: { '@type': ['track', 'mix', 'live'].includes(r.kind) ? 'MusicRecording' : 'MusicAlbum', ...what, ...(r.date ? { datePublished: r.date } : {}), byArtist: by };
				return [thing, trail([ui.music, data.paths.music], [r.title, data.path])];
			}
			case 'artwork': {
				const w = data.work;
				const kinds = /** @type {Record<string, string>} */ ({ painting: 'Painting', drawing: 'Drawing', photograph: 'Photograph', sculpture: 'Sculpture' });
				return [
					{
						'@type': 'VisualArtwork',
						name: w.title,
						url,
						description,
						creator: by,
						...(w.image ? { image: file(w.image) } : {}),
						...(w.kind ? { artform: kinds[w.kind] ?? ui[w.kind] } : {}),
						...(w.technique ? { artMedium: w.technique } : {}),
						...(w.size ? { size: w.size } : {}),
						...(w.date ? { dateCreated: w.date } : {}),
					},
					trail([ui.works, data.paths.works], [w.title, data.path]),
				];
			}
			case 'project': {
				const p = data.project;
				return [
					{ '@type': p.kind === 'series' ? 'CreativeWorkSeries' : 'MusicGroup', name: p.title, url, description, ...(p.image ? { image: file(p.image) } : {}), ...(p.links.length ? { sameAs: p.links.map((l) => l.url) } : {}), member: data.musicians.length ? data.musicians.map((m) => ({ '@type': 'Person', name: m.title, url: absolute(`${data.paths.musicians}/${m.slug}`) })) : by },
					trail([ui.projects, data.paths.projects], [p.title, data.path]),
				];
			}
			case 'musician': {
				const m = data.musician;
				return [
					{ '@type': 'ProfilePage', url, mainEntity: { '@type': 'Person', name: m.title, url, ...(m.image ? { image: file(m.image) } : {}), ...(m.instrument ? { jobTitle: m.instrument } : {}), ...(m.links.length ? { sameAs: m.links.map((l) => l.url) } : {}) } },
				];
			}
			case 'dates':
				// What's coming on the day of the build: search engines read the page as it was built.
				return split(data.events, data.today).upcoming
					.filter((e) => e.venue || e.city)
					.map((e) => ({
						'@type': ({ concert: 'MusicEvent', exhibition: 'ExhibitionEvent', performance: 'TheaterEvent', screening: 'ScreeningEvent', tour: 'EventSeries' })[e.kind],
						name: e.title || artist.name,
						startDate: e.date,
						...(e.end ? { endDate: e.end } : {}),
						url: e.url || url,
						location: {
							'@type': 'Place',
							name: e.venue || e.city,
							address: { '@type': 'PostalAddress', ...(e.city ? { addressLocality: e.city } : {}), ...(e.country ? { addressCountry: e.country } : {}) },
							...(e.position ? { geo: { '@type': 'GeoCoordinates', latitude: e.position.lat, longitude: e.position.lng } } : {}),
						},
						performer: by,
						...(image ? { image: file(image) } : {}),
					}));
			default: return [];
		}
	});
	const graph = $derived([...things, ...(data.head?.things ?? [])]);
	const json = $derived(JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c'));
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}<meta name="description" content={description} />{/if}
	{#if data.view === 'notfound'}<meta name="robots" content="noindex" />{/if}
	<link rel="canonical" href={absolute(data.path)} />
	{#each data.locales as { code } (code)}
		<link rel="alternate" hreflang={code} href={absolute(data.path, code)} />
	{/each}
	<link rel="alternate" hreflang="x-default" href={absolute(data.path, data.defaultLocale)} />
	<meta property="og:type" content={data.view === 'about' ? 'profile' : 'website'} />
	<meta property="og:title" content={title} />
	<meta property="og:site_name" content={artist.name} />
	<meta property="og:url" content={absolute(data.path)} />
	<meta property="og:locale" content={data.locale} />
	{#if description}<meta property="og:description" content={description} />{/if}
	{#if image}
		<meta property="og:image" content={file(image)} />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
	{#if graph.length}{@html `<script type="application/ld+json">${json}</script>`}{/if}
</svelte:head>
