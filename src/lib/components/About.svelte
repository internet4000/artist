<script>
	// About: one screen: the photo fills one half, the biography is in the other.
	import Img from './Img.svelte';
	import PageHead from './PageHead.svelte';
	import Members from './Members.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'about' }> }} */
	let { data } = $props();
	const { artist } = $derived(data);
</script>

<artist-about>
	{#if artist.image}<Img src={artist.image} alt={artist.imageAlt} sizes="(min-width: 48rem) 50vw, 100vw" place="about" eager />{/if}
	<div>
		<PageHead section title={data.ui.about} intro={data.text.intro} />
		{#if artist.bio}<div data-prose>{@html artist.bio}</div>{/if}
		{#if data.musicians.length}<Members {data} musicians={data.musicians} />{/if}
	</div>
</artist-about>
