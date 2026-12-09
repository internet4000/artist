<script>
	// Profiles and listening links, each named after its place (Bandcamp, Spotify…) with its handle.
	/** @type {{ links: { url: string, name: string, handle?: string, provider: string }[], label?: string }} */
	let { links, label } = $props();
</script>

<artist-links>
	{#if label}<p>{label}</p>{/if}
	<ul>
		{#each links as l (l.url)}
			<li><a href={l.url} rel="me noopener" data-provider={l.provider}>{l.name}{#if l.handle}<small> {l.handle}</small>{/if}</a></li>
		{/each}
	</ul>
</artist-links>
