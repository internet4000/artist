<script>
	// The artist's colours, from the CMS (Settings › Artist › Colours). Without them the site follows
	// the visitor's light or dark mode. Only colours written as #hex are used.
	/** @type {{ theme: { paper?: string, ink?: string, accent?: string } }} */
	let { theme } = $props();
	const hex = (/** @type {string | undefined} */ v) => (v && /^#[0-9a-f]{3,8}$/i.test(v) ? v : undefined);
	const rules = $derived(
		[
			hex(theme.paper) && `--paper: ${hex(theme.paper)}`,
			hex(theme.ink) && `--ink: ${hex(theme.ink)}`,
			hex(theme.accent) && `--accent: ${hex(theme.accent)}`,
			(hex(theme.paper) || hex(theme.ink)) && 'color-scheme: only light',
		].filter(Boolean),
	);
</script>

<svelte:head>
	{#if rules.length}
		{@html `<style>:root { ${rules.join('; ')} }</style>`}
	{/if}
</svelte:head>
