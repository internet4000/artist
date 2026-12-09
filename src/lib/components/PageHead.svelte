<script>
	// The top of a page: its title, and its intro from Settings › Sections.
	/** @type {{ title: string, intro?: string, children?: import('svelte').Snippet }} */
	let { title, intro = '', children } = $props();
</script>

<header>
	{@render children?.()}
	<h1>{title}</h1>
	{#if intro}<p>{intro}</p>{/if}
</header>
