<script>
	// A date: when, what, where; the whole row links to the event when it has an address.
	import { longDate } from '../links.js';

	/** @type {{ event: import('../site.js').Event, locale: string }} */
	let { event, locale } = $props();
	const place = $derived([event.venue, [event.city, event.country].filter(Boolean).join(', ')].filter(Boolean).join(' · '));
</script>

<li>
	<svelte:element this={event.url ? 'a' : 'div'} href={event.url || undefined} rel={event.url ? 'noopener' : undefined}>
		<time datetime={event.date}>{longDate(event.date, locale)}</time>
		<strong>{event.title}</strong>
		{#if place}<span>{place}</span>{/if}
	</svelte:element>
</li>
