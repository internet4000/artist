<script>
	import VideoCard from './VideoCard.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'videos' }> }} */
	let { data } = $props();
</script>

<header><h1>{data.ui.videos}</h1></header>
<artist-cards>
	{#each data.videos as video (video.slug)}<VideoCard {video} where={data} />{/each}
</artist-cards>
