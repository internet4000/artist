<script>
	// A video: its thumbnail (kept on the site, so nothing loads from YouTube before play) and a play button.
	import { media } from '../links.js';
	import PlayButton from './PlayButton.svelte';

	/** @type {{ video: import('../site.js').Video, where: import('../site.js').LayoutData }} */
	let { video, where } = $props();
</script>

<article>
	{#if video.thumbnail}<img src={media(video.thumbnail)} alt="" width="480" height="360" loading="lazy" />{/if}
	<h3><a href={video.url}>{video.title}</a></h3>
	{#if video.embed}
		<PlayButton item={{ title: video.title, href: video.url, embed: video.embed }} label={where.ui.playVideo} playing={where.ui.nowPlaying} />
	{/if}
</article>
