<script>
	// A release in a list: play, title and date; with its cover, its tracks' links and label when it has them.
	import Img from './Img.svelte';
	import { href, longDate, year } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import Icon from './Icon.svelte';

	/** @type {{ release: import('../site.js').Release, where: import('../site.js').LayoutData, heading?: boolean, view?: 'list' | 'grid' | 'slides', eager?: boolean }} */
	let { release, where, heading = false, view = 'list', eager = false } = $props();
	/** How wide a cover is in each view (base.css). */
	const SIZES = { list: '6rem', grid: '(min-width: 48rem) 18rem, 46vw', slides: '(min-width: 48rem) 28rem, 88vw' };
	const link = $derived(href(where, `${where.paths.music}/${release.slug}`));
	const item = $derived(release.embed ? { slug: release.slug, title: release.title, kind: release.kind, href: link, cover: release.cover, embed: release.embed } : null);
	const withLinks = $derived(release.tracks.filter((t) => t.links.length));
</script>

<li data-cover={release.cover ? '' : undefined}>
	{#if release.cover}
		<artist-cover>
			<Img src={release.cover} alt={release.coverAlt} sizes={SIZES[view]} {eager} />
			{#if item}<PlayButton {item} ui={where.ui} />{/if}
		</artist-cover>
	{:else if item}
		<PlayButton {item} ui={where.ui} />
	{/if}
	<a href={link}>
		{#if heading}<h3>{release.title}</h3>{:else}<strong>{release.title}</strong>{/if}
		<time datetime={release.date}>{view === 'list' ? longDate(release.date, where.dates) : year(release.date)}</time>
	</a>
	{#if withLinks.length}
		<div aria-label={where.ui.tracklist} data-tracks>
			{#each withLinks as track, i (i)}
				<div>
					<span>{track.title}</span>
					<p aria-label={where.ui.listenOn}>
						{#each track.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}</a>{/each}
					</p>
				</div>
			{/each}
		</div>
	{/if}
	{#if release.label}<small>{where.ui.label}: {release.label}</small>{/if}
</li>
