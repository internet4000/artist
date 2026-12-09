<script>
	// About: the biography, beside the photo when there is one.
	import { media } from '../links.js';
	import PageHead from './PageHead.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'about' }> }} */
	let { data } = $props();
	const { artist } = $derived(data);
</script>

<PageHead title={data.ui.about} intro={data.text.intro} />
<artist-about>
	{#if artist.image}<img src={media(artist.image)} alt={artist.imageAlt} />{/if}
	{#if artist.bio}<div data-prose>{@html artist.bio}</div>{/if}
</artist-about>
