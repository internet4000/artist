<script>
	// Home: who (where, what, the genres), the intro, the latest release ready to play, the next dates.
	import { href, longDate } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import EventRow from './EventRow.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'home' }> }} */
	let { data } = $props();
	const { artist, ui, latest } = $derived(data);
	const eyebrow = $derived([artist.location, artist.role].filter(Boolean));
	const link = $derived(latest ? href(data, `${data.paths.music}/${latest.slug}`) : '');
</script>

<artist-home>
	<header>
		<hgroup>
			{#if eyebrow.length}<p>{eyebrow.join(' · ')}</p>{/if}
			<h1>{artist.name}</h1>
			{#if artist.genres.length}<p>{artist.genres.join(' · ')}</p>{/if}
		</hgroup>
		{#if artist.tagline || data.text.intro}<p>{artist.tagline || data.text.intro}</p>{/if}
	</header>
	{#if latest}
		<artist-latest>
			{#if latest.embed}<PlayButton item={{ slug: latest.slug, title: latest.title, kind: latest.kind, href: link, cover: latest.cover, embed: latest.embed }} {ui} />{/if}
			<a href={link}>
				<span>{ui.latestRelease}</span>
				<strong>{latest.title}</strong>
				<small>{longDate(latest.date, data.dates)}</small>
			</a>
		</artist-latest>
	{/if}
</artist-home>

{#if data.upcoming.length}
	<section>
		<h2><a href={href(data, data.paths.dates)}>{ui.upcoming}</a></h2>
		<ol data-events>
			{#each data.upcoming as event (event.slug)}<EventRow {event} locale={data.dates} />{/each}
		</ol>
	</section>
{/if}
