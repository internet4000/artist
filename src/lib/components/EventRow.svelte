<script>
	// A date: when, what, where; the whole row links to the event when it has an address.
	import { longDate, dateRange } from '../links.js';

	/** @type {{ event: import('../site.js').Event, locale: string, ui: import('../i18n.js').Messages }} */
	let { event, locale, ui } = $props();
	const place = $derived([event.venue, [event.city, event.country].filter(Boolean).join(', ')].filter(Boolean).join(' · '));
</script>

<li>
	<svelte:element this={event.url ? 'a' : 'div'} href={event.url || undefined} rel={event.url ? 'noopener' : undefined}>
		<time datetime={event.date}>{event.end ? dateRange(event.date, event.end, locale) : longDate(event.date, locale)}</time>
		<strong>{#if event.kind !== 'concert'}<small>{ui[event.kind]}</small> {/if}{event.title}</strong>
		{#if place}<span>{place}</span>{/if}
	</svelte:element>
</li>
