<script>
	import EventList from './EventList.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'dates' }> }} */
	let { data } = $props();
</script>

<header><h1>{data.ui.dates}</h1></header>
<section>
	<h2>{data.ui.upcoming}</h2>
	{#if data.upcoming.length}<EventList events={data.upcoming} where={data} />{:else}<p>{data.ui.noUpcoming}</p>{/if}
</section>
{#if data.past.length}
	<section>
		<h2>{data.ui.past}</h2>
		<EventList events={data.past} where={data} />
	</section>
{/if}
