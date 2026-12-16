<script>
	// Home: who (the name, the genres), the intro, the latest release ready to play (a card with its cover, or a row), the next dates.
	import Img from './Img.svelte';
	import { href, longDate, year } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import EventRow from './EventRow.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'home' }> }} */
	let { data } = $props();
	const { artist, ui, latest } = $derived(data);
	const link = $derived(latest ? href(data, `${data.paths.music}/${latest.slug}`) : '');
</script>

{#snippet play()}
	{#if latest?.embed}<PlayButton item={{ slug: latest.slug, title: latest.title, kind: latest.kind, href: link, cover: latest.cover, embed: latest.embed }} {ui} />{/if}
{/snippet}

<artist-home>
	<header>
		<hgroup>
			<h1>{artist.name}</h1>
			{#if artist.genres.length}<p>{artist.genres.join(' · ')}</p>{/if}
		</hgroup>
		{#if artist.tagline || data.text.intro}<p>{artist.tagline || data.text.intro}</p>{/if}
	</header>
	{#if latest}
		<artist-latest data-cover={latest.cover ? '' : undefined}>
			{#if latest.cover}
				<artist-cover>
					<Img src={latest.cover} alt={latest.coverAlt} sizes="(min-width: 48rem) 13rem, 34vw" eager />
					{@render play()}
				</artist-cover>
			{:else}{@render play()}{/if}
			<a href={link}>
				<span>{ui.latestRelease}</span>
				<strong>{latest.title}</strong>
				<small>{latest.cover ? year(latest.date) : longDate(latest.date, data.dates)}</small>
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
