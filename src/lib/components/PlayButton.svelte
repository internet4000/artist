<script>
	// Plays an entry in the site's player; pressed again while it plays, it closes the player.
	import { player, play, stop } from '../player.svelte.js';

	/** @type {{ item: import('../player.svelte.js').Playing, label: string, playing: string }} */
	let { item, label, playing } = $props();
	const on = $derived(player.current?.embed.src === item.embed.src);
</script>

<button type="button" aria-pressed={on} onclick={() => (on ? stop() : play(item))} data-play>
	<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
		{#if on}<rect x="6" y="5" width="4" height="14" /><rect x="14" y="5" width="4" height="14" />{:else}<path d="M7 4.5v15l12-7.5z" />{/if}
	</svg>
	<span>{on ? playing : label}</span>
</button>
