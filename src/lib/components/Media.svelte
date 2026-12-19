<script>
	// Media: videos, sounds and photos, each as a picture with its title. Videos and sounds play in the player once
	// pressed (their thumbnails are kept on the site); a photo opens as itself.
	import Img from './Img.svelte';
	import PlayButton from './PlayButton.svelte';

	/** @type {{ media: import('../content.js').Medium[], ui: import('../i18n.js').Messages, level?: 2 | 3 }} */
	let { media, ui, level = 2 } = $props();
</script>

<artist-media>
	{#each media as medium (medium.slug)}
		<article data-kind={medium.kind}>
			{#if medium.picture}<Img src={medium.picture} alt={medium.kind === 'photo' ? medium.pictureAlt : ''} sizes="(min-width: 48rem) 24rem, 92vw" place="media" />{/if}
			<svelte:element this={`h${level}`}><a href={medium.url}>{medium.title}</a></svelte:element>
			{#if medium.embed}<PlayButton item={{ slug: medium.slug, title: medium.title, kind: medium.kind === 'video' ? 'video' : 'track', href: medium.url, embed: medium.embed }} {ui} />{/if}
		</article>
	{/each}
</artist-media>
