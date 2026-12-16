<script>
	// About: one screen: the photo fills one half, the biography is in the other.
	import { media } from '../links.js';
	import PageHead from './PageHead.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'about' }> }} */
	let { data } = $props();
	const { artist } = $derived(data);
</script>

<artist-about>
	{#if artist.image}<img src={media(artist.image)} alt={artist.imageAlt} />{/if}
	<div>
		<PageHead section title={data.ui.about} intro={data.text.intro} />
		{#if artist.bio}<div data-prose>{@html artist.bio}</div>{/if}
	</div>
</artist-about>
