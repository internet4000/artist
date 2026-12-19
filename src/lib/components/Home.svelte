<script>
	// Home: who (the name, the genres), the intro, the latest release ready to play (a card with its cover, or a row), the next dates.
	import Img from './Img.svelte';
	import { href, longDate, year } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import { playing } from '../content.js';
	import EventRow from './EventRow.svelte';
	import { split } from '../content.js';
	import { today } from '../today.svelte.js';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'home' }> }} */
	let { data } = $props();
	const { artist, ui, latest } = $derived(data);
	const day = today(() => data.today);
	/** The next three. */
	const upcoming = $derived(split(data.events, day.value).upcoming.slice(0, 3));
	const link = $derived(latest ? href(data, `${data.paths.music}/${latest.slug}`) : '');
	const work = $derived(data.work);
</script>

{#snippet play()}
	{#if latest && playing(latest, link)[0]}<PlayButton item={playing(latest, link)[0]} {ui} />{/if}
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
					<Img src={latest.cover} alt={latest.coverAlt} sizes="(min-width: 48rem) 13rem, 34vw" place="home" eager />
					{@render play()}
				</artist-cover>
			{:else}{@render play()}{/if}
			<a href={link}>
				<span>{ui.latestRelease}</span>
				<strong>{latest.title}</strong>
				<small>{latest.cover ? year(latest.date) : longDate(latest.date, data.dates)}</small>
			</a>
		</artist-latest>
	{:else if work}
		<artist-latest data-cover={work.image ? '' : undefined}>
			{#if work.image}<artist-cover><Img src={work.image} alt={work.imageAlt} sizes="(min-width: 48rem) 13rem, 34vw" place="home" eager /></artist-cover>{/if}
			<a href={href(data, `${data.paths.works}/${work.slug}`)}>
				<span>{ui.latestWork}</span>
				<strong>{work.title}</strong>
				{#if work.date}<small>{year(work.date)}</small>{/if}
			</a>
		</artist-latest>
	{/if}
</artist-home>

{#if upcoming.length}
	<section>
		<h2><a href={href(data, data.paths.dates)}>{ui.upcoming}</a></h2>
		<ol data-events>
			{#each upcoming as event (event.slug)}<EventRow {event} locale={data.dates} ui={data.ui} />{/each}
		</ol>
	</section>
{/if}
