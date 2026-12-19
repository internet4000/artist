<script>
	// Dates: what's coming (or where to hear about it), what's past, and the pages for organisers.
	import { href } from '../links.js';
	import PageHead from './PageHead.svelte';
	import EventRow from './EventRow.svelte';
	import Links from './Links.svelte';
	import { split } from '../content.js';
	import { today } from '../today.svelte.js';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'dates' }> }} */
	let { data } = $props();
	const { ui } = $derived(data);
	const day = today(() => data.today);
	const { upcoming, past } = $derived(split(data.events, day.value));
</script>

<PageHead section title={ui.dates} intro={data.text.intro} />

{#if upcoming.length}
	<section>
		<h2>{ui.upcoming}</h2>
		<ol data-events>{#each upcoming as event (event.slug)}<EventRow {event} locale={data.dates} ui={data.ui} />{/each}</ol>
	</section>
{:else}
	<artist-empty>
		<h2>{ui.noUpcoming}</h2>
		<p>{ui.noUpcomingText}</p>
		{#if data.artist.links.length}
			<p>{ui.followDates}</p>
			<Links links={data.artist.links} />
		{/if}
	</artist-empty>
{/if}

{#if past.length}
	<section>
		<h2>{ui.past}</h2>
		<ol data-events>{#each past as event (event.slug)}<EventRow {event} locale={data.dates} ui={data.ui} />{/each}</ol>
	</section>
{/if}

{#if data.pages.length}
	<section>
		<h2>{ui.forOrganisers}</h2>
		<ul data-links>
			{#each data.pages as p (p.slug)}<li><a href={href(data, p.slug)}>{p.title}</a></li>{/each}
		</ul>
	</section>
{/if}
