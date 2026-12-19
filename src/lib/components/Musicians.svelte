<script>
	// Musicians: everyone who plays, on a page of their own (sections: 'musicians').
	import PageHead from './PageHead.svelte';
	import Members from './Members.svelte';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'musicians' }> }} */
	let { data } = $props();
</script>

<PageHead section title={data.ui.musicians} intro={data.text.intro} />
<Members {data} musicians={data.musicians} heading={false} />
