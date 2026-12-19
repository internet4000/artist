<script>
	// Works: every piece as its picture, at its own proportions, with its title and year; each leads to its page.
	import PageHead from './PageHead.svelte';
	import ArtworkCard from './ArtworkCard.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'works' }> }} */
	let { data } = $props();
</script>

<PageHead section title={data.ui.works} intro={data.text.intro} />
<ol data-works>
	{#each data.works as work, i (work.slug)}<ArtworkCard {work} where={data} heading eager={i < 4} />{/each}
</ol>
