<script>
	// Dates, one per line: when, what, where, and the tickets when there's a link.
	import { longDate } from '../links.js';

	/** @type {{ events: import('../site.js').Event[], where: import('../site.js').LayoutData }} */
	let { events, where } = $props();
</script>

<artist-events>
	<ol>
		{#each events as e (e.slug)}
			<li>
				<time datetime={e.date}>{longDate(e.date, where.locale)}</time>
				<strong>{e.title}</strong>
				<span>{[e.venue, e.city, e.country].filter(Boolean).join(', ')}</span>
				{#if e.url}<a href={e.url}>{where.ui.tickets}</a>{/if}
			</li>
		{/each}
	</ol>
</artist-events>
