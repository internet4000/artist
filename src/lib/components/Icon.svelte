<script>
	// A provider's icon (Bandcamp, Spotify…), or the site's own (theme.js `icons`), or a link.
	import { getContext } from 'svelte';
	import { icons } from '../icons.js';

	/** @type {{ provider: string }} */
	let { provider } = $props();
	const own = /** @type {(() => Record<string, string>) | undefined} */ (getContext('artist:icons'));
	const custom = $derived(own?.()[provider]);
</script>

{#if custom}
	<artist-icon aria-hidden="true">{@html custom}</artist-icon>
{:else}
	<artist-icon aria-hidden="true"><svg viewBox="0 0 24 24"><path d={icons[provider] ?? icons.website} /></svg></artist-icon>
{/if}
