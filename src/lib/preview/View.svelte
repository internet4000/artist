<script>
	// One page of the site, in its frame: what <artist-view> shows in the CMS preview.
	import Layout from '../components/Layout.svelte';
	import Page from '../components/Page.svelte';

	/** @type {{ data: any, theme: import('../theme.js').Theme }} */
	let { data, theme } = $props();
</script>

{#if data}
	{@const Own = data.view === 'own' ? theme.previews?.[data.own] : undefined}
	<Layout {data} {theme} path={data.path}>
		{#if Own}<Own fields={data.fields} slug={data.slug} {data} />{:else}<Page {data} />{/if}
	</Layout>
{/if}
