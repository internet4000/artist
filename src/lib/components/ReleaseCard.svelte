<script>
	// A release in a list: its cover, title, kind and year, and a play button when it can play here.
	import { href, media } from '../links.js';
	import PlayButton from './PlayButton.svelte';

	/** @type {{ release: import('../site.js').Release, where: import('../site.js').LayoutData, heading?: 'h2' | 'h3' }} */
	let { release, where, heading = 'h3' } = $props();
	const link = $derived(href(where, `music/${release.slug}`));
</script>

<article>
	{#if release.cover}<img src={media(release.cover)} alt={release.coverAlt} width="600" height="600" loading="lazy" />{/if}
	<svelte:element this={heading}><a href={link}>{release.title}</a></svelte:element>
	<p>{where.ui[release.kind]} · <time datetime={release.date}>{release.date.slice(0, 4)}</time></p>
	{#if release.embed}
		<PlayButton item={{ title: release.title, href: link, embed: release.embed }} label={where.ui.play} playing={where.ui.nowPlaying} />
	{/if}
</article>
