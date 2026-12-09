<script>
	// Profiles and listening links, each with its place's icon and name.
	import Icon from './Icon.svelte';

	/** @type {{ links: { url: string, name: string, provider: string }[], label?: string }} */
	let { links, label } = $props();
</script>

<ul aria-label={label} data-links>
	{#each links as l (l.url)}
		<li><a href={l.url} rel="noopener"><Icon provider={l.provider} /><span>{l.name}</span></a></li>
	{/each}
</ul>
