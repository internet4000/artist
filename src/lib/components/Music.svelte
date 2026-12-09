<script>
	import ReleaseCard from './ReleaseCard.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'music' }> }} */
	let { data } = $props();
</script>

<header><h1>{data.ui.music}</h1></header>
<artist-cards>
	{#each data.releases as release (release.slug)}<ReleaseCard {release} where={data} heading="h2" />{/each}
</artist-cards>
