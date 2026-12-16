<script>
	// Videos: thumbnails kept on the site, played in the player once pressed.
	import Img from './Img.svelte';
	import PageHead from './PageHead.svelte';
	import PlayButton from './PlayButton.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'videos' }> }} */
	let { data } = $props();
</script>

<PageHead section title={data.ui.videos} intro={data.text.intro} />
<artist-videos>
	{#each data.videos as video (video.slug)}
		<article>
			{#if video.thumbnail}<Img src={video.thumbnail} sizes="(min-width: 48rem) 24rem, 92vw" />{/if}
			<h2><a href={video.url}>{video.title}</a></h2>
			{#if video.embed}<PlayButton item={{ slug: video.slug, title: video.title, kind: 'video', href: video.url, embed: video.embed }} ui={data.ui} />{/if}
		</article>
	{/each}
</artist-videos>
