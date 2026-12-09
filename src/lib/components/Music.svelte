<script>
	// Music: the releases in groups of one kind (albums, tracks, mixes…), newest group first.
	import PageHead from './PageHead.svelte';
	import ReleaseRow from './ReleaseRow.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'music' }> }} */
	let { data } = $props();
	const plural = /** @type {const} */ ({ album: 'albums', ep: 'eps', single: 'singles', track: 'tracks', mix: 'mixes' });
</script>

<PageHead title={data.ui.music} intro={data.text.intro} />
{#each data.groups as group (group.kind)}
	<section>
		<h2>{data.ui[plural[group.kind]]}</h2>
		<ol data-releases>
			{#each group.items as release (release.slug)}<ReleaseRow {release} where={data} heading />{/each}
		</ol>
	</section>
{/each}
