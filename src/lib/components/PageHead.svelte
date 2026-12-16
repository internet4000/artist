<script>
	// The top of a page: its title, and its intro from Settings › Sections. A section of the menu
	// (section) doesn't show its title: the menu already does.
	/** @type {{ title: string, intro?: string, section?: boolean, children?: import('svelte').Snippet, after?: import('svelte').Snippet }} */
	let { title, intro = '', section = false, children, after } = $props();
</script>

<header data-section={section ? '' : undefined}>
	{@render children?.()}
	<h1>{title}</h1>
	{#if intro}<p>{intro}</p>{/if}
	{@render after?.()}
</header>
