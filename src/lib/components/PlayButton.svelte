<script>
	// Plays an entry in the site's player; pressed while it plays, it pauses. A round icon, or with its word (wide).
	import { isCurrent, isPlaying, toggle } from '../player.svelte.js';

	/** @type {{ item: import('../player.svelte.js').Playing, ui: import('../i18n.js').Messages, title?: string, wide?: boolean }} */
	let { item, ui, title, wide = false } = $props();
	const on = $derived(isPlaying(item));
</script>

<button type="button" onclick={() => toggle(item)} aria-label="{on ? ui.pause : ui.play}: {item.title}" {title} aria-pressed={on} data-play data-wide={wide ? '' : undefined} data-current={isCurrent(item) ? '' : undefined}>
	<svg viewBox="0 0 24 24" aria-hidden="true">{#if on}<path d="M7 5h4v14H7zM14 5h4v14h-4z" />{:else}<path d="m8 5 11 7-11 7z" />{/if}</svg>
	{#if wide}<span>{on ? ui.pause : ui.play}</span>{/if}
</button>
