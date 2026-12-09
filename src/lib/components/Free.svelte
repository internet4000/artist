<script>
	import PageHead from './PageHead.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'page' }> }} */
	let { data } = $props();
</script>

<PageHead title={data.page.title} />
<div data-prose>{@html data.page.body}</div>
