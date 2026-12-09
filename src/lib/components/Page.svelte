<script>
	// One page: its head (title, description, languages, sharing) and its view.
	import { href, media } from '../links.js';
	import Home from './Home.svelte';
	import Music from './Music.svelte';
	import Release from './Release.svelte';
	import Videos from './Videos.svelte';
	import Dates from './Dates.svelte';
	import About from './About.svelte';
	import Free from './Free.svelte';
	import NotFound from './NotFound.svelte';

	/** @type {{ data: import('../site.js').LayoutData & import('../site.js').PageData }} */
	let { data } = $props();
	const { site, ui } = $derived(data);

	const head = $derived.by(() => {
		switch (data.view) {
			case 'release': return { title: data.release.title, description: `${ui[data.release.kind]} · ${data.release.date.slice(0, 4)} · ${site.name}`, image: data.release.cover };
			case 'music': return { title: ui.music };
			case 'videos': return { title: ui.videos };
			case 'dates': return { title: ui.dates };
			case 'about': return { title: ui.about, image: site.image };
			case 'page': return { title: data.page.title };
			case 'notfound': return { title: ui.notFound };
			default: return { title: '' };
		}
	});
	const title = $derived(head.title ? `${head.title} · ${site.name}` : site.tagline ? `${site.name} · ${site.tagline}` : site.name);
	// data.url may end with the base path, which href() already adds.
	const origin = $derived(new URL(data.url).origin);
	const absolute = (/** @type {string} */ path, locale = data.locale) => `${origin}${href(data, path, locale)}`;
	const image = $derived(head.image || site.image);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={head.description ?? site.tagline} />
	{#if data.view === 'notfound'}<meta name="robots" content="noindex" />{/if}
	<link rel="canonical" href={absolute(data.path)} />
	{#each data.locales as { code } (code)}
		<link rel="alternate" hreflang={code} href={absolute(data.path, code)} />
	{/each}
	<link rel="alternate" hreflang="x-default" href={absolute(data.path, data.defaultLocale)} />
	<meta property="og:title" content={head.title || site.name} />
	<meta property="og:site_name" content={site.name} />
	<meta property="og:url" content={absolute(data.path)} />
	{#if image}<meta property="og:image" content={`${origin}${media(image)}`} />{/if}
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
{:else if data.view === 'page'}
	<Free {data} />
{:else if data.view === 'notfound'}
	<NotFound {data} />
{/if}
