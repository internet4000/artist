<script>
	// One page: its head (title, description, languages, sharing), its view, and the way on.
	import Head from './Head.svelte';
	import Home from './Home.svelte';
	import Works from './Works.svelte';
	import Artwork from './Artwork.svelte';
	import Projects from './Projects.svelte';
	import Project from './Project.svelte';
	import Musicians from './Musicians.svelte';
	import Musician from './Musician.svelte';
	import Music from './Music.svelte';
	import Release from './Release.svelte';
	import Dates from './Dates.svelte';
	import Press from './Press.svelte';
	import About from './About.svelte';
	import Contact from './Contact.svelte';
	import Free from './Free.svelte';
	import NotFound from './NotFound.svelte';
	import Next from './Next.svelte';
	import Offers from './Offers.svelte';

	/** @type {{ data: import('../site.js').LayoutData & import('../site.js').PageData & { head?: import('../site.js').Head } }} */
	import { page } from '$app/state';
	import { live, pageAt } from '../live.svelte.js';
	import { getContext } from 'svelte';

	let { data: built } = $props();
	// A site's own view for this kind of page (src/theme.js, `views`), instead of the package's.
	const views = /** @type {() => NonNullable<import('../theme.js').Theme['views']>} */ (getContext('artist:views') ?? (() => ({})));
	// The page as the site's atproto account is now, when it changed since the build (live.svelte.js).
	const data = $derived((live.site && /** @type {typeof built | null} */ (pageAt(live.site, page.url.pathname))) || built);
	const Own = $derived(views()[/** @type {import('../theme.js').View} */ (data.view)]);
	// What can be booked or joined, after the home page or its own page: the package's posters, or the site's (views.offers).
	const OwnOffers = $derived(views().offers ?? Offers);
</script>

<Head {data} />

{#if Own}
	<Own {data} />
{:else if data.view === 'home'}
	<Home {data} />
{:else if data.view === 'works'}
	<Works {data} />
{:else if data.view === 'artwork'}
	<Artwork {data} />
{:else if data.view === 'projects'}
	<Projects {data} />
{:else if data.view === 'project'}
	<Project {data} />
{:else if data.view === 'musicians'}
	<Musicians {data} />
{:else if data.view === 'musician'}
	<Musician {data} />
{:else if data.view === 'music'}
	<Music {data} />
{:else if data.view === 'release'}
	<Release {data} />
{:else if data.view === 'dates'}
	<Dates {data} />
{:else if data.view === 'press'}
	<Press {data} />
{:else if data.view === 'about'}
	<About {data} />
{:else if data.view === 'contact'}
	<Contact {data} />
{:else if data.view === 'page'}
	<Free {data} />
{:else if data.view === 'notfound'}
	<NotFound {data} />
{/if}

{#if 'offers' in data && data.offers.length}<OwnOffers {data} />{/if}

{#if data.wayOn && data.view !== 'notfound' && data.view !== 'release' && data.view !== 'artwork'}<Next {data} />{/if}
