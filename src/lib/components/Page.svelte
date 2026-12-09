<script>
	// One page: its head (title, description, languages, sharing), its view, and the way on.
	import { href, media } from '../links.js';
	import Home from './Home.svelte';
	import Music from './Music.svelte';
	import Release from './Release.svelte';
	import Videos from './Videos.svelte';
	import Dates from './Dates.svelte';
	import About from './About.svelte';
	import Contact from './Contact.svelte';
	import Free from './Free.svelte';
	import NotFound from './NotFound.svelte';
	import Next from './Next.svelte';

	/** @type {{ data: import('../site.js').LayoutData & import('../site.js').PageData }} */
	let { data } = $props();
	const { artist, ui } = $derived(data);

	const head = $derived.by(() => {
		switch (data.view) {
			case 'release':
				return { title: data.release.title, description: [ui[data.release.kind], data.release.date.slice(0, 4), data.release.label, artist.name].filter(Boolean).join(' · '), image: data.release.cover };
			case 'music': return { title: ui.music };
			case 'videos': return { title: ui.videos };
			case 'dates': return { title: ui.dates };
			case 'about': return { title: ui.about, image: artist.image };
			case 'contact': return { title: ui.contact };
			case 'page': return { title: data.page.title };
			case 'notfound': return { title: ui.notFound };
			default: return { title: '' };
		}
	});
	const summary = $derived([artist.role, artist.location].filter(Boolean).join(', '));
	const title = $derived(head.title ? `${head.title} · ${artist.name}` : artist.tagline ? `${artist.name} · ${artist.tagline}` : summary ? `${artist.name} · ${summary}` : artist.name);
	const description = $derived(('description' in head && head.description) || data.text.description || data.text.intro || artist.tagline || summary);
	// data.url may end with the base path, which href() already adds.
	const origin = $derived(new URL(data.url).origin);
	const absolute = (/** @type {string} */ path, locale = data.locale) => `${origin}${href(data, path, locale)}`;
	const image = $derived(('image' in head && head.image) || artist.image);
	const person = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'Person',
			name: artist.name,
			url: absolute('', data.defaultLocale),
			...(artist.role ? { jobTitle: artist.role } : {}),
			...(artist.location ? { homeLocation: { '@type': 'Place', name: artist.location } } : {}),
			...(artist.genres.length ? { knowsAbout: artist.genres } : {}),
			sameAs: artist.links.map((l) => l.url),
		}).replaceAll('<', '\\u003c'),
	);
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
	<meta property="og:title" content={head.title || artist.name} />
	<meta property="og:site_name" content={artist.name} />
	<meta property="og:url" content={absolute(data.path)} />
	{#if description}<meta property="og:description" content={description} />{/if}
	{#if image}<meta property="og:image" content={`${origin}${media(image)}`} />{/if}
	{#if data.view === 'home'}{@html `<script type="application/ld+json">${person}</script>`}{/if}
</svelte:head>

{#if data.view === 'home'}
	<Home {data} />
{:else if data.view === 'music'}
	<Music {data} />
{:else if data.view === 'release'}
	<Release {data} />
{:else if data.view === 'videos'}
	<Videos {data} />
{:else if data.view === 'dates'}
	<Dates {data} />
{:else if data.view === 'about'}
	<About {data} />
{:else if data.view === 'contact'}
	<Contact {data} />
{:else if data.view === 'page'}
	<Free {data} />
{:else if data.view === 'notfound'}
	<NotFound {data} />
{/if}

{#if data.next && data.view !== 'notfound' && data.view !== 'release'}<Next {data} />{/if}
