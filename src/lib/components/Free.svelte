<script>
	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'page' }> }} */
	let { data } = $props();
</script>

<article>
	<h1>{data.page.title}</h1>
	{@html data.page.body}
</article>
