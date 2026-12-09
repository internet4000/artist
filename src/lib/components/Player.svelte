<script>
	// The player, docked at the bottom: it holds the provider's own player (Bandcamp, SoundCloud,
	// Spotify, YouTube), loaded only once someone presses play, and keeps it across pages.
	import { player, stop } from '../player.svelte.js';

	/** @type {{ ui: import('../i18n.js').Messages }} */
	let { ui } = $props();
	const current = $derived(player.current);
</script>

{#if current}
	<artist-player aria-label={ui.player} role="region" data-video={current.embed.video ? '' : undefined}>
		<header>
			<p><small>{ui.nowPlaying}</small> <a href={current.href}>{current.title}</a></p>
			<button type="button" onclick={stop} aria-label={ui.closePlayer} title={ui.closePlayer}>
				<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
			</button>
		</header>
		{#key current.embed.src}
			<iframe
				title={current.title}
				src={current.embed.src}
				height={current.embed.video ? undefined : current.embed.height}
				allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
				loading="eager"
			></iframe>
		{/key}
	</artist-player>
{/if}
