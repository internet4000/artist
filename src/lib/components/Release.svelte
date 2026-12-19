<script>
	// A release: the cover, and beside it (under it on phones) all the rest: title, kind and date, play and
	// where else to listen, the tracks (with their own links when they have some), its story and label.
	// Then other releases, so the page leads on. No words that only name what is seen: they're for screen readers.
	import Img from './Img.svelte';
	import { href, longDate } from '../links.js';
	import PlayButton from './PlayButton.svelte';
	import Icon from './Icon.svelte';
	import ReleaseRow from './ReleaseRow.svelte';
	import { fill } from '../i18n.js';
	import { playing } from '../content.js';

	/** @type {{ data: import('../site.js').LayoutData & Extract<import('../site.js').PageData, { view: 'release' }> }} */
	let { data } = $props();
	const { release, ui } = $derived(data);
	const here = $derived(href(data, `${data.paths.music}/${release.slug}`));
	// A grid of covers, when they all have one.
	const view = $derived(data.others.every((r) => r.cover) ? 'grid' : 'list');
	const playsFrom = $derived(release.links.find((l) => l.embed)?.name ?? '');
	const items = $derived(playing(release, here));
	/** A track's own entry, when the release plays track by track. */
	const itemOf = (/** @type {number} */ i) => items.find((x) => x.slug === `${release.slug}/${i + 1}`);
</script>

<artist-release>
	{#if release.cover}<Img src={release.cover} alt={release.coverAlt} sizes="(min-width: 48rem) 45vw, 92vw" place="release" eager />{/if}
	<div>
		<header>
			<h1>{release.title}</h1>
			<p>{ui[release.kind]} · <time datetime={release.date}>{longDate(release.date, data.dates)}</time></p>
			{#if data.by?.length}<p>{ui.by} {#each data.by as p, i (p.slug)}{i ? ', ' : ''}<a href={href(data, `${data.paths.projects}/${p.slug}`)}>{p.title}</a>{/each}</p>{/if}
		</header>
		<artist-actions role="group" aria-label={ui.listenOn}>
			{#if items[0]}<PlayButton wide title={ui.playerPrivacy.replace('{name}', playsFrom)} item={items[0]} {ui} />{/if}
			{#each release.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}<span aria-hidden="true">↗</span></a>{/each}
		</artist-actions>
		{#if release.tracks.length}
			<ol aria-label={ui.tracklist} data-tracklist>
				{#each release.tracks as track, i (i)}
					{@const own = itemOf(i)}
					<li>
						{#if own}<PlayButton item={own} {ui} />{/if}
						<span>{track.title}</span>
						{#if track.duration}<small>{track.duration}</small>{/if}
						{#if track.links.length}
							<p aria-label={ui.listenOn}>
								{#each track.links as l (l.url)}<a href={l.url} rel="noopener"><Icon provider={l.provider} />{l.name}</a>{/each}
							</p>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
		{#if release.about}<div data-prose>{@html release.about}</div>{/if}
		{#if release.label}<p><small>{ui.label}: {release.label}</small></p>{/if}
	</div>
</artist-release>

{#if data.others.length}
	<section aria-label={fill(ui.nextMusic, { name: data.artist.name })}>
		<ol data-releases data-view={view}>
			{#each data.others as other (other.slug)}<ReleaseRow release={other} where={data} {view} />{/each}
		</ol>
	</section>
{/if}
